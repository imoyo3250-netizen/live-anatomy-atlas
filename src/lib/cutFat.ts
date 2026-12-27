/**
 * The model has no fat and no skin, so a cut through it leaves the gaps between parts empty. This works
 * out the area to colour in behind them: everything within a smooth line drawn round the cut parts.
 */

/** Size of the squares the area is worked out on, in metres. */
const CELL = 0.004;
/** Gaps in the outer edge up to twice this wide are bridged. */
const BRIDGE = 0.03;
/** How far the line stands off the outermost parts, as the fat under the skin. */
const MARGIN = 0.008;

const FAR = 1e6;

/** Squared distance from every square to the nearest one marked 0, in squares, along one line. */
function sweepLine(f: Float64Array, n: number, out: Float64Array, at: Int32Array, edge: Float64Array): void {
  let k = 0;
  at[0] = 0;
  edge[0] = -Infinity;
  edge[1] = Infinity;
  for (let q = 1; q < n; q++) {
    let s = 0;
    for (;;) {
      const p = at[k];
      s = (f[q] + q * q - (f[p] + p * p)) / (2 * q - 2 * p);
      if (s > edge[k]) break;
      k--;
    }
    k++;
    at[k] = q;
    edge[k] = s;
    edge[k + 1] = Infinity;
  }
  k = 0;
  for (let q = 0; q < n; q++) {
    while (edge[k + 1] < q) k++;
    out[q] = (q - at[k]) ** 2 + f[at[k]];
  }
}

/** Distance from every square to the nearest marked one, in squares. */
function distanceTo(marked: (i: number) => boolean, width: number, height: number): Float64Array {
  const grid = new Float64Array(width * height);
  for (let i = 0; i < grid.length; i++) grid[i] = marked(i) ? 0 : FAR;
  const line = new Float64Array(width);
  const out = new Float64Array(width);
  const at = new Int32Array(width);
  const edge = new Float64Array(width + 1);
  // Down each column a plain count gives the distance; across the rows the two are combined
  for (let x = 0; x < width; x++) {
    let since = FAR;
    for (let i = x; i < grid.length; i += width) {
      since = grid[i] === 0 ? 0 : since + 1;
      grid[i] = since;
    }
    since = FAR;
    for (let i = grid.length - width + x; i >= 0; i -= width) {
      since = grid[i] === 0 ? 0 : since + 1;
      grid[i] = Math.min(grid[i], since);
    }
  }
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) line[x] = grid[y * width + x] ** 2;
    sweepLine(line, width, out, at, edge);
    for (let x = 0; x < width; x++) grid[y * width + x] = Math.sqrt(out[x]);
  }
  return grid;
}

/** Gaps this wide, twice over, are the open end of a hollow organ. */
const OPEN_END = 0.024;

/**
 * Triangles covering the body around the given filled areas, as flat (u, v) pairs like theirs.
 * Nothing is drawn beyond `maxV`.
 */
export function findFatArea(fills: number[][], maxV = Infinity): number[] {
  return findEnclosedArea(fills, BRIDGE, MARGIN, maxV);
}

/** The same for a hollow organ cut through its open end, whose wall is a C and not a ring. */
export function findLumen(wall: number[]): number[] {
  return findEnclosedArea([wall], OPEN_END, 0, Infinity);
}

function findEnclosedArea(fills: number[][], bridge: number, margin: number, maxV: number): number[] {
  let minU = Infinity;
  let minV = Infinity;
  let endU = -Infinity;
  let endV = -Infinity;
  for (const fill of fills) {
    for (let i = 0; i < fill.length; i += 2) {
      minU = Math.min(minU, fill[i]);
      endU = Math.max(endU, fill[i]);
      minV = Math.min(minV, fill[i + 1]);
      endV = Math.max(endV, fill[i + 1]);
    }
  }
  if (minU > endU) return [];
  const pad = bridge + 3 * CELL;
  minU -= pad;
  minV -= pad;
  const width = Math.ceil((endU + pad - minU) / CELL) + 1;
  const height = Math.ceil((endV + pad - minV) / CELL) + 1;

  const covered = new Uint8Array(width * height);
  const mark = (u: number, v: number) => {
    covered[Math.round((v - minV) / CELL) * width + Math.round((u - minU) / CELL)] = 1;
  };
  for (const fill of fills) {
    for (let i = 0; i < fill.length; i += 6) {
      const au = fill[i];
      const av = fill[i + 1];
      const bu = fill[i + 2];
      const bv = fill[i + 3];
      const cu = fill[i + 4];
      const cv = fill[i + 5];
      const longest = Math.max(
        Math.abs(bu - au),
        Math.abs(bv - av),
        Math.abs(cu - au),
        Math.abs(cv - av),
        Math.abs(cu - bu),
        Math.abs(cv - bv)
      );
      // The gaps are bridged far wider than a square, so one mark a square is plenty
      const steps = Math.max(1, Math.ceil(longest / CELL));
      for (let s = 0; s <= steps; s++) {
        for (let t = 0; t <= steps - s; t++) {
          const p = s / steps;
          const q = t / steps;
          mark(au + p * (bu - au) + q * (cu - au), av + p * (bv - av) + q * (cv - av));
        }
      }
    }
  }

  // Grown until the gaps close, then everything that cannot be reached from outside counts as inside
  const toPart = distanceTo((i) => covered[i] === 1, width, height);
  const reach = bridge / CELL;
  const outside = new Uint8Array(width * height);
  const queue = [0];
  outside[0] = 1;
  while (queue.length > 0) {
    const i = queue.pop()!;
    const x = i % width;
    for (const next of [x > 0 ? i - 1 : -1, x < width - 1 ? i + 1 : -1, i - width, i + width]) {
      if (next < 0 || next >= outside.length || outside[next] || toPart[next] <= reach) continue;
      outside[next] = 1;
      queue.push(next);
    }
  }
  // Shrunk back again, leaving the margin
  const inside = distanceTo((i) => outside[i] === 1, width, height);
  const back = (bridge - margin) / CELL;

  const out: number[] = [];
  const push = (points: Array<[number, number]>) => {
    for (let i = 2; i < points.length; i++) {
      for (const [x, y] of [points[0], points[i - 1], points[i]]) {
        out.push(minU + x * CELL, Math.min(maxV, minV + y * CELL));
      }
    }
  };
  for (let y = 0; y < height - 1 && minV + y * CELL < maxV; y++) {
    let runStart = -1;
    for (let x = 0; x < width; x++) {
      const corners: Array<[number, number, number]> =
        x < width - 1
          ? [
              [x, y, inside[y * width + x] - back],
              [x + 1, y, inside[y * width + x + 1] - back],
              [x + 1, y + 1, inside[(y + 1) * width + x + 1] - back],
              [x, y + 1, inside[(y + 1) * width + x] - back],
            ]
          : [];
      const isFull = corners.length > 0 && corners.every((c) => c[2] >= 0);
      if (isFull && runStart < 0) runStart = x;
      if (!isFull && runStart >= 0) {
        push([[runStart, y], [x, y], [x, y + 1], [runStart, y + 1]]);
        runStart = -1;
      }
      if (isFull || !corners.some((c) => c[2] >= 0)) continue;
      const edge: Array<[number, number]> = [];
      corners.forEach((a, i) => {
        const b = corners[(i + 1) % 4];
        if (a[2] >= 0) edge.push([a[0], a[1]]);
        if (a[2] >= 0 !== b[2] >= 0) {
          const t = a[2] / (a[2] - b[2]);
          edge.push([a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])]);
        }
      });
      push(edge);
    }
  }
  return out;
}
