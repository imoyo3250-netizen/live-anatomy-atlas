import { describe, expect, it } from 'vitest';
import rawMeta from '../../public/ct/depict-044/meta.json';
import { REGION_OPTIONS } from '../types/anatomy';
import { findDeepestPoints, getCtNames, markCtSlice, shortCtName, type MarkLayout, shareCtNames } from './ctNames';
import { findCtLabels, getCtSource, matchCtToFemale, type CtScan, type CtSlice } from './ctScan';

const meta = rawMeta as unknown as Parameters<typeof matchCtToFemale>[0];
const his = meta as CtScan;
const her = matchCtToFemale(meta) as CtScan;
const number = (name: string) => his.labels.findIndex((l) => l?.name === name) + 1;

/** A slice with a rectangle for each structure: left, top, width, height. */
function draw(shapes: Array<[string, number, number, number, number]>, width = 120, height = 60) {
  const label = new Uint8Array(width * height);
  for (const [name, left, top, w, h] of shapes) {
    for (let y = top; y < top + h; y++) label.fill(number(name), y * width + left, y * width + left + w);
  }
  const areas = new Map(shapes.map(([name, , , w, h]) => [number(name), { area: w * h }]));
  return { slice: { width, height, grey: label, label } as CtSlice, areas };
}

const layout: MarkLayout = {
  radius: 7,
  bounds: { left: 0, top: 0, right: 240, bottom: 120 },
  taken: null,
  rows: 2,
  rowWidth: 300,
  reserved: 36,
  measure: (name) => 30 + name.length * 6,
};
const mark = (scan: CtScan, names: string[], shapes: Parameters<typeof draw>[0], options: Partial<MarkLayout> = {}) => {
  const { slice, areas } = draw(shapes);
  return markCtSlice(scan, names, slice, areas, true, ({ x, y }) => ({ x: x * 2, y: y * 2 }), { ...layout, ...options });
};

describe('names on the CT', () => {
  it('uses only names the scan has', () => {
    const known = new Set(his.labels.map((l) => l?.name));
    for (const { id } of REGION_OPTIONS) {
      if (getCtSource(id) !== 'depict-044') continue; // ctLimbScans.test.ts covers those
      const names = getCtNames(id);
      expect(names.filter((n) => !known.has(n)), id).toEqual([]);
      expect(new Set(names).size, id).toBe(names.length);
    }
  });

  it('puts the point inside the thickest part of a structure', () => {
    const { slice } = draw([['Liver', 10, 10, 40, 4], ['Liver', 60, 10, 21, 21]]);
    expect(findDeepestPoints(slice).get(number('Liver'))).toEqual({ x: 70.5, y: 20.5 });
  });

  it('numbers in order of importance, with no gaps', () => {
    const marks = mark(his, ['Liver', 'Spleen', 'Aorta'], [['Aorta', 50, 30, 10, 10], ['Liver', 5, 5, 30, 30]]);
    expect(marks.map((m) => [m.text, m.name])).toEqual([['1', 'Liver'], ['2', 'Aorta']]);
  });

  it('never lets badges touch, and leaves out what has no room', () => {
    const names = ['Aorta', 'Inferior vena cava', 'Duodenum', 'Pancreas', 'Stomach', 'Colon', 'Spleen', 'Liver'];
    const crowd = names.map((n, i): [string, number, number, number, number] => [n, 50 + (i % 4) * 6, 25 + Math.floor(i / 4) * 6, 6, 6]);
    for (const bounds of [layout.bounds, { left: 90, top: 40, right: 150, bottom: 80 }]) {
      const marks = mark(his, names, crowd, { bounds, rows: 9 });
      expect(marks.length).toBeGreaterThan(1);
      for (const a of marks) {
        expect(a.x - a.halfWidth).toBeGreaterThanOrEqual(bounds.left);
        for (const b of marks) if (a !== b) expect(Math.abs(a.x - b.x) >= 14 || Math.abs(a.y - b.y) >= 14).toBe(true);
      }
      expect(marks.map((m) => m.text)).toEqual(marks.map((_, i) => String(i + 1)));
    }
  });

  it('keeps clear of the name of the selected structure', () => {
    const [free] = mark(his, ['Liver'], [['Liver', 40, 20, 20, 20]]);
    const taken = { left: free.x - 10, right: free.x + 10, top: free.y - 5, bottom: free.y + 5 };
    const [moved] = mark(his, ['Liver'], [['Liver', 40, 20, 20, 20]], { taken });
    expect(Math.abs(moved.x - free.x) >= 17 || Math.abs(moved.y - free.y) >= 12).toBe(true);
  });

  it('fills no more rows than the key has', () => {
    const names = ['Liver', 'Spleen', 'Pancreas', 'Stomach', 'Duodenum', 'Aorta'];
    const shapes = names.map((n, i): [string, number, number, number, number] => [n, 5 + i * 18, 20, 10, 10]);
    expect(mark(his, names, shapes, { rows: 1, rowWidth: 200 }).map((m) => m.name)).toEqual(['Liver', 'Spleen']);
  });

  it('writes the level on a vertebra instead of using the key', () => {
    const marks = mark(his, ['Aorta'], [['Vertebra T12', 40, 20, 20, 20], ['Atlas (C1)', 80, 20, 20, 20]]);
    expect(marks.map((m) => [m.text, m.name])).toEqual([['T12', null], ['C1', null]]);
  });

  it('writes every level on a spine MRI, and moves the numbers instead', () => {
    const levels = ['T7', 'T8', 'T9', 'T10', 'T11', 'T12'];
    const shapes: Parameters<typeof draw>[0] = levels.map((l, i) => [`Vertebra ${l}`, 40, 1 + i * 9, 14, 8]);
    const spine = { ...his, isMri: true } as CtScan;
    const marks = mark(spine, ['Spinal canal'], [...shapes, ['Spinal canal', 54, 1, 5, 54]]);
    expect(marks.filter((m) => m.name === null).map((m) => m.text).sort()).toEqual([...levels].sort());
    expect(marks.filter((m) => m.name).map((m) => m.text)).toEqual(['1']);
    // Too small for them all: those shown stay on their own bone
    const small = mark(spine, ['Spinal canal'], [...shapes, ['Spinal canal', 54, 1, 5, 54]], { radius: 10 }).filter((m) => m.name === null);
    expect(small.length).toBeGreaterThan(2);
    for (const m of small) expect([m.x, m.y]).toEqual([m.at.x, m.at.y]);
  });

  it('names a prostate on the male only', () => {
    const shapes: Parameters<typeof draw>[0] = [['Prostate', 40, 20, 20, 20], ['Urinary bladder', 80, 20, 20, 20]];
    const names = getCtNames('pelvis-perineum');
    expect(mark(his, names, shapes).map((m) => m.name)).toContain('Prostate');
    expect(mark(her, names, shapes).map((m) => m.name)).toEqual(['Urinary bladder']);
  });

  it('shortens names without losing the side', () => {
    expect(shortCtName('Superior lobe of left lung')).toBe('Left upper lobe');
    expect(shortCtName('Right gluteus maximus muscle')).toBe('Right gluteus maximus');
    expect(shortCtName('Colon', true)).toBe('Colon');
    expect(shortCtName('Colon', false)).toBe('Colon and rectum');
  });
});

