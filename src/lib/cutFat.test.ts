import { describe, expect, it } from 'vitest';
import { findFatArea, findJoinedLumen, findLumen, findSpaceAround } from './cutFat';

const box = (u: number, v: number, w: number, h: number) => [u, v, u + w, v, u + w, v + h, u, v, u + w, v + h, u, v + h];

function covers(area: number[], u: number, v: number): boolean {
  for (let i = 0; i < area.length; i += 6) {
    const side = (a: number, b: number) =>
      (area[i + b] - area[i + a]) * (v - area[i + a + 1]) - (area[i + b + 1] - area[i + a + 1]) * (u - area[i + a]);
    const s = [side(0, 2), side(2, 4), side(4, 0)];
    if (Math.abs(s[0] + s[1] + s[2]) < 1e-9) continue;
    if (s.every((x) => x >= -1e-12) || s.every((x) => x <= 1e-12)) return true;
  }
  return false;
}

describe('the fat drawn behind a cut', () => {
  // A ring of four walls, 30 cm across, with 4 cm gaps at the corners
  const walls = [box(-0.11, -0.15, 0.22, 0.02), box(-0.11, 0.13, 0.22, 0.02), box(-0.15, -0.11, 0.02, 0.22), box(0.13, -0.11, 0.02, 0.22)];

  it('fills the space the body wall encloses, and stops just outside it', () => {
    const area = findFatArea(walls);
    expect(covers(area, 0, 0)).toBe(true);
    expect(covers(area, 0, 0.154)).toBe(true);
    expect(covers(area, 0, 0.165)).toBe(false);
  });

  it('does not join parts that lie well apart, such as an arm beside the trunk', () => {
    const area = findFatArea([box(0, 0, 0.05, 0.05), box(0.15, 0, 0.05, 0.05)]);
    expect(covers(area, 0.025, 0.025)).toBe(true);
    expect(covers(area, 0.175, 0.025)).toBe(true);
    expect(covers(area, 0.1, 0.025)).toBe(false);
  });

  it('leaves the space around a part clear up to a wall, and no further', () => {
    // A brain 8 cm across, 8 mm from a skull 6 mm thick on the left and with no skull on the right.
    // The skull has a joint 3 mm wide in it
    const skull = [box(-0.014, -0.05, 0.006, 0.09), box(-0.014, 0.043, 0.006, 0.09)];
    const space = findSpaceAround([box(0, 0, 0.08, 0.08)], skull, 0.03, 0.022);
    expect(covers(space, 0.04, 0.04)).toBe(true);
    expect(covers(space, -0.004, 0.04)).toBe(true);
    expect(covers(space, -0.018, 0.04)).toBe(false);
    expect(covers(space, 0.09, 0.04)).toBe(true);
    expect(covers(space, 0.11, 0.04)).toBe(false);
  });

  it('finds the inside of a tube cut through its open end', () => {
    // 4 cm across inside, 15 cm long, closed at one end
    const wall = [box(0, 0, 0.15, 0.004), box(0, 0.044, 0.15, 0.004), box(0, 0, 0.004, 0.048)].flat();
    const lumen = findLumen(wall);
    expect(covers(lumen, 0.07, 0.024)).toBe(true);
    expect(covers(lumen, 0.07, 0.06)).toBe(false);
    expect(covers(lumen, 0.17, 0.024)).toBe(false);
  });

  it('leaves out vessels cut on their own', () => {
    const muscle = box(0, 0, 0.05, 0.05);
    const near = box(0.06, 0.02, 0.004, 0.004);
    const far = box(0.2, 0.02, 0.004, 0.004);
    const area = findFatArea([muscle, near, far], [muscle]);
    expect(covers(area, 0.062, 0.022)).toBe(true);
    expect(covers(area, 0.202, 0.022)).toBe(false);
  });

  it('is nothing when nothing is cut', () => {
    expect(findFatArea([])).toEqual([]);
    expect(findFatArea([[]])).toEqual([]);
  });
});

describe('an organ in two lengths', () => {
  // A ring 8 cm across and 4 mm thick, its left and right halves separate with 3 mm between them
  const half = (x: number, side: number) => [
    ...box(x, 0, 0.0385, 0.004),
    ...box(x, 0.076, 0.0385, 0.004),
    ...box(side, 0, 0.004, 0.08),
  ];
  const left = half(0, 0);
  const right = half(0.0415, 0.076);

  it('is filled right across the join', () => {
    const lumen = findJoinedLumen([left, right]);
    expect(covers(lumen, 0.04, 0.04)).toBe(true);
    expect(covers(lumen, 0.01, 0.04)).toBe(true);
    expect(covers(lumen, 0.1, 0.04)).toBe(false);
  });

  it('is not filled from one length alone', () => {
    expect(covers(findJoinedLumen([left]), 0.02, 0.04)).toBe(false);
  });
});
