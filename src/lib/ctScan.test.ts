import { describe, expect, it } from 'vitest';
import levels from './spineLevels-female.json';
import rawMeta from '../../public/ct/depict-044/meta.json';
import { CT_FRAMES, getStartWindow } from './ctRegions';
import { cutCt, fromCtSlice, getCtView, matchCtToFemale, toCtSlice, widenCtView, type CtScan } from './ctScan';
import { REGION_OPTIONS, type ViewScope } from '../types/anatomy';

const meta = rawMeta as unknown as Parameters<typeof matchCtToFemale>[0];
const her = matchCtToFemale(meta) as CtScan;
const his = meta as CtScan;

describe('CT beside the female body', () => {
  it('shows the vertebra the slice passes through', () => {
    for (const [name, low, high] of levels as Array<[string, number, number]>) {
      if (name === 'sacrum') continue;
      expect(her.level[Math.round(toCtSlice(her, 'axial', (low + high) / 2))], name).toBe(name);
    }
  });

  it('converts there and back, in every view', () => {
    for (const map of [her.map, ...Object.values(her.views).flatMap((v) => (v.map ? [v.map] : []))]) {
      const scan = { ...her, map };
      for (const [axis, at] of [['axial', 1.2], ['coronal', 0.01], ['sagittal', 0.05]] as const) {
        expect(fromCtSlice(scan, axis, toCtSlice(scan, axis, at))).toBeCloseTo(at, 4);
      }
    }
  });

  it('selects only parts she has', () => {
    const named = (name: string) => her.labels.find((l) => l?.name === name)!;
    expect(named('Prostate')).toBeUndefined();
    expect(named('Urinary bladder').parts).toHaveLength(1);
  });

  it('leaves the male scan as it was', () => {
    expect(meta.labels.find((l) => l?.name === 'Prostate')!.parts).toHaveLength(1);
  });
});

describe('contrast a region opens with', () => {
  it('suits the region', () => {
    const expected: Partial<Record<ViewScope, string>> = {
      'whole-body': 'soft', 'head-neck': 'soft', brain: 'soft', 'abdomen-pelvis': 'soft', 'pelvis-perineum': 'soft',
      thorax: 'lung', 'back-spine': 'bone', 'upper-limb': 'bone', 'left-hand': 'bone', 'lower-limbs': 'bone', 'left-knee': 'bone', 'left-foot': 'bone',
      'left-shoulder': 'bone', 'left-elbow': 'bone', 'left-hip': 'bone', 'left-ankle': 'bone',
    };
    expect(Object.fromEntries(REGION_OPTIONS.map((r) => [r.id, getStartWindow(r.id)]))).toEqual(expected);
  });

  it('is the same on either side of a limb', () => {
    expect(getStartWindow('right-lower-limb')).toBe(getStartWindow('lower-limbs'));
  });
});

