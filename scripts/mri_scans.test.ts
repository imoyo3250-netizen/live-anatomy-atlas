// @vitest-environment node
import fs from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { describe, expect, it, vi } from 'vitest';
import maleManifest from '../src/data/generated/body-manifest.json';
import femaleManifest from '../src/data/generated/female-manifest.json';
import { CT_FRAMES } from '../src/lib/ctRegions';
import { getCtNames } from '../src/lib/ctNames';
import { CT_AXIS, cutCt, cutToHeights, findCtLabels, fromCtSlice, getCtSource, getCtView, joinScans, toCtSlice, windowTable, type CtScan } from '../src/lib/ctScan';
import { MRI_BY_BODY, MRI_SCANS, getJoinedSources, isMriSource, findJoint, type MriChoice, type MriScan } from '../src/lib/mriScans';
import { buildShareableUrl, parseViewFromUrl } from '../src/lib/urlState';
import { listAssetFiles } from './make_asset_manifest.mjs';
import type { SliceAxis, SliceState, ViewScope } from '../src/types/anatomy';

const AXES: SliceAxis[] = ['sagittal', 'coronal', 'axial'];

type Body = 'male' | 'female';
const BODIES: Body[] = ['male', 'female'];
const ENTRIES = BODIES.flatMap((body) => Object.entries(MRI_BY_BODY[body]).flatMap(([region, mri]) => [
    { region, mri, body, choice: true as MriChoice },
    ...(mri.closeUps ?? []).map((closeUp, i) => ({ region, mri: closeUp, body, choice: (i + 1) as MriChoice })),
  ])).filter((e) => !e.mri.joins);
const MESHES = {
  male: new Set(maleManifest.structures.map((s) => s.originalName)),
  female: new Set(femaleManifest.structures.map((s) => s.originalName)),
};
/** Each scan once for each region it is shown in, with the bodies it is shown beside. */
const SCANS = [...new Set(ENTRIES.map((e) => `${e.mri.source} ${e.region}`))].map((key) => {
  const [source, region] = key.split(' ');
  const same = ENTRIES.filter((e) => e.mri.source === source && e.region === region);
  return { ...same[0], source, bodies: same.map((e) => e.body) };
});
/**
 * The close-up of the neck has muscles, vessels and nerve roots, unlike the spine around it, and the atlas
 * has one part for the four roots of the arm. Its vertebrae and discs have a stricter test of their own.
 *
 * Least share of outlines cut at the middle of their atlas part. Pelvic organs, and the vessels and
 * tendons in the middle of the knee, vary more from person to person. The man's feet stand closer together
 * than the model's when both of his legs are shown at once.
 */
const LEVEL_SHARE: Record<string, number> = { brain: 0.93, 'head-neck': 0.84, 'pelvis-perineum': 0.78, 'both-hips': 0.78, 'back-spine': 0.93, thorax: 0.84, 'abdomen-pelvis': 0.84, 'left-knee': 0.75, 'right-knee': 0.75, 'lower-limbs': 0.84, 'left-lower-limb': 0.84, 'right-lower-limb': 0.84, 'harvard-t1-neck': 0.84, 'totalseg-arms': 0.78, 'totalseg-shoulder-left': 0.84, 'totalseg-shoulder-right': 0.84, 'totalseg-elbow-left': 0.84, 'totalseg-elbow-right': 0.84, 'totalseg-wrist-left': 0.84, 'totalseg-wrist-right': 0.84, 'volunteer-legs-male': 0.8, 'pelvis-7t-hip-left': 0.84, 'pelvis-7t-hip-right': 0.84, 'volunteer-feet-male': 0.84, 'volunteer-feet-female': 0.84, 'totalseg-ankle-left': 0.84, 'totalseg-ankle-right': 0.84, 'totalseg-toes-left': 0.84, 'totalseg-toes-right': 0.84, 'totalseg-hand-left': 0.75, 'totalseg-hand-right': 0.75 };
/** Arms hang straighter on the scan than on the model, which holds its forearms forward: from front to back only what lies above the elbow is matched. */
const FRONT_TO_BACK_ABOVE: Record<string, number> = { 'totalseg-arms': 1.09 };

