import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { cutInnerSide, cutPart, LARGE_BOWEL, prepareForSlicing } from './crossSection';
import { drawEndWalls } from './endWall';
import { closeInnerLines, fillRings } from './hollowWall';

/** A length of bowel along x with a wall 2 mm thick, open at both ends, cut along its length. */
function lengthOfBowel(from: number, to: number, radius = 0.02) {
  const profile = [
    [radius, from],
    [radius, to],
    [radius - 0.002, to],
    [radius - 0.002, from],
    [radius, from],
  ].map(([x, y]) => new THREE.Vector2(x, y));
  const geometry = new THREE.LatheGeometry(profile, 32);
  geometry.rotateZ(-Math.PI / 2);
  const part = prepareForSlicing(geometry, new THREE.Matrix4(), 'organs', 'Rectum');
  const cut = cutPart(part, 'axial', 0.0011)!;
  cut.innerLines = cutInnerSide(part, 'axial', 0.0011);
  cut.cavities.push(...fillRings(closeInnerLines(cut.innerLines)));
  return { cut, opensOut: false };
}

const range = (flat: number[], offset: number) => {
  const values = flat.filter((_, i) => i % 2 === offset);
  return [Math.min(...values), Math.max(...values)];
};
const square = (u: number, v: number, half: number) => [
  u - half, v - half, u + half, v - half, u + half, v + half,
  u - half, v - half, u + half, v + half, u - half, v + half,
];

describe('the wall drawn where the large bowel is cut through an open end', () => {
  it('closes each open end, rounded outwards', () => {
    const [wall] = drawEndWalls([lengthOfBowel(0, 0.1)], []);
    const [left, right] = range(wall!.wall, 0);
    // 13% of a gap of 3.6 cm, and the wall itself
    expect(left).toBeCloseTo(-0.0067, 3);
    expect(right).toBeCloseTo(0.1067, 3);
    const [top, bottom] = range(wall!.wall, 1);
    expect(bottom - top).toBeGreaterThan(0.034);
    expect(bottom - top).toBeLessThan(0.041);
  });

  it('is flatter where something lies close by, and leaves it outside', () => {
    for (const vessel of [square(0.1035, 0, 0.0005), square(0.1055, 0, 0.0008)]) {
      const [wall] = drawEndWalls([lengthOfBowel(0, 0.1)], [vessel]);
      expect(range(wall!.wall, 0)[1]).toBeLessThan(range(vessel, 0)[0]);
      expect(range(wall!.wall, 0)[0]).toBeCloseTo(-0.0067, 3);
    }
  });

  it('stays rounded away from a vessel near one end of the gap', () => {
    const [wall] = drawEndWalls([lengthOfBowel(0, 0.1)], [square(0.103, 0.013, 0.0005)]);
    /** How far out the wall on the right reaches at this height. */
    const beyond = (v: number) => {
      const lines = wall!.lines;
      let most = -Infinity;
      for (let i = 0; i < lines.length; i += 4) {
        const [u1, v1, u2, v2] = lines.slice(i, i + 4);
        if (v1 > v !== v2 > v) most = Math.max(most, u1 + ((u2 - u1) * (v - v1)) / (v2 - v1));
      }
      return most;
    };
    for (const v of [0.0125, 0.013, 0.0135]) expect(beyond(v)).toBeLessThan(0.1025);
    expect(beyond(-0.006)).toBeGreaterThan(0.1045);
  });

  it('is not drawn between two lengths that open into each other', () => {
    const walls = drawEndWalls([lengthOfBowel(0, 0.08), lengthOfBowel(0.081, 0.16)], []);
    const us = walls.flatMap((w) => w?.wall ?? []).filter((_, i) => i % 2 === 0);
    expect(us.length).toBeGreaterThan(0);
    expect(us.every((u) => u < 0.001 || u > 0.159)).toBe(true);
  });

  it('is drawn once, however many ways the ends join up', () => {
    const [one] = drawEndWalls([lengthOfBowel(0, 0.1)], []);
    expect(one!.wall.length).toBe(2 * 24 * 12);
  });

  it('leaves the anus open', () => {
    expect(LARGE_BOWEL.test('Anal canal')).toBe(true);
    expect(drawEndWalls([{ ...lengthOfBowel(0, 0.04), opensOut: true }], [])).toEqual([null]);
  });
});
