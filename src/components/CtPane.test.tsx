// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import type { CtScan } from '../lib/ctScan';
import { CtPane } from './CtPane';

const context = new Proxy({}, { get: (_, key) => (key === 'measureText' ? () => ({ width: 10 }) : key === 'createImageData' ? (w: number, h: number) => ({ data: new Uint8ClampedArray(w * h * 4) }) : () => undefined), set: () => true });

beforeEach(() => {
  vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} });
  vi.stubGlobal('Path2D', class { moveTo() {} lineTo() {} closePath() {} });
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(context as never);
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

const none = () => undefined;
const scan = {
  size: [8, 8, 2], crop: [[0, 7], [0, 7], [0, 1]], mm: 1, hu: [-1000, 1000], code: [0, 255], level: ['T9', 'T9'],
  grey: new Uint8Array(128).fill(200), label: new Uint8Array(128).fill(1),
  labels: [{ name: 'Heart', note: '', byLevel: false, best: [4, 4, 1], area: [16, 16, 64], lo: [0, 0, 0], hi: [7, 7, 1], parts: [] }],
} as unknown as CtScan;

it('opens with a scan that is already loaded, as on coming back to the CT', () => {
  render(
    <CtPane scan={scan} failed={false} onRetry={none} names={['Heart']} ctWindow="soft" onChangeWindow={none} axis="axial" index={1}
      selectedMeshes={new Set()} selectedName={null} hoveredMesh={null} onPick={none} onHover={none} onGoTo={none} onScroll={none} onGoToCovered={none} />
  );
  expect(screen.getByRole('region', { name: 'CT scan' })).toBeTruthy();
});