describe.each(SCANS)('MRI $source, $region', ({ region, mri, bodies, choice }) => {
  const scope = region as ViewScope;
  const folder = `public/mri/${mri.source}`;
  const load = (body: Body) =>
    ({ body, ...JSON.parse(fs.readFileSync(`${folder}/meta-${body}.json`, 'utf8')), hu: [0, 255], code: [0, 255], level: [], views: {}, isMri: true }) as unknown as CtScan & { body: Body };
  const scans = bodies.map(load);
  /** Directions the scan is offered in. */
  const axes = mri.only ? [mri.only] : AXES;
  const first = scans[0];
  const label = new Uint8Array(gunzipSync(fs.readFileSync(`${folder}/labels.bin`)));

  it('is shown only when asked for', () => {
    // This suite runs as the male body
    const isHis = bodies.includes('male');
    expect(getCtSource(scope, choice) === mri.source).toBe(isHis);
    expect(getCtSource(scope)).not.toBe(mri.source);
    expect(isMriSource(mri.source)).toBe(isHis);
    if (isHis) expect(getCtNames(scope, choice)).toEqual(mri.names);
    expect(getCtNames(scope)).not.toBe(mri.names);
  });

  it('has all its files, and a credit', () => {
    const [nx, ny, nz] = first.size;
    expect(label).toHaveLength(nx * ny * nz);
    for (const scan of scans) expect(scan.size).toEqual(first.size);
    expect(first.sheets * first.cols * first.rows).toBeGreaterThanOrEqual(nz);
    for (let i = 0; i < first.sheets; i++) expect(fs.existsSync(`${folder}/mri-${i}.webp`)).toBe(true);
    expect(fs.existsSync(`${folder}/README.md`)).toBe(true);
    expect(fs.readFileSync('LICENSES/CREDITS.md', 'utf8')).toContain(folder);
  });

  it('describes the outlines that are there', () => {
    const [nx, ny] = first.size;
    const low = new Map<number, number>();
    for (let i = 0; i < label.length; i++) if (label[i] !== 0 && !low.has(label[i])) low.set(label[i], Math.floor(i / (nx * ny)));
    for (const scan of scans) {
      expect(scan.labels).toHaveLength(low.size);
      scan.labels.forEach((l, i) => expect(l!.lo[2], l!.name).toBe(low.get(i + 1)));
      expect(new Set(scan.labels.map((l) => l!.name)).size).toBe(scan.labels.length);
    }
  });

  it('links to parts of the atlas, on the same side', () => {
    for (const { name, parts } of first.labels.map((l) => l!)) {
      for (const { mesh } of parts) {
        for (const body of bodies) expect(MESHES[body].has(mesh), `${body} ${mesh}`).toBe(true);
        // A few meshes, such as the subclavian arteries, carry the side in their name instead
        if (name.startsWith('Left ')) expect(mesh).toMatch(/\.l$|^Left /);
        if (name.startsWith('Right ')) expect(mesh).toMatch(/\.r$|^Right /);
      }
    }
  });

  it('names only outlines it has', () => {
    // A list shared by two scans may name what only one of them has
    const same = ENTRIES.filter((e) => e.mri.names === mri.names).map((e) => `public/mri/${e.mri.source}/meta-${e.body}.json`);
    const names = same.flatMap((file) => JSON.parse(fs.readFileSync(file, 'utf8')).labels.map((l: { name: string }) => l.name));
    for (const name of mri.names) expect(names).toContain(name);
  });

  it('shows the same heights as the model beside it', () => {
    for (const scan of scans) {
      const up = (mri.up ?? CT_FRAMES[scope]!.up)[scan.body];
      const shown = mri.perRegion ? cutToHeights(scan, up) : scan;
      shown.crop[2].forEach((slice, end) => expect(Math.abs(fromCtSlice(scan, 'axial', slice) - up[end])).toBeLessThan(0.001));
      if (mri.perSide && scope !== 'lower-limbs') expect(shown.crop).toEqual(scan.crop);
      else if (!mri.perRegion) expect(getCtView(scan, scope)).toBe(scan);
      // This suite runs as the male body
      else if (scan.body === 'male') expect(getCtView(scan, scope)).toEqual(shown);
      const width = AXES.map((axis, i) => Math.abs(fromCtSlice(scan, axis, scan.crop[i][1]) - fromCtSlice(scan, axis, scan.crop[i][0])));
      width.forEach((w, i) => i !== AXES.indexOf(mri.only!) && expect(w / (scan.crop[i][1] - scan.crop[i][0])).toBeCloseTo(scan.mm / 1000, 3));
    }
  });

  it('cuts through nearly every outline at the level of its atlas part', () => {
    const [nx, ny, nz] = first.size;
    // One byte for each outline on each slice, as a set for each would take minutes to fill
    const [byX, byY, byZ] = first.size.map((n) => new Uint8Array(n * 256));
    for (let z = 0, i = 0; z < nz; z++) {
      for (let y = 0; y < ny; y++) {
        for (let x = 0; x < nx; x++, i++) {
          const l = label[i];
          if (l !== 0) byX[x * 256 + l] = byY[y * 256 + l] = byZ[z * 256 + l] = 1;
        }
      }
    }
    const isOn = [byX, byY, byZ].map((on, a) => Array.from({ length: first.size[a] }, (_, slice) => ({ has: (l: number) => on[slice * 256 + l] === 1 })));
    for (const scan of scans) {
      axes.forEach((axis) => {
        const a = AXES.indexOf(axis);
        const side = [0, 2, 1][a];
        const linked = scan.labels.flatMap((l, i) => {
          const { parts } = l!;
          const middle = parts.reduce((sum, p) => sum + p.lo[side] + p.hi[side], 0) / parts.length / 2;
          // The thigh bone and the sciatic nerve have their middle below a scan of the pelvis. Muscles that run
          // far past the knee turn on the way, so their middle says little about where they cross it
          const [low, high] = mri.up?.[scan.body] ?? [-Infinity, Infinity];
          const isPassing = parts.some((p) => Math.min(p.hi[1], high) - Math.max(p.lo[1], low) < (p.hi[1] - p.lo[1]) / 2);
          const isMatched = axis !== 'coronal' || parts.reduce((sum, p) => sum + p.lo[1] + p.hi[1], 0) / parts.length / 2 > (FRONT_TO_BACK_ABOVE[mri.source] ?? -Infinity);
          const isOnScan = parts.length > 0 && !isPassing && isMatched && isOn[a][Math.round(toCtSlice(scan, axis, middle))];
          return isOnScan ? [{ parts, id: i + 1 }] : [];
        });
        const hits = linked.filter(({ parts, id }) => {
          const middle = parts.reduce((sum, p) => sum + p.lo[side] + p.hi[side], 0) / parts.length / 2;
          // Nerves and vessels at the knee are about 5 mm wide, and no two people have them in quite the same place
          const spare = mri.up ? Math.round(5 / scan.mm) : 0;
          const at = Math.round(toCtSlice(scan, axis, middle));
          return isOn[a].slice(Math.max(at - spare, 0), at + spare + 1).some((ids) => ids.has(id));
        });
        expect(hits.length / linked.length, axis).toBeGreaterThan(LEVEL_SHARE[mri.source] ?? LEVEL_SHARE[region]);
      });
    }
  });

  it('stays black past its edges', () => {
    const scan = { ...first, label, grey: new Uint8Array(label.length).fill(200) };
    for (const axis of axes) {
      const slice = cutCt(scan, axis, Math.min(100, first.size[CT_AXIS[axis]] >> 1));
      const [u, v] = axis === 'axial' ? [0, 1] : axis === 'coronal' ? [0, 2] : [1, 2];
      expect(slice.width).toBe(first.crop[u][1] - first.crop[u][0] + 1);
      const inside = [u, v].map((k) => Math.min(first.crop[k][1], first.size[k] - 1) - Math.max(first.crop[k][0], 0) + 1);
      expect(slice.grey.filter((g) => g > 0)).toHaveLength(inside[0] * inside[1]);
      // The knee and the trunk are shown from edge to edge
      if (!mri.up && !mri.perRegion) expect(slice.grey.length).toBeGreaterThan(inside[0] * inside[1]);
    }
  });

  it('is shown as stored, whatever contrast the CT has', () => {
    for (const window of ['soft', 'bone'] as const) expect([...windowTable(first, window)]).toEqual(Array.from({ length: 256 }, (_, i) => i));
  });

  it('comes back from a shared link', () => {
    const slice: SliceState = { axis: mri.only ?? 'coronal', position: 0.01, flipped: false, flat: true, thick: false, ct: true, mri: true };
    vi.stubGlobal('window', { location: { origin: 'https://example.com', pathname: '/' } });
    const link = (at: ViewScope) =>
      parseViewFromUrl(new URL(buildShareableUrl({ selection: [], scope: at, visibleLayers: {} as never, showAttachments: false, isolated: false, slice, camera: null }), 'https://example.com').search).slice;
    expect(link(scope)).toEqual(slice);
    expect(link('whole-body')?.mri).toBeUndefined();
    expect(link('whole-body')?.ct).toBe(true);
  });
});

