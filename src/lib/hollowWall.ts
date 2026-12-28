import * as THREE from 'three';

/**
 * Most hollow organs are modelled as a wall with open ends, so a cut through an end shows a wall that does
 * not close. What the organ holds is then found from the inner side of the wall alone: its lines are
 * joined up across the openings, and the space can never spill past the wall.
 */

/** Rays that meet no wall within this, in metres, have left the organ. Wider than any of them. */
const REACH = 0.08;
/** Size of the boxes the triangles are sorted into, in metres. */
const BOX = 0.01;
/** Triangles looked at per organ. The rest take the side of the ones they lie flattest against. */
const SAMPLES = 250;
/** More rays than this leaving a surface meet a wall again: it faces the inside. Fewer do near an open end. */
const INNER_SHARE = 0.35;
/** Votes that make up a patch's mind, so that it is not joined to one of the other side. */
const SURE = 3;

type Vec = [number, number, number];

/** 1 for each triangle on the inner side of a hollow organ's wall. All 0 for one modelled solid. */
export function findInnerSide(positions: Float32Array, triangles: Uint32Array): Uint8Array {
  const count = triangles.length / 3;
  const vertexCount = positions.length / 3;
  const normals = new Float64Array(triangles.length);
  const at = (corner: number): Vec => {
    const i = triangles[corner] * 3;
    return [positions[i], positions[i + 1], positions[i + 2]];
  };

  const boxes = new Map<number, number[]>();
  const boxKey = (x: number, y: number, z: number) => ((x + 512) * 1024 + y + 512) * 1024 + z + 512;
  let volume = 0;
  for (let t = 0; t < count; t++) {
    const [a, b, c] = [at(t * 3), at(t * 3 + 1), at(t * 3 + 2)];
    const [ux, uy, uz] = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    const [vx, vy, vz] = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    const n = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
    volume += a[0] * n[0] + a[1] * n[1] + a[2] * n[2];
    const length = Math.hypot(n[0], n[1], n[2]) || 1;
    for (let k = 0; k < 3; k++) normals[t * 3 + k] = n[k] / length;
    const from = [0, 1, 2].map((k) => Math.floor(Math.min(a[k], b[k], c[k]) / BOX));
    const to = [0, 1, 2].map((k) => Math.floor(Math.max(a[k], b[k], c[k]) / BOX));
    for (let x = from[0]; x <= to[0]; x++) {
      for (let y = from[1]; y <= to[1]; y++) {
        for (let z = from[2]; z <= to[2]; z++) {
          const key = boxKey(x, y, z);
          const list = boxes.get(key);
          if (list) list.push(t);
          else boxes.set(key, [t]);
        }
      }
    }
  }
  // Normals must point out of the wall, into the space on either side of it
  if (volume < 0) for (let i = 0; i < normals.length; i++) normals[i] = -normals[i];

  const meets = (t: number, o: Vec, d: Vec): boolean => {
    const [a, b, c] = [at(t * 3), at(t * 3 + 1), at(t * 3 + 2)];
    const [e1x, e1y, e1z] = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    const [e2x, e2y, e2z] = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    const px = d[1] * e2z - d[2] * e2y;
    const py = d[2] * e2x - d[0] * e2z;
    const pz = d[0] * e2y - d[1] * e2x;
    const det = e1x * px + e1y * py + e1z * pz;
    if (Math.abs(det) < 1e-16) return false;
    const [sx, sy, sz] = [o[0] - a[0], o[1] - a[1], o[2] - a[2]];
    const u = (sx * px + sy * py + sz * pz) / det;
    if (u < 0 || u > 1) return false;
    const qx = sy * e1z - sz * e1y;
    const qy = sz * e1x - sx * e1z;
    const qz = sx * e1y - sy * e1x;
    const v = (d[0] * qx + d[1] * qy + d[2] * qz) / det;
    if (v < 0 || u + v > 1) return false;
    const along = (e2x * qx + e2y * qy + e2z * qz) / det;
    return along > 1e-5 && along < REACH;
  };
  const meetsWall = (o: Vec, d: Vec): boolean => {
    let last = NaN;
    for (let s = 0; s <= REACH; s += BOX / 3) {
      const key = boxKey(
        Math.floor((o[0] + d[0] * s) / BOX),
        Math.floor((o[1] + d[1] * s) / BOX),
        Math.floor((o[2] + d[2] * s) / BOX)
      );
      if (key === last) continue;
      last = key;
      const list = boxes.get(key);
      if (list?.some((t) => meets(t, o, d))) return true;
    }
    return false;
  };

  const votes = new Float64Array(count);
  const stride = Math.max(1, Math.floor(count / SAMPLES));
  for (let t = 0; t < count; t += stride) {
    const [a, b, c] = [at(t * 3), at(t * 3 + 1), at(t * 3 + 2)];
    const o = [0, 1, 2].map((k) => (a[k] + b[k] + c[k]) / 3) as Vec;
    const n = [normals[t * 3], normals[t * 3 + 1], normals[t * 3 + 2]] as Vec;
    // Straight out, and tilted by 45 degrees in six directions
    const side: Vec = Math.abs(n[0]) < 0.7 ? [1, 0, 0] : [0, 1, 0];
    const p: Vec = [n[1] * side[2] - n[2] * side[1], n[2] * side[0] - n[0] * side[2], n[0] * side[1] - n[1] * side[0]];
    const size = Math.hypot(...p) || 1;
    for (let k = 0; k < 3; k++) p[k] /= size;
    const q: Vec = [n[1] * p[2] - n[2] * p[1], n[2] * p[0] - n[0] * p[2], n[0] * p[1] - n[1] * p[0]];
    let hits = meetsWall(o, n) ? 1 : 0;
    for (let i = 0; i < 6; i++) {
      const cos = Math.cos((i * Math.PI) / 3);
      const sin = Math.sin((i * Math.PI) / 3);
      const d = [0, 1, 2].map((k) => (n[k] + p[k] * cos + q[k] * sin) * Math.SQRT1_2) as Vec;
      if (meetsWall(o, d)) hits++;
    }
    votes[t] = hits / 7 - INNER_SHARE;
  }

  // The two sides meet at the rims of the openings, the sharpest edges. So the surface is put together
  // from its flattest edges on, and patches that are sure of being on opposite sides stay apart
  const firstAt = new Map<number, number>();
  const edges: Array<[number, number, number]> = [];
  for (let t = 0; t < count; t++) {
    for (let j = 0; j < 3; j++) {
      const a = triangles[t * 3 + j];
      const b = triangles[t * 3 + ((j + 1) % 3)];
      const key = Math.min(a, b) * vertexCount + Math.max(a, b);
      const other = firstAt.get(key);
      if (other === undefined) firstAt.set(key, t);
      else {
        let flatness = 0;
        for (let k = 0; k < 3; k++) flatness += normals[t * 3 + k] * normals[other * 3 + k];
        edges.push([flatness, other, t]);
      }
    }
  }
  edges.sort((a, b) => b[0] - a[0]);
  const parent = Int32Array.from({ length: count }, (_, i) => i);
  const find = (i: number) => {
    while (parent[i] !== i) i = parent[i] = parent[parent[i]];
    return i;
  };
  for (const [, s, t] of edges) {
    const [a, b] = [find(s), find(t)];
    if (a === b || (Math.min(Math.abs(votes[a]), Math.abs(votes[b])) >= SURE && votes[a] > 0 !== votes[b] > 0)) continue;
    parent[a] = b;
    votes[b] += votes[a];
  }
  return Uint8Array.from({ length: count }, (_, t) => (votes[find(t)] > 0 ? 1 : 0));
}

