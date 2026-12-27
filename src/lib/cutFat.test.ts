import { describe, expect, it } from 'vitest';
import { findFatArea, findLumen } from './cutFat';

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

  it('stops at the height it is given', () => {
    const area = findFatArea(walls, 0.05);
    expect(covers(area, 0, 0.04)).toBe(true);
    expect(covers(area, 0, 0.06)).toBe(false);
  });

  it('finds the inside of a tube cut through its open end', () => {
    // 4 cm across inside, 15 cm long, closed at one end
    const wall = [box(0, 0, 0.15, 0.004), box(0, 0.044, 0.15, 0.004), box(0, 0, 0.004, 0.048)].flat();
    const lumen = findLumen(wall);
    expect(covers(lumen, 0.07, 0.024)).toBe(true);
    expect(covers(lumen, 0.07, 0.06)).toBe(false);
    expect(covers(lumen, 0.17, 0.024)).toBe(false);
  });

  it('is nothing when nothing is cut', () => {
    expect(findFatArea([])).toEqual([]);
    expect(findFatArea([[]])).toEqual([]);
  });
});