describe.each(BODIES)('MRI of both knees, %s', (body) => {
  const mri = MRI_BY_BODY[body]['both-knees']!;
  const sides = mri.joins!.map((source) => {
    const label = new Uint8Array(gunzipSync(fs.readFileSync(`public/mri/${source}/labels.bin`)));
    const meta = JSON.parse(fs.readFileSync(`public/mri/${source}/meta-${body}.json`, 'utf8'));
    return { ...meta, hu: [0, 255], code: [0, 255], level: [], views: {}, isMri: true, label, grey: label } as CtScan;
  });
  const scan = joinScans(sides[0], sides[1]);

  it('is the right and the left knee', () => {
    expect(mri.joins).toEqual([MRI_BY_BODY[body]['right-knee']!.source, MRI_BY_BODY[body]['left-knee']!.source]);
    expect(getCtSource('both-knees', true)).toBe(mri.source);
    expect(getCtSource('both-knees')).toBe('visible-human-female-knee');
    expect(isMriSource(mri.source)).toBe(true);
    expect(getJoinedSources(mri.source)).toEqual(mri.joins);
    expect(getCtView(scan, 'both-knees')).toBe(scan);
    expect(scan.labels.length).toBeLessThan(256);
    expect([...mri.names].sort()).toEqual(scan.labels.map((l) => l!.name).sort());
  });

  it('keeps every point of each knee where its own scan has it', () => {
    for (const axis of AXES) {
      for (const [i, side] of sides.entries()) {
        const at = scan.joined![i].at[CT_AXIS[axis]];
        // Half a voxel at most
        for (const slice of [0, 200]) expect(Math.abs(fromCtSlice(scan, axis, slice + at) - fromCtSlice(side, axis, slice)), axis).toBeLessThan(0.00025);
      }
    }
    scan.crop[2].forEach((slice, end) => expect(Math.abs(fromCtSlice(scan, 'axial', slice) - mri.up![body][end])).toBeLessThan(0.001));
  });

  it('shows each knee on its own side, under its own names', () => {
    const slice = cutCt(scan, 'axial', scan.size[2] >> 1);
    const spread = (name: string) => {
      const id = scan.labels.findIndex((l) => l!.name === name) + 1;
      const columns = [...slice.label].flatMap((l, i) => (l === id ? [i % slice.width] : []));
      return { count: columns.length, middle: columns.reduce((sum, x) => sum + x, 0) / columns.length };
    };
    const [right, left] = ['Right tibia', 'Left tibia'].map(spread);
    expect(right.count).toBeGreaterThan(1000);
    expect(left.count).toBeGreaterThan(1000);
    // The patient's right is on the left of the picture
    expect(right.middle).toBeLessThan(slice.width / 2);
    expect(left.middle).toBeGreaterThan(slice.width / 2);
    for (const axis of AXES) {
      const alone = cutCt(sides[1], axis, 180);
      const both = cutCt(scan, axis, 180 + scan.joined![1].at[CT_AXIS[axis]]);
      const count = (labels: Uint8Array, from: number) => labels.filter((l) => l > from).length;
      // Its lowest or highest few millimetres are cut off, and the other knee may cover a little of its edge
      expect(count(both.label, sides[0].labels.length) / count(alone.label, 0), axis).toBeGreaterThan(0.9);
    }
  });

  it('finds both sides of a selected pair', () => {
    expect(findCtLabels(scan, new Set(['Patella.r', 'Patella.l'].map((n) => scan.labels.find((l) => l!.parts.some((p) => p.mesh.endsWith(n)))!.parts[0].mesh))).map((l) => scan.labels[l - 1]!.name)).toEqual(['Right patella', 'Left patella']);
  });
});

