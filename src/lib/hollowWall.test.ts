import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { cutInnerSide, prepareForSlicing } from './crossSection';
import { closeInnerLines, fillRings } from './hollowWall';

const OUTER = 0.03;
const INNER = 0.027;

/** A length of bowel along x: a wall 3 mm thick round a space 5.4 cm across, open at both ends. `folds` pinches it in. */
function tube(from: number, to: number, folds = 0) {
  const steps = 24;
  const profile: THREE.Vector2[] = [];
  const pinch = (i: number) => folds * (1 - Math.cos((i / steps) * Math.PI * 6)) * 0.5;
  for (let i = 0; i <= steps; i++) profile.push(new THREE.Vector2(OUTER - pinch(i), from + ((to - from) * i) / steps));
  for (let i = steps; i >= 0; i--) profile.push(new THREE.Vector2(INNER - pinch(i), from + ((to - from) * i) / steps));
  profile.push(profile[0].clone());
  const geometry = new THREE.LatheGeometry(profile, 32);
  geometry.rotateZ(-Math.PI / 2);
  return prepareForSlicing(geometry, new THREE.Matrix4(), 'organs', 'Sigmoid colon');
}

function covers(area: number[], u: number, v: number): boolean {
  for (let i = 0; i < area.length; i += 6) {
    const side = (a: number, b: number) =>
      (area[i + b] - area[i + a]) * (v - area[i + a + 1]) - (area[i + b + 1] - area[i + a + 1]) * (u - area[i + a]);
    const s = [side(0, 2), side(2, 4), side(4, 0)];
    if (s.every((x) => x >= -1e-12) || s.every((x) => x <= 1e-12)) return true;
  }
  return false;
}

const held = (...parts: ReturnType<typeof tube>[]) =>
  fillRings(closeInnerLines(parts.flatMap((p) => cutInnerSide(p, 'axial', 0.0011))));

describe('what a hollow organ holds, cut along its length', () => {
  it('is filled up to the inner side of the wall and never beyond the wall', () => {
    const area = held(tube(0, 0.15));
    for (const x of [0.01, 0.075, 0.14]) {
      for (const side of [-1, 1]) {
        expect(covers(area, x, side * 0.0255)).toBe(true);
        expect(covers(area, x, side * 0.0302)).toBe(false);
      }
    }
    expect(covers(area, -0.002, 0)).toBe(false);
    expect(covers(area, 0.152, 0)).toBe(false);
  });

  it('stays out of the folds on the outside of the wall', () => {
    // The folds are 1 cm deep, a third of the way along each
    const area = held(tube(0, 0.15, 0.01));
    expect(covers(area, 0.025, 0.0155)).toBe(true);
    expect(covers(area, 0.025, 0.0215)).toBe(false);
    expect(covers(area, 0.05, 0.0255)).toBe(true);
  });

  it('runs across the join between two lengths, but not to a separate one', () => {
    const joined = held(tube(0, 0.08), tube(0.082, 0.16));
    expect(covers(joined, 0.081, 0)).toBe(true);
    expect(covers(joined, 0.081, 0.0302)).toBe(false);
    const apart = held(tube(0, 0.08), tube(0.16, 0.24));
    expect(covers(apart, 0.04, 0)).toBe(true);
    expect(covers(apart, 0.2, 0)).toBe(true);
    expect(covers(apart, 0.12, 0)).toBe(false);
  });

  it('is nothing for an organ modelled solid', () => {
    const solid = prepareForSlicing(new THREE.CapsuleGeometry(0.02, 0.06, 8, 24), new THREE.Matrix4(), 'organs', 'Gallbladder');
    expect(cutInnerSide(solid, 'coronal', 0.001)).toEqual([]);
  });
});
