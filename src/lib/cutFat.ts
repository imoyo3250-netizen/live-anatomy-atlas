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
 * Triangles covering the body around the given filled areas, as flat (u, v) pairs like theirs. Pieces
 * with nothing of `core` in them are left out: a vessel cut on its own is not a body part.
 */
export function findFatArea(fills: number[][], core: number[][] = fills): number[] {
  return findEnclosedArea(fills, BRIDGE, MARGIN, undefined, core);
}

/** The same for a hollow organ cut through its open end, whose wall is a C and not a ring. */
export function findLumen(wall: number[]): number[] {
  return findEnclosedArea([wall], OPEN_END, 0);
}

/** Gaps this wide, twice over, are the join between two lengths of one organ. */
const JOIN = 0.006;

/** What several lengths of one hollow organ hold between them, where the cut runs along a join. */
export function findJoinedLumen(walls: number[][]): number[] {
  return findEnclosedArea(walls, JOIN, 0);
}

/**
 * The space some parts lie in: between them, and up to `margin` around them, but never through a wall.
 * For the fluid around the brain, say, which the skull holds in.
 */
export function findSpaceAround(parts: number[][], walls: number[][], bridge: number, margin: number): number[] {
  return findEnclosedArea(parts, bridge, margin, walls);
}

function findEnclosedArea(fills: number[][], bridge: number, margin: number, walls?: number[][], core?: number[][]): number[] {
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
  const pad = Math.max(bridge, margin) + 3 * CELL;
  minU -= pad;
  minV -= pad;
  const width = Math.ceil((endU + pad - minU) / CELL) + 1;
  const height = Math.ceil((endV + pad - minV) / CELL) + 1;

  const markAreas = (areas: number[][]): Uint8Array => {
    const marked = new Uint8Array(width * height);
    const mark = (u: number, v: number) => {
      const x = Math.round((u - minU) / CELL);
      const y = Math.round((v - minV) / CELL);
      if (x >= 0 && x < width && y >= 0 && y < height) marked[y * width + x] = 1;
    };
    for (const fill of areas) {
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
    return marked;
  };
  const covered = markAreas(fills);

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

  const spread = (from: Uint8Array, canEnter: (i: number) => boolean): Uint8Array => {
    const reached = Uint8Array.from(from);
    const edge: number[] = [];
    from.forEach((is, i) => is && edge.push(i));
    while (edge.length > 0) {
      const i = edge.pop()!;
      const x = i % width;
      for (const next of [x > 0 ? i - 1 : -1, x < width - 1 ? i + 1 : -1, i - width, i + width]) {
        if (next < 0 || next >= reached.length || reached[next] || !canEnter(next)) continue;
        reached[next] = 1;
        edge.push(next);
      }
    }
    return reached;
  };
  const leaveOut = (keep: (i: number) => boolean) => {
    for (let i = 0; i < inside.length; i++) if (!keep(i)) inside[i] = Math.min(inside[i], back - 1);
  };
  if (walls) {
    // Walls count as a square thicker each way, which closes the joints between the bones of the skull.
    // The space then runs up to the wall itself, as far as the middle of it
    const toWall = distanceTo(((wall) => (i: number) => wall[i] === 1)(markAreas(walls)), width, height);
    const reached = spread(covered, (i) => toWall[i] > 1.5);
    const toReached = distanceTo((i) => reached[i] === 1, width, height);
    const beyond = spread(outside, (i) => toWall[i] > 1.5 && !reached[i]);
    const toBeyond = distanceTo((i) => beyond[i] === 1, width, height);
    leaveOut((i) => toReached[i] <= 2 && toReached[i] <= toBeyond[i]);
  }
  if (core) {
    const held = spread(markAreas(core), (i) => !outside[i]);
    leaveOut((i) => held[i] === 1);
  }

  const out: number[] = [];
  const push = (points: Array<[number, number]>) => {
    for (let i = 2; i < points.length; i++) {
      for (const [x, y] of [points[0], points[i - 1], points[i]]) {
        out.push(minU + x * CELL, minV + y * CELL);
      }
    }
  };
  for (let y = 0; y < height - 1; y++) {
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