it('finds the brainstem parts one by one', () => {
  const scan = { labels: JSON.parse(fs.readFileSync('public/mri/human-phantom-brain-250um/meta-male.json', 'utf8')).labels } as CtScan;
  const found = (mesh: string) => findCtLabels(scan, new Set([`${mesh}.l`, `${mesh}.r`])).map((l) => scan.labels[l - 1]!.name);
  for (const part of ['Midbrain', 'Pons', 'Medulla oblongata']) expect(found(part)).toEqual([part]);
});

it('keeps the gluteal arteries on their own side of piriformis', () => {
  // The source file has these two names swapped on the woman's left
  for (const body of BODIES) {
    const { labels } = JSON.parse(fs.readFileSync(`public/mri/pelvic-atlas-${body}/meta-${body}.json`, 'utf8')) as CtScan;
    const middle = (name: string) => labels.find((l) => l!.name === name)!.best[2];
    for (const side of ['Left', 'Right']) {
      expect(middle(`${side} superior gluteal artery`), body).toBeGreaterThan(middle(`${side} inferior gluteal artery`));
    }
  }
});

it.each([['male', 'Axis (C2)'], ['female', 'Vertebra C6']])('numbers the %s spine from %s down without a gap', (body, first) => {
  const { labels } = JSON.parse(fs.readFileSync(`public/mri/fudan-spine-${body}/meta-${body}.json`, 'utf8')) as CtScan;
  const levels = [...Array.from({ length: 5 }, (_, i) => `C${i + 3}`), ...Array.from({ length: 12 }, (_, i) => `T${i + 1}`), ...Array.from({ length: 5 }, (_, i) => `L${i + 1}`)];
  const spine = ['Axis (C2)', ...levels.map((l) => `Vertebra ${l}`), 'Sacrum', 'Coccyx'];
  const discs = ['C2', ...levels].map((l, i) => `Disc ${l}/${levels[i] ?? 'S1'}`);
  const inOrder = [...spine.slice(0, 23).flatMap((v, i) => [v, discs[i]]), 'Sacrum', 'Coccyx'];
  // The top of the woman's neck is not on her scan
  const middle = inOrder.slice(inOrder.indexOf(first)).map((name) => {
    const label = labels.find((l) => l!.name === name)!;
    expect(label, name).toBeDefined();
    return label.lo[2] + label.hi[2];
  });
  for (const l of labels) if (l!.name.startsWith('Disc ')) expect(l!.hi[0] - l!.lo[0], l!.name).toBeGreaterThanOrEqual(4);
  middle.slice(1).forEach((m, i) => expect(m, `${i + 1} below ${first}`).toBeLessThan(middle[i]));
});

