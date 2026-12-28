import type { PartCut } from './crossSection';
import { fillRings, joinInnerLines, type Join } from './hollowWall';

/**
 * The large bowel is modelled in lengths with open ends. A cut through an end shows no wall there, only
 * the straight edge of what the bowel holds. A gently rounded wall is drawn along that edge instead.
 */
export interface EndWall {
  /** What the bowel holds between the straight edge and the rounded wall, as flat (u, v) triangles. */
  space: number[];
  wall: number[];
  /** Outline segments, as flat (u1, v1, u2, v2). */
  lines: number[];
}

/** How far the wall is rounded out, as a share of its length. */
const BULGE = 0.13;
/** Room left between the wall and whatever lies outside it, in metres. */
const ROOM = 0.0003;
/** The first and last stretch, as a share of the length, touch the wall they carry on from. */
const END = 0.08;
/** Shorter gaps than this, in metres, are left alone. They lie between two walls that nearly meet. */
const SHORTEST = 0.004;
/** How far beside an edge to look for whatever covers it, in metres. */
const BESIDE = 0.0004;
/** How steeply the wall swings out again past something that held it in. */
const RECOVERY = 0.35;
/** Straight pieces each wall is made of. */
const STEPS = 24;

type Point = [number, number];

function isInRing(ring: number[], [u, v]: Point): boolean {
  let inside = false;
  for (let i = 0, j = ring.length - 2; i < ring.length; j = i, i += 2) {
    const [a, b, c, d] = [ring[i], ring[i + 1], ring[j], ring[j + 1]];
    if (b > v !== d > v && u < ((c - a) * (v - b)) / (d - b) + a) inside = !inside;
  }
  return inside;
}

/** The triangles that reach into the box round the given points. */
function trianglesNear(areas: number[][], points: Point[], margin: number): number[] {
  const us = points.map((p) => p[0]);
  const vs = points.map((p) => p[1]);
  const [u0, u1] = [Math.min(...us) - margin, Math.max(...us) + margin];
  const [v0, v1] = [Math.min(...vs) - margin, Math.max(...vs) + margin];
  const out: number[] = [];
  for (const t of areas) {
    for (let i = 0; i < t.length; i += 6) {
      if (Math.max(t[i], t[i + 2], t[i + 4]) < u0 || Math.min(t[i], t[i + 2], t[i + 4]) > u1) continue;
      if (Math.max(t[i + 1], t[i + 3], t[i + 5]) < v0 || Math.min(t[i + 1], t[i + 3], t[i + 5]) > v1) continue;
      for (let k = 0; k < 6; k++) out.push(t[i + k]);
    }
  }
  return out;
}

function isCovered(t: number[], [u, v]: Point): boolean {
  for (let i = 0; i < t.length; i += 6) {
    const a = (t[i + 2] - t[i]) * (v - t[i + 1]) - (t[i + 3] - t[i + 1]) * (u - t[i]);
    const b = (t[i + 4] - t[i + 2]) * (v - t[i + 3]) - (t[i + 5] - t[i + 3]) * (u - t[i + 2]);
    const c = (t[i] - t[i + 4]) * (v - t[i + 5]) - (t[i + 1] - t[i + 5]) * (u - t[i + 4]);
    if ((a >= 0 && b >= 0 && c >= 0) || (a <= 0 && b <= 0 && c <= 0)) return true;
  }
  return false;
}

/** The wall is a band, so its width is its area over half its outline. Folds and thick patches are left out of it. */
function wallWidth({ area, lines }: PartCut): number {
  let length = 0;
  for (let i = 0; i < lines.length; i += 4) length += Math.hypot(lines[i + 2] - lines[i], lines[i + 3] - lines[i + 1]);
  return Math.min(0.0025, Math.max(0.001, (2 * area) / length));
}

/**
 * A wall for each length of bowel that shows an open end in this cut, or null. `opensOut` marks the anal
 * canal, whose lower end is open in life. The walls stay on the near side of `others`.
 */