describe('numbers shared by two scans', () => {
  const scan = (levels: Record<string, [number, number]>) =>
    ({ labels: Object.entries(levels).map(([name, [lo, hi]]) => ({ name, lo: [0, 0, lo], hi: [9, 9, hi] })) }) as unknown as CtScan;
  const ct = { scan: scan({ Liver: [0, 9], Heart: [5, 9], Aorta: [0, 9], Colon: [0, 2] }), index: 6, names: ['Heart', 'Liver', 'Aorta', 'Colon'] };
  const mri = { scan: scan({ Sternum: [0, 9], Aorta: [0, 9], Heart: [0, 9] }), index: 3, names: ['Heart', 'Sternum', 'Aorta'] };

  it('starts with what both show, then takes turns, then what this slice misses', () => {
    const { names, numbers } = shareCtNames('axial', [ct, mri]);
    expect(names).toEqual(['Heart', 'Aorta', 'Liver', 'Sternum', 'Colon']);
    expect([...numbers.values()]).toEqual([1, 2, 3, 4, 5]);
  });

  it('works while a scan is still loading', () => {
    expect(shareCtNames('axial', [ct, { scan: null, index: -1, names: mri.names }]).names.slice(0, 3)).toEqual(['Heart', 'Liver', 'Aorta']);
  });
});

it('outlines the aorta for a card that also holds a branch with an outline of its own', () => {
  const found = findCtLabels(his, new Set(['Ascending aorta', 'Aortic arch', 'Thoracic aorta', 'Brachiocephalic trunk']));
  expect(found.map((l) => his.labels[l - 1]!.name).sort()).toEqual(['Aorta', 'Brachiocephalic trunk']);
});

it('numbers a single scan by what matters most on either, whichever is in view', () => {
  const scan = (names: string[]) => ({ labels: names.map((name) => ({ name, lo: [0, 0, 0], hi: [9, 9, 9] })) }) as unknown as CtScan;
  const [onCt, onMri] = [['Sacrum', 'Left hip bone', 'Aorta'], ['Uterus', 'Sacrum', 'Ovary']];
  const { names } = shareCtNames('axial', [{ scan: scan(onCt), index: 3, names: onCt }, { scan: scan(onMri), index: 3, names: onMri }], false);
  expect(names).toEqual(['Sacrum', 'Uterus', 'Left hip bone', 'Aorta', 'Ovary']);
});