it.each(BODIES)('counts the ribs and vertebrae of the trunk without a gap, %s', (body) => {
  const source = MRI_BY_BODY[body].thorax!.source;
  const { labels } = JSON.parse(fs.readFileSync(`public/mri/${source}/meta-${body}.json`, 'utf8')) as CtScan;
  const find = (name: string) => {
    const label = labels.find((l) => l!.name === name)!;
    expect(label, name).toBeDefined();
    return label;
  };
  const levels = [...Array.from({ length: 12 }, (_, i) => `T${i + 1}`), ...Array.from({ length: 5 }, (_, i) => `L${i + 1}`)];
  const inOrder = levels.flatMap((l, i) => [`Vertebra ${l}`, `Disc ${l}/${levels[i + 1] ?? 'S1'}`]).map((name) => find(name).best[2]);
  inOrder.slice(1).forEach((z, i) => expect(z, `${i + 1} below T1`).toBeLessThan(inOrder[i]));
  const ribs = ['first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth', 'eleventh', 'twelfth'];
  for (const side of ['Left', 'Right']) {
    // The neck of a rib is level with its own vertebra
    ribs.slice(1).forEach((rib, i) => expect(Math.abs(find(`${side} ${rib} rib`).hi[2] - find(`Vertebra T${i + 2}`).best[2]), `${side} ${rib}`).toBeLessThan(22));
  }
});

describe('MRI of one foot, from the scan of both', () => {
  const { source, up } = MRI_BY_BODY.male['both-feet']!;
  const meta = JSON.parse(fs.readFileSync(`public/mri/${source}/meta-male.json`, 'utf8'));
  const label = new Uint8Array(gunzipSync(fs.readFileSync(`public/mri/${source}/labels.bin`)));
  const scan = { ...meta, hu: [0, 255], code: [0, 255], level: [], views: {}, isMri: true, label, grey: label } as CtScan;
  const named = (name: string) => scan.labels.find((l) => l!.name === name)!;

  it('shows that side alone, up to the middle of the body', () => {
    const [right, left] = (['right-foot', 'left-foot'] as const).map((scope) => getCtView(scan, scope));
    expect(getCtView(scan, 'both-feet')).toBe(scan);
    expect(right.crop[0][0]).toBe(scan.crop[0][0]);
    expect(left.crop[0][1]).toBe(scan.crop[0][1]);
    expect(right.crop[0][1]).toBe(left.crop[0][0]);
    expect(Math.abs(fromCtSlice(scan, 'sagittal', left.crop[0][0]))).toBeLessThan(0.001);
    for (const view of [right, left]) expect(view.crop.slice(1)).toEqual(scan.crop.slice(1));
    expect(up!.male[0]).toBeCloseTo(meta.map[2][0][1], 3);
    // The far heel bone is out of the picture
    const seen = new Set(cutCt(right, 'axial', 60).label);
    expect(seen.has(scan.labels.indexOf(named('Right calcaneus')) + 1)).toBe(true);
    expect(seen.has(scan.labels.indexOf(named('Left calcaneus')) + 1)).toBe(false);
  });

  it('outlines a selected pair on the side in view', () => {
    const pair = new Set(['Calcaneus.l', 'Calcaneus.r']);
    const names = (scope: ViewScope) => findCtLabels(getCtView(scan, scope), pair).map((l) => scan.labels[l - 1]!.name);
    expect(names('left-foot')).toEqual(['Left calcaneus']);
    expect(names('both-feet').sort()).toEqual(['Left calcaneus', 'Right calcaneus']);
  });
});