/** Triangles covering what the given rings enclose, as flat (u, v) pairs. */
export function fillRings(rings: InnerLine[]): number[] {
  const out: number[] = [];
  for (const ring of rings) {
    const points: THREE.Vector2[] = [];
    for (let i = 0; i < ring.length; i += 2) points.push(new THREE.Vector2(ring[i], ring[i + 1]));
    for (const face of THREE.ShapeUtils.triangulateShape(points, [])) {
      for (const corner of face) out.push(points[corner].x, points[corner].y);
    }
  }
  return out;
}

/** Points along the inner side of a wall as flat (u, v) pairs, with the space it holds always to the same hand. */
export type InnerLine = number[];

/** Where the end of one line, by its place in the list, was joined straight across to the start of another. */
export interface Join {
  from: [number, number];
  to: [number, number];
  lines: [number, number];
}

/**
 * Joins the open lines of an inner side into rings, each end to the nearest start. The lines of several
 * lengths of one organ can be given together: what they hold runs across the joins.
 */
export function joinInnerLines(lines: InnerLine[]): Array<{ ring: InnerLine; joins: Join[] }> {
  const links: Array<[number, number, number]> = [];
  lines.forEach((a, i) =>
    lines.forEach((b, j) => links.push([Math.hypot(a[a.length - 2] - b[0], a[a.length - 1] - b[1]), i, j]))
  );
  links.sort((a, b) => a[0] - b[0]);
  const next = new Map<number, number>();
  const taken = new Set<number>();
  for (const [, i, j] of links) {
    if (next.has(i) || taken.has(j)) continue;
    next.set(i, j);
    taken.add(j);
  }
  const rings: Array<{ ring: InnerLine; joins: Join[] }> = [];
  const done = new Set<number>();
  for (let start = 0; start < lines.length; start++) {
    const ring: InnerLine = [];
    const joins: Join[] = [];
    for (let i = start; !done.has(i); i = next.get(i)!) {
      done.add(i);
      for (const value of lines[i]) ring.push(value);
      const j = next.get(i)!;
      joins.push({ from: lines[i].slice(-2) as Join['from'], to: lines[j].slice(0, 2) as Join['to'], lines: [i, j] });
    }
    if (ring.length > 4) rings.push({ ring, joins });
  }
  return rings;
}

export function closeInnerLines(lines: InnerLine[]): InnerLine[] {
  return joinInnerLines(lines).map(({ ring }) => ring);
}