export function drawEndWalls(
  bowel: Array<{ cut: PartCut; opensOut: boolean }>,
  others: number[][]
): Array<EndWall | null> {
  const out: Array<EndWall | null> = bowel.map(() => null);
  const own = bowel.map(({ cut }) => cut.innerLines ?? []);
  const owners = own.flatMap((lines, i) => lines.map(() => i));
  if (owners.length === 0) return out;

  const rings: Array<{ ring: number[]; joins: Join[]; owners: number[] }> = [
    ...joinInnerLines(own.flat()).map((r) => ({ ...r, owners })),
    ...own.flatMap((lines, i) => joinInnerLines(lines).map((r) => ({ ...r, owners: lines.map(() => i) }))),
  ];
  const held = [...bowel.flatMap(({ cut }) => [cut.fill, cut.cavities]), fillRings(rings.map((r) => r.ring))];

  const seen = new Set<string>();
  for (const { ring, joins, owners: ownerOf } of rings) {
    for (const { from, to, lines } of joins) {
      const length = Math.hypot(to[0] - from[0], to[1] - from[1]);
      const [a, b] = [ownerOf[lines[0]], ownerOf[lines[1]]];
      if (length < SHORTEST || (bowel[a].opensOut && bowel[b].opensOut)) continue;
      const id = [...from, ...to].join();
      if (seen.has(id)) continue;
      seen.add(id);

      const along: Point = [(to[0] - from[0]) / length, (to[1] - from[1]) / length];
      let side: Point = [along[1], -along[0]];
      const at = (t: number, off: number): Point => [
        from[0] + along[0] * length * t + side[0] * off,
        from[1] + along[1] * length * t + side[1] * off,
      ];
      const samples = Array.from({ length: 49 }, (_, i) => (i + 0.5) / 49);
      const inside = samples.filter((t) => isInRing(ring, at(t, BESIDE))).length;
      if (inside > samples.length / 2) side = [-side[0], -side[1]];

      // Only where nothing of the bowel lies beyond the edge. The longest such stretch gets the wall
      const near = trianglesNear(held, [from, to], BESIDE);
      let best: Point = [0, 0];
      let start = -1;
      samples.forEach((t, i) => {
        const isOpen = !isCovered(near, at(t, BESIDE));
        if (isOpen && start < 0) start = i;
        if (start >= 0 && (!isOpen || i === samples.length - 1)) {
          const stretch: Point = [start / 49, (isOpen ? i + 1 : i) / 49];
          if (stretch[1] - stretch[0] > best[1] - best[0]) best = stretch;
          start = -1;
        }
      });
      const open = (best[1] - best[0]) * length;
      if (open < SHORTEST) continue;

      const width = Math.min(wallWidth(bowel[a].cut), wallWidth(bowel[b].cut));
      const ends: Point[] = [at(best[0], 0), at(best[1], 0)];

      // Rounded as far as there is room: something close by holds the wall in beside it
      const limits: Array<{ t: number; off: number }> = [];
      const around = trianglesNear([...others, ...held], ends, open * BULGE + width + ROOM);
      for (let i = 0; i < around.length; i += 6) {
        for (let j = 0; j < 6; j += 2) {
          const [u, v] = [around[i + j], around[i + j + 1]];
          const [du, dv] = [around[i + ((j + 2) % 6)] - u, around[i + ((j + 3) % 6)] - v];
          const pieces = Math.ceil(Math.hypot(du, dv) / 0.001) || 1;
          for (let k = 0; k < pieces; k++) {
            const [x, y] = [u + (du * k) / pieces - ends[0][0], v + (dv * k) / pieces - ends[0][1]];
            const t = (x * along[0] + y * along[1]) / open;
            const off = x * side[0] + y * side[1];
            if (t < END || t > 1 - END || off < BESIDE || off > open * BULGE + width + ROOM) continue;
            limits.push({ t, off: Math.max(0, off - width - ROOM) });
          }
        }
      }
      const offsetAt = (s: number) => {
        let offset = 4 * BULGE * open * s * (1 - s);
        for (const { t, off } of limits) {
          // Counted from the nearer end. Past the obstacle the wall swings out again
          const [here, there] = t < 0.5 ? [s, t] : [1 - s, 1 - t];
          offset = Math.min(offset, here < there ? (off * here) / there : off + RECOVERY * (here - there) * open);
        }
        return offset;
      };
      const inner = Array.from({ length: STEPS + 1 }, (_, i) =>
        at(best[0] + ((best[1] - best[0]) * i) / STEPS, offsetAt(i / STEPS))
      );
      const turn = Math.sign(along[0] * side[1] - along[1] * side[0]);
      const outer = inner.map((p, i): Point => {
        const [before, after] = [inner[Math.max(0, i - 1)], inner[Math.min(STEPS, i + 1)]];
        const [du, dv] = [after[0] - before[0], after[1] - before[1]];
        const scale = (turn * width) / Math.hypot(du, dv);
        return [p[0] - dv * scale, p[1] + du * scale];
      });

      const wall = (out[a] ??= { space: [], wall: [], lines: [] });
      for (let i = 0; i < STEPS; i++) {
        const [p, q, r, s] = [inner[i], inner[i + 1], outer[i], outer[i + 1]];
        wall.wall.push(...p, ...q, ...r, ...q, ...s, ...r);
        wall.lines.push(...p, ...q, ...r, ...s);
        const [c, d] = [i, i + 1].map((k) => at(best[0] + ((best[1] - best[0]) * k) / STEPS, 0));
        wall.space.push(...c, ...p, ...q, ...c, ...q, ...d);
      }
      // Two joins can run almost along the same line. The second then finds itself covered
      held.push(wall.space, wall.wall);
    }
  }
  return out;
}