it('finds the popliteal artery of the man, who has it in one outline with the vein', () => {
  const read = (body: Body) => ({ labels: JSON.parse(fs.readFileSync(`public/mri/volunteer-legs-${body}/meta-${body}.json`, 'utf8')).labels }) as CtScan;
  const found = (body: Body) => findCtLabels(read(body), new Set(['Popliteal artery.r'])).map((l) => read(body).labels[l - 1]!.name);
  expect(found('male')).toEqual(['Right popliteal artery and vein']);
  expect(found('female')).toEqual(['Right popliteal artery']);
});

describe('close-up of the hip', () => {
  const load = (side: string) => ({
    ...JSON.parse(fs.readFileSync(`public/mri/pelvis-7t-hip-${side}/meta-male.json`, 'utf8')),
    label: new Uint8Array(gunzipSync(fs.readFileSync(`public/mri/pelvis-7t-hip-${side}/labels.bin`))),
    hu: [0, 255], code: [0, 255], level: [], views: {}, isMri: true,
  }) as CtScan;
  const [right, left] = [load('right'), load('left')];

  it('has the left hip mirrored for the right, and says so', () => {
    const [nx, ny, nz] = left.size;
    expect(right.size).toEqual(left.size);
    for (const at of [0, 40 * nx * ny + 90 * nx, (nz - 1) * nx * ny]) {
      expect([...right.label.subarray(at, at + nx)]).toEqual([...left.label.subarray(at, at + nx)].reverse());
    }
    expect(MRI_SCANS['right-lower-limb']!.closeUps![0].title).toBe('Left hip of another person, mirrored');
    expect(fs.readFileSync('public/mri/pelvis-7t-hip-right/README.md', 'utf8')).toContain('mirrored');
  });

  it('shows the left hip, not mirrored, in the view of both limbs', () => {
    expect(MRI_SCANS['lower-limbs']!.closeUps![0]).toEqual(MRI_SCANS['left-lower-limb']!.closeUps![0]);
    expect(MRI_SCANS['lower-limbs']!.closeUps![0].title).toBe('Left hip of another person');
    expect(getCtView(left, 'left-lower-limb')).toBe(left);
  });

  it('brings a slice that misses the joint to its middle', () => {
    expect(findJoint('lower-limbs', 1, 'axial', 0.7)).toBe(0.861);
    expect(findJoint('lower-limbs', 1, 'axial', 0.85)).toBeNull();
    expect(findJoint('lower-limbs', 1, 'sagittal', -0.01)).toBe(0.084);
    expect(findJoint('left-lower-limb', 1, 'sagittal', 0.2)).toBe(0.084);
    expect(findJoint('right-lower-limb', 1, 'sagittal', 0.2)).toBe(-0.084);
    expect(findJoint('thorax', 1, 'axial', 1.2)).toBeNull();
    for (const [side, scan] of [['left', left], ['right', right]] as const) {
      for (const axis of AXES) {
        const slice = toCtSlice(scan, axis, findJoint(`${side}-lower-limb`, 1, axis, 9)!);
        const seen = new Set(cutCt({ ...scan, grey: scan.label }, axis, Math.round(slice)).label);
        // Thigh bone, hip bone and cartilage
        for (const label of [1, 2, 3]) expect(seen.has(label), `${side} ${axis} ${label}`).toBe(true);
      }
    }
  });

  it('is kept in a shared link where there is one', () => {
    vi.stubGlobal('window', { location: { origin: 'https://example.com', pathname: '/' } });
    const slice: SliceState = { axis: 'axial', position: 0.86, flipped: false, flat: true, thick: false, ct: true, mri: true, closeUp: 1 };
    const link = (scope: ViewScope, extra = {}) =>
      parseViewFromUrl(new URL(buildShareableUrl({ selection: [], scope, visibleLayers: {} as never, showAttachments: false, isolated: false, slice: { ...slice, ...extra }, camera: null }), 'https://example.com').search).slice;
    expect(link('lower-limbs')).toEqual(slice);
    expect(link('thorax')?.closeUp).toBeUndefined();
    expect(link('lower-limbs', { mri: false, bothScans: true })).toMatchObject({ bothScans: true, closeUp: 1 });
  });
});