describe('framing of each region', () => {
  const regions = Object.keys(CT_FRAMES) as ViewScope[];
  const number = (name: string) => meta.labels.findIndex((l) => l?.name === name) + 1;
  /** Whether a region's frame holds a whole outline. */
  const holds = (scope: ViewScope, name: string) => {
    const { lo, hi } = meta.labels[number(name) - 1]!;
    return getCtView(his, scope).crop.every(([first, last], axis) => first <= lo[axis] && hi[axis] <= last);
  };

  it('gives each region of the trunk its own frame', () => {
    const crops = (['thorax', 'abdomen-pelvis', 'pelvis-perineum', 'back-spine'] as const).map((s) => JSON.stringify(getCtView(his, s).crop));
    expect(new Set(crops).size).toBe(4);
  });

  it('stays on the scan', () => {
    for (const scope of regions) {
      CT_FRAMES[scope]!.crop.forEach(([first, last], axis) => {
        expect(first, scope).toBeGreaterThanOrEqual(0);
        expect(last, scope).toBeGreaterThan(first);
        expect(last, scope).toBeLessThan(meta.size[axis]);
      });
    }
  });

  it('holds the main structures of the region whole', () => {
    const main: Partial<Record<ViewScope, string[]>> = {
      thorax: ['Heart', 'Superior lobe of left lung', 'Inferior lobe of right lung', 'Trachea and main bronchi', 'Sternum', 'Left first rib', 'Right tenth rib'],
      'abdomen-pelvis': ['Liver', 'Spleen', 'Stomach', 'Pancreas', 'Left kidney', 'Colon', 'Urinary bladder', 'Left hip bone'],
      'pelvis-perineum': ['Urinary bladder', 'Prostate', 'Sacrum', 'Left hip bone', 'Right hip bone', 'Vertebra L5'],
      'back-spine': ['Atlas (C1)', 'Vertebra T6', 'Vertebra L5', 'Sacrum', 'Spinal canal', 'Left deep back muscles'],
      brain: ['Brain'],
    };
    for (const scope of regions) for (const name of main[scope]!) expect(holds(scope, name), `${scope}: ${name}`).toBe(true);
  });

  it('frames the model at the same heights on both bodies', () => {
    for (const scope of regions) {
      const { crop, up } = CT_FRAMES[scope]!;
      for (const [body, scan] of [['male', his], ['female', her]] as const) {
        const view = getCtView(scan, scope);
        crop[2].forEach((slice, end) => expect(fromCtSlice(view, 'axial', slice), `${scope} ${body}`).toBeCloseTo(up[body][end], 2));
      }
    }
  });

  it('keeps the trunk matched as before, and the brain matched at the front and back of the skull', () => {
    for (const scan of [his, her]) {
      for (const scope of regions.filter((s) => s !== 'brain')) expect(getCtView(scan, scope).map).toBe(scan.map);
    }
    const { front } = CT_FRAMES.brain!;
    const bones = her.labels[number('Skull') - 1]!.parts;
    const { lo, hi, parts } = meta.labels[number('Skull') - 1]!;
    for (const [pairs, skull] of [[front!.male, parts], [front!.female, bones]] as const) {
      expect(pairs.map(([slice]) => slice)).toEqual([lo[1], hi[1]]);
      expect(pairs[0][1]).toBeCloseTo(Math.max(...skull.map((p) => p.hi[2])), 2);
      expect(pairs[1][1]).toBeCloseTo(Math.min(...skull.map((p) => p.lo[2])), 2);
    }
    expect(getCtView(his, 'brain').map[1]).toBe(front!.male);
  });

  it('widens for a selected structure outside the frame, and only then', () => {
    const pelvis = getCtView(his, 'pelvis-perineum');
    expect(widenCtView(pelvis, [number('Urinary bladder'), number('Left femur')])).toBe(pelvis);
    const wide = widenCtView(pelvis, [number('Liver')]);
    expect(wide.crop[2][0]).toBe(pelvis.crop[2][0]);
    expect(wide.crop[2][1]).toBeGreaterThanOrEqual(meta.labels[number('Liver') - 1]!.hi[2]);
  });

  it('cuts the picture and its outlines from the same place', () => {
    const [nx, ny, nz] = [6, 5, 4];
    const label = Uint8Array.from({ length: nx * ny * nz }, (_, i) => i);
    const tiny = { size: [nx, ny, nz], crop: [[1, 4], [2, 4], [1, 2]], grey: label, label } as unknown as CtScan;
    const at = (x: number, y: number, z: number) => x + nx * (y + ny * z);
    const first = (axis: 'axial' | 'coronal' | 'sagittal') => {
      const { width, height, grey, label: outline } = cutCt(tiny, axis, 3);
      expect(outline).toEqual(grey);
      return [width, height, grey[0]];
    };
    expect(first('axial')).toEqual([4, 3, at(1, 2, 3)]);
    expect(first('coronal')).toEqual([4, 2, at(1, 3, 2)]);
    expect(first('sagittal')).toEqual([3, 2, at(3, 2, 2)]);
  });
});
