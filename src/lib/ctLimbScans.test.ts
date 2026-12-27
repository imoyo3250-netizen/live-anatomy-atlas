import { describe, expect, it } from 'vitest';
import hisFoot from '../../public/ct/visible-human-female-foot/meta-male.json';
import herFoot from '../../public/ct/visible-human-female-foot/meta-female.json';
import hisKnee from '../../public/ct/visible-human-female-knee/meta-male.json';
import herKnee from '../../public/ct/visible-human-female-knee/meta-female.json';
import type { ViewScope } from '../types/anatomy';
import { getCtNames } from './ctNames';
import { fromCtSlice, getCtSource, getCtView, toCtSlice, type CtScan } from './ctScan';

const AXES = [['sagittal', 0], ['coronal', 2], ['axial', 1]] as const;
const REGIONS = [
  ['knee', ['left-knee', 'right-knee', 'both-knees'], 8, [hisKnee, herKnee]],
  ['foot', ['left-foot', 'right-foot', 'both-feet'], 30, [hisFoot, herFoot]],
] as const;

describe.each(REGIONS)('CT of the %s', (region, scopes, count, metas) => {
  const scans = metas as unknown as CtScan[];

  it('is used for its own region only', () => {
    for (const scope of scopes) expect(getCtSource(scope as ViewScope)).toBe(`visible-human-female-${region}`);
    expect(getCtSource('lower-limbs')).toBe('depict-044');
  });

  it('links every outline to a part of each body', () => {
    for (const scan of scans) {
      expect(scan.labels).toHaveLength(count);
      expect(scan.labels.every((l) => l!.parts.length > 0)).toBe(true);
    }
  });

  it('keeps each side on its own side', () => {
    for (const { labels } of scans) {
      for (const l of labels) {
        for (const p of l!.parts) {
          expect(p.mesh.endsWith(l!.name.startsWith('Left') ? '.l' : '.r'), l!.name).toBe(true);
          expect((p.lo[0] + p.hi[0]) / 2 > 0, l!.name).toBe(l!.name.startsWith('Left'));
        }
      }
    }
  });

  it('names every outline in the key', () => {
    const names = getCtNames(scopes[2] as ViewScope);
    for (const l of scans[0].labels) expect(names).toContain(l!.name);
  });

  it('converts there and back in every view', () => {
    for (const scan of scans) {
      for (const scope of scopes) {
        const view = getCtView(scan, scope as ViewScope);
        for (const [axis] of AXES) {
          const at = fromCtSlice(view, axis, 100);
          expect(toCtSlice(view, axis, at)).toBeCloseTo(100, 3);
        }
      }
    }
  });

  // The scan was turned to stand like the female model, so her bones should sit where its outlines do
  it('puts the outlines where the female model has the bones', () => {
    const [, her] = scans;
    for (const l of her.labels) {
      if (/tibia|fibula|femur|toe/.test(l!.name)) continue; // Cut by the edge of the scan, or many bones in one
      const view = getCtView(her, scopes[l!.name.startsWith('Left') ? 0 : 1] as ViewScope);
      for (const [axis, up] of AXES) {
        const i = axis === 'sagittal' ? 0 : axis === 'coronal' ? 1 : 2;
        const middle = fromCtSlice(view, axis, (l!.lo[i] + l!.hi[i]) / 2);
        expect(Math.abs(middle - (l!.parts[0].lo[up] + l!.parts[0].hi[up]) / 2), `${l!.name} ${axis}`).toBeLessThan(0.006);
      }
    }
  });
});