it('opens a link to any close-up of the arm', () => {
  for (const [view, closeUp] of [['mri', undefined], ['mri-close', 1], ['mri-close2', 2], ['both-close2', 2]] as const) {
    const slice = parseViewFromUrl(`?scope=upper-limb&cut=axial,1.0930,0,${view}`).slice!;
    expect(slice).toMatchObject({ flat: true, ct: true });
    expect(slice.closeUp).toBe(closeUp);
    const url = buildShareableUrl({ selection: [], scope: 'upper-limb', visibleLayers: {} as never, showAttachments: false, isolated: false, slice, camera: null });
    expect(new URL(url, 'https://example.com').searchParams.get('cut')).toBe(`axial,1.0930,0,${view}`);
  }
  expect(parseViewFromUrl('?scope=upper-limb&cut=axial,1.0930,0,nonsense').slice!.flat).toBe(false);
});

describe('head and neck, and the close-up of the neck', () => {
  const meta = (source: string, body: Body) => JSON.parse(fs.readFileSync(`public/mri/${source}/meta-${body}.json`, 'utf8')) as CtScan;

  it('has every vertebra and disc from C1 to T1, level with those of each body', () => {
    const levels = ['C3', 'C4', 'C5', 'C6', 'C7', 'T1'];
    const order = ['Atlas (C1)', 'Axis (C2)', 'Disc C2/C3', ...levels.flatMap((l, i) => [`Vertebra ${l}`, ...(levels[i + 1] ? [`Disc ${l}/${levels[i + 1]}`] : [])])];
    for (const body of BODIES) {
      for (const source of ['harvard-t1-head-neck', 'harvard-t1-neck']) {
        const scan = meta(source, body);
        const found = order.map((name) => scan.labels.find((l) => l!.name === name)!);
        found.forEach((l, i) => expect(l, order[i]).toBeDefined());
        const middle = found.map((l) => l.best[2]);
        middle.slice(1).forEach((z, i) => expect(z, `${source} ${order[i + 1]}`).toBeLessThan(middle[i]));
        for (const l of found.filter((f) => f.name.startsWith('Disc '))) {
          const height = fromCtSlice(scan, 'axial', (l.lo[2] + l.hi[2]) / 2);
          expect(Math.abs(height - (l.parts[0].lo[1] + l.parts[0].hi[1]) / 2), `${source} ${body} ${l.name}`).toBeLessThan(0.0075);
        }
      }
    }
  });

  it('has every nerve root of the neck on its own side, each below the one before', () => {
    const { labels, size } = meta('harvard-t1-neck', 'male');
    for (const side of ['Right', 'Left']) {
      const roots = ['C2', 'C3', 'C4', 'C5', 'C6', 'C7', 'C8'].map((l) => labels.find((x) => x!.name === `${side} ${l} nerve root`)!);
      roots.slice(1).forEach((r, i) => expect(r.best[2], r.name).toBeLessThan(roots[i].best[2]));
      for (const r of roots) expect(r.best[0] < size[0] / 2, r.name).toBe(side === 'Right');
    }
  });

  it('opens the neck in every direction, though the whole spine has one', () => {
    for (const body of BODIES) {
      expect(MRI_BY_BODY[body]['back-spine']!.only).toBe('sagittal');
      expect(MRI_BY_BODY[body]['back-spine']!.closeUps![0].only).toBeUndefined();
    }
    for (const scope of ['back-spine', 'lower-limbs'] as const) expect(MRI_SCANS[scope]!.closeUps![0].buttons).toHaveLength(2);
    // A slice at any height of the neck stays, and one further down moves up to the neck
    expect(findJoint('back-spine', 1, 'axial', 1.45)).toBeNull();
    expect(findJoint('back-spine', 1, 'axial', 1.55)).toBeNull();
    expect(findJoint('back-spine', 1, 'axial', 1.2)).toBe(1.484);
    expect(findJoint('back-spine', 1, 'sagittal', 0.01)).toBeNull();
  });
});

