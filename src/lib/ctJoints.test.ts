import { describe, expect, it } from 'vitest';
import rawMeta from '../../public/ct/depict-044/meta.json';
import hisFoot from '../../public/ct/visible-human-female-foot/meta-male.json';
import { LIMB_REGIONS } from '../types/anatomy';
import { getJointBox } from './jointRegions';
import { getCtView, toCtSlice, type CtScan } from './ctScan';

const meta = rawMeta as unknown as CtScan;
const SHOWN = LIMB_REGIONS.filter((l) => ['Shoulder', 'Elbow', 'Hip'].includes(l.label)).flatMap(({ label, scopes }) => Object.entries(scopes).map(([side, scope]) => ({ label, side, scope })));

describe.each(SHOWN)('CT of the $label, $side', ({ label, side, scope }) => {
  const view = getCtView(meta, scope);
  const [low, high] = getJointBox(scope)!;

  it('shows the same stretch as the model beside it', () => {
    const at = (axis: 'axial' | 'sagittal' | 'coronal', position: number) => Math.round(toCtSlice(view, axis, position));
    expect(view.crop[2]).toEqual([at('axial', low[1]), at('axial', high[1])]);
    view.crop.forEach(([first, last], axis) => {
      expect(first).toBeLessThan(last);
      expect(first).toBeGreaterThanOrEqual(0);
      expect(last).toBeLessThan(meta.size[axis]);
    });
    expect(view.crop[0][0]).toBe(Math.max(0, at('sagittal', low[0])));
    expect(view.crop[1][0]).toBe(Math.max(0, at('coronal', high[2])));
  });

  it('holds the bone of that side at the level of the model', () => {
    for (const s of side === 'both' ? ['Left', 'Right'] : [side === 'left' ? 'Left' : 'Right']) {
      const bone = meta.labels.find((l) => l?.name === `${s} ${label === 'Hip' ? 'femur' : 'humerus'}`)!;
      const end = label === 'Elbow' ? bone.lo[2] : bone.hi[2];
      expect(end).toBeGreaterThan(view.crop[2][0]);
      expect(end).toBeLessThan(view.crop[2][1]);
    }
  });
});

it.each(['left-ankle', 'right-ankle', 'both-ankles'] as const)('CT of %s stops short of the toes, at the front of the model beside it', (scope) => {
  const scan = hisFoot as unknown as CtScan;
  const view = getCtView(scan, scope);
  const [low, high] = getJointBox(scope)!;
  expect(view.crop[1][0]).toBe(Math.round(toCtSlice(view, 'coronal', high[2])));
  expect(view.crop[1][0]).toBeGreaterThan(100);
  expect(view.crop[1][1]).toBeLessThanOrEqual(Math.round(toCtSlice(view, 'coronal', low[2])));
  expect(view.crop[2][0]).toBeGreaterThanOrEqual(0);
  expect(view.crop[2][1]).toBeGreaterThan(150);
});
