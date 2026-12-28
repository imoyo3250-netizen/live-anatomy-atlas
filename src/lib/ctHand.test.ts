import { describe, expect, it } from 'vitest';
import rawMeta from '../../public/ct/depict-044/meta.json';
import { turnHands } from './ctHand';
import { cutCt, fromCtSlice, getCtView, toCtSlice, type CtScan } from './ctScan';

const meta = rawMeta as unknown as CtScan;
const [nx, ny, nz] = meta.size;
const empty: CtScan = { ...meta, grey: new Uint8Array(nx * ny * nz), label: new Uint8Array(0) };
type Vector = [number, number, number];

/** The third metacarpal's two ends: voxel on the scan, and metres from the right, front to back and up on each body. */
const ENDS: Array<{ side: 'left' | 'right'; at: Vector; male: Vector; female: Vector }> = [
  { side: 'left', at: [314, 144, 133], male: [0.267, 0.019, 0.831], female: [0.265, 0.027, 0.831] },
  { side: 'left', at: [307, 150, 100], male: [0.274, 0.036, 0.775], female: [0.274, 0.042, 0.778] },
  { side: 'right', at: [25, 141, 133], male: [-0.267, 0.019, 0.831], female: [-0.246, 0.013, 0.82] },
  { side: 'right', at: [31, 148, 102], male: [-0.274, 0.036, 0.775], female: [-0.255, 0.026, 0.767] },
];

/** The scan with nothing on it but a small bright ball. */
function withBall([x, y, z]: Vector): CtScan {
  const grey = new Uint8Array(empty.grey.length);
  for (let k = -1; k <= 1; k++) for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) grey[x + i + nx * (y + j + ny * (z + k))] = 255;
  return { ...empty, grey };
}

describe('hand turned to match the model', () => {
  it('puts the same bone at the same place, alone or as a pair', () => {
    for (const { side, at, ...atlas } of ENDS) {
      const scan = withBall(at);
      for (const body of ['male', 'female'] as const) {
        for (const shown of [side, 'both'] as const) {
          const turned = turnHands(scan, shown, body);
          const [w, h] = turned.size;
          const found = turned.grey.indexOf(Math.max(...new Set(turned.grey)));
          const place = [
            fromCtSlice(turned, 'sagittal', found % w),
            fromCtSlice(turned, 'coronal', Math.floor(found / w) % h),
            fromCtSlice(turned, 'axial', Math.floor(found / w / h)),
          ];
          const off = Math.hypot(...place.map((p, i) => p - atlas[body][i]));
          expect(off, `${side} ${at} ${body} ${shown}`).toBeLessThan(0.009);
        }
      }
    }
  });

  it('converts there and back', () => {
    for (const shown of ['left', 'right', 'both'] as const) {
      const turned = turnHands(empty, shown, 'female');
      for (const [axis, at] of [['axial', 0.8], ['coronal', 0.03], ['sagittal', shown === 'right' ? -0.25 : 0.25]] as const) {
        expect(fromCtSlice(turned, axis, toCtSlice(turned, axis, at))).toBeCloseTo(at, 4);
      }
    }
  });

  it('shows an empty slice beyond the hand, not the end of the scan', () => {
    const turned = turnHands({ ...empty, grey: new Uint8Array(empty.grey.length).fill(200) }, 'left', 'male');
    for (const [axis, at] of [['coronal', -0.5], ['coronal', 0.5], ['sagittal', 0], ['axial', 0.5]] as const) {
      const index = Math.round(toCtSlice(turned, axis, at));
      expect(index).toBeGreaterThanOrEqual(0);
      expect(cutCt(turned, axis, index).grey.some((v) => v > 0), `${axis} ${at}`).toBe(false);
    }
    expect(cutCt(turned, 'coronal', Math.round(toCtSlice(turned, 'coronal', 0.03))).grey.some((v) => v > 0)).toBe(true);
  });

  it('is what the hand regions show, worked out once', () => {
    const view = getCtView(empty, 'left-hand');
    expect(view.isTurned).toBe(true);
    expect(view.labels.every((l) => l === null)).toBe(true);
    expect(getCtView(empty, 'left-hand')).toBe(view);
    expect(getCtView(empty, 'upper-limb').isTurned).toBeUndefined();
  });
});