it('is not downloaded by the app', () => {
  expect(listAssetFiles('public').some((file: string) => file.startsWith('mri/'))).toBe(false);
});

describe.each(BODIES)('MRI of both hands, %s', (body) => {
  const mri = MRI_BY_BODY[body]['both-hands']!;
  const sides = mri.joins!.map((source) => {
    const label = new Uint8Array(gunzipSync(fs.readFileSync(`public/mri/${source}/labels.bin`)));
    const meta = JSON.parse(fs.readFileSync(`public/mri/${source}/meta-${body}.json`, 'utf8'));
    return { ...meta, hu: [0, 255], code: [0, 255], level: [], views: {}, isMri: true, label, grey: label } as CtScan;
  });
  const scan = joinScans(sides[0], sides[1]);

  it('is the right and the left hand, each under its own names', () => {
    expect(mri.joins).toEqual([MRI_BY_BODY[body]['right-hand']!.source, MRI_BY_BODY[body]['left-hand']!.source]);
    expect([...mri.names].sort()).toEqual(scan.labels.map((l) => l!.name).sort());
  });

  it('keeps the whole of both hands, fingertips included', () => {
    const count = (labels: Uint8Array) => labels.filter(Boolean).length;
    let all = 0;
    for (let i = 0; i < scan.size[2]; i++) all += count(cutCt(scan, 'axial', i).label);
    expect(all).toBe(count(sides[0].label) + count(sides[1].label));
    scan.crop[2].forEach((slice, end) => expect(Math.abs(fromCtSlice(scan, 'axial', slice) - mri.up![body][end])).toBeLessThan(0.0014));
  });
});

describe.each(BODIES.flatMap((body) => (['shoulder', 'elbow', 'hip', 'ankle'] as const).map((joint) => ({ body, joint }))))('MRI of a $joint in its own region, $body', ({ body, joint }) => {
  const scans = MRI_BY_BODY[body] as Record<string, MriScan>;
  const [left, right, pair] = [scans[`left-${joint}`], scans[`right-${joint}`], scans[`both-${joint}s`]];

  it('is the same scan as the close-up of the whole limb', () => {
    const limb = joint === 'ankle' ? 'foot' : joint === 'hip' ? 'lower-limb' : 'upper-limb';
    const whole = scans[joint === 'shoulder' || joint === 'elbow' ? 'upper-limb' : `left-${limb}`];
    expect(whole.closeUps!.map((c) => c.source)).toContain(left.source);
    expect(left.closeUps).toBeUndefined();
  });

  it('says which side is a mirrored copy', () => {
    const mirrored = [left, right].filter((s) => s.title.endsWith(`${joint} mirrored`));
    expect(mirrored).toHaveLength(1);
    if (joint === 'hip') expect(pair.source).toBe(scans['pelvis-perineum'].source);
    else expect(pair.title).toContain('mirrored');
  });

  it.skipIf(joint === 'hip')('puts the two sides where their own scans have them', () => {
    const sides = pair.joins!.map((source) => {
      const meta = JSON.parse(fs.readFileSync(`public/mri/${source}/meta-${body}.json`, 'utf8'));
      return { ...meta, hu: [0, 255], code: [0, 255], level: [], views: {}, isMri: true, label: new Uint8Array(0), grey: new Uint8Array(0) } as CtScan;
    });
    const scan = joinScans(sides[0], sides[1]);
    expect(pair.joins).toEqual([right.source, left.source]);
    expect([...pair.names].sort()).toEqual(scan.labels.map((l) => l!.name).sort());
    scan.crop[2].forEach((slice, end) => expect(Math.abs(fromCtSlice(scan, 'axial', slice) - pair.up![body][end])).toBeLessThan(0.001));
    sides.forEach((side, i) => {
      for (const axis of AXES) {
        const a = CT_AXIS[axis];
        // Half a slice, and up to 2 mm because her two elbows are not quite the same size
        const slack = Math.abs(fromCtSlice(side, axis, 1) - fromCtSlice(side, axis, 0)) / 2 + 0.0022;
        for (const slice of [0, side.size[a] - 1]) {
          const at = slice + scan.joined![i].at[a];
          if (at < 0 || at >= scan.size[a]) continue;
          expect(Math.abs(fromCtSlice(scan, axis, at) - fromCtSlice(side, axis, slice)), `${axis} ${i}`).toBeLessThan(slack);
        }
      }
    });
  });
});
