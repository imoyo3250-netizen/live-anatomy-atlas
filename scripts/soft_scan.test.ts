import fs from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cutCt, joinScans, prefetchCtScan, type CtScan } from '../src/lib/ctScan';

/** A scan whose brightness rises evenly along all three sides, so a softened copy blends back to the same. */
const size: [number, number, number] = [31, 24, 17];
const factor: [number, number, number] = [3, 2, 1];
const value = (x: number, y: number, z: number) => 20 + 3 * x + 2 * y + 4 * z;
const flat = { crop: size.map((n) => [0, n - 1]), map: size.map((n) => [[0, 0], [n - 1, n / 1000]]), labels: [], level: [] };
const sharp = { ...flat, size, grey: new Uint8Array(31 * 24 * 17), label: new Uint8Array(31 * 24 * 17) } as unknown as CtScan;
const small = size.map((n, a) => Math.ceil(n / factor[a]));
const softGrey = new Uint8Array(small[0] * small[1] * small[2]);
for (let z = 0; z < size[2]; z++) for (let y = 0; y < size[1]; y++) for (let x = 0; x < size[0]; x++) sharp.grey[(z * size[1] + y) * size[0] + x] = value(x, y, z);
for (let z = 0; z < small[2]; z++)
  for (let y = 0; y < small[1]; y++)
    for (let x = 0; x < small[0]; x++) {
      // The middle of the voxels it stands for
      const at = [x, y, z].map((n, a) => (n + 0.5) * factor[a] - 0.5);
      softGrey[(z * small[1] + y) * small[0] + x] = Math.round(value(at[0], at[1], at[2]));
    }
const soft = { ...flat, size, grey: new Uint8Array(0), label: new Uint8Array(0), soft: { grey: softGrey, size: small, factor } } as unknown as CtScan;

const compare = (a: CtScan, b: CtScan, axis: 'axial' | 'coronal' | 'sagittal', index: number) => {
  const [one, other] = [cutCt(a, axis, index), cutCt(b, axis, index)];
  expect([other.width, other.height]).toEqual([one.width, one.height]);
  // Away from the edges, where there is nothing further out to blend with
  for (let row = 3; row < one.height - 3; row++)
    for (let column = 3; column < one.width - 3; column++) {
      const i = row * one.width + column;
      expect(Math.abs(one.grey[i] - other.grey[i]), `${axis} ${row} ${column}`).toBeLessThanOrEqual(2);
    }
};

describe('small copy shown while a scan loads', () => {
  it('lies exactly where the scan will, in every direction', () => {
    compare(sharp, soft, 'axial', 8);
    compare(sharp, soft, 'coronal', 11);
    compare(sharp, soft, 'sagittal', 14);
  });

  it('keeps the frame, also where that reaches past the scan', () => {
    const crop: CtScan['crop'] = [[-4, 25], [2, 20], [-3, 19]];
    for (const axis of ['axial', 'coronal', 'sagittal'] as const) {
      const [one, other] = [cutCt({ ...sharp, crop }, axis, 9), cutCt({ ...soft, crop }, axis, 9)];
      expect([other.width, other.height]).toEqual([one.width, one.height]);
      // Black in the same places
      one.grey.forEach((g, i) => expect(other.grey[i] === 0).toBe(g === 0));
    }
  });

  it('has no outlines to tap', () => {
    expect(cutCt(soft, 'axial', 8).label.every((l) => l === 0)).toBe(true);
  });

  it('joins a right and a left side like the scans', () => {
    compare(joinScans(sharp, sharp), joinScans(soft, soft), 'axial', 8);
  });

  it('is there for every scan whose file says so, at the size it says', () => {
    let count = 0;
    for (const folder of fs.readdirSync('public/mri')) {
      const metas = fs.readdirSync(`public/mri/${folder}`).filter((f) => f.startsWith('meta-')).map((f) => JSON.parse(fs.readFileSync(`public/mri/${folder}/${f}`, 'utf8')));
      const file = `public/mri/${folder}/preview.webp`;
      for (const meta of metas) {
        expect(Boolean(meta.preview), folder).toBe(fs.existsSync(file));
        if (!meta.preview) continue;
        const [x, y, z] = meta.size.map((n: number, a: number) => Math.ceil(n / meta.preview.factor[a]));
        expect(meta.preview.cols * meta.preview.rows).toBeGreaterThanOrEqual(z);
        const bytes = fs.readFileSync(file);
        // A plain WebP picture holds its width and height here
        expect(bytes.toString('latin1', 12, 16)).toBe('VP8 ');
        expect([bytes.readUInt16LE(26) & 0x3fff, bytes.readUInt16LE(28) & 0x3fff], folder).toEqual([meta.preview.cols * x, meta.preview.rows * y]);
        expect(bytes.length, folder).toBeLessThan(500_000);
        count++;
      }
    }
    expect(count).toBeGreaterThan(20);
  });
});

describe('early download', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('fetches each file once, the small copy before the big ones', async () => {
    const asked: string[] = [];
    vi.stubGlobal('fetch', async (url: string) => {
      asked.push(url.split('/').pop()!);
      return new Response(url.includes('.json') ? fs.readFileSync(`public/${url.slice(url.indexOf('mri/'))}`) : 'x');
    });
    await prefetchCtScan('pelvic-atlas-male');
    await prefetchCtScan('pelvic-atlas-male');
    expect(asked).toEqual(['meta-male.json', 'preview.webp', 'labels.bin', ...Array.from({ length: 9 }, (_, i) => `mri-${i}.webp`)]);
  });
});
