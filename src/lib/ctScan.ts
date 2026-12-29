import { IS_FEMALE } from '../data/body';
import type { SliceAxis, ViewScope } from '../types/anatomy';
import { getTurnedHands } from './ctHand';
import { getCtJoint } from './ctJoints';
import { CT_FRAMES, getCtHeights } from './ctRegions';
import { getJointBox } from './jointRegions';
import { getLimbView } from './limbViews';
import { MRI_SCANS, getJoinedSources, getMri, isMriSource, type MriChoice } from './mriScans';
import femaleCt from './ctScan-female.json';

/** One outline on the scan, linked to the atlas parts it stands for. */
export interface CtLabel {
  name: string;
  /** What to know about the outline, such as several structures sharing it. */
  note: string;
  /** Parts follow one another along the body (aorta), so a tap picks the one at that level. */
  byLevel: boolean;
  /** A stretch where several parts share one outline, though each has one of its own at other levels. */
  shares?: boolean;
  /** Slice with the largest area, and the extent, along the scan's x, y and z. */
  best: number[];
  /** Voxels on that slice, per axis. */
  area: number[];
  lo: number[];
  hi: number[];
  /** Atlas parts with their extent in metres. */
  parts: Array<{ mesh: string; lo: number[]; hi: number[] }>;
}

interface CtMeta {
  size: [number, number, number];
  mm: number;
  cols: number;
  rows: number;
  sheets: number;
  /** The small copy shown while a big scan loads, all on one sheet: how many voxels each of its own stands for, per axis. */
  preview?: { factor: [number, number, number]; cols: number; rows: number };
  hu: number[];
  code: number[];
  /** Index is the voxel value minus one; null where this person has nothing under that label. */
  labels: Array<CtLabel | null>;
  /** Vertebra whose body each axial slice passes through. */
  level: string[];
  /** Part of the scan shown, first and last voxel per axis. */
  crop: Array<[number, number]>;
  /** Landmark pairs per scan axis: scan slice, atlas position in metres. */
  map: Array<Array<[number, number]>>;
  /** What to show for a region. The arms have landmarks of their own, as this man's hang differently. */
  views: Record<string, Pick<CtMeta, 'crop'> & Partial<Pick<CtMeta, 'map'>>>;
}

export interface CtScan extends CtMeta {
  /** Both volumes run x fastest (patient's right first), then y (front first), then z (feet first). */
  grey: Uint8Array;
  label: Uint8Array;
  /** The limb in view when only one is, so a selected pair is outlined on that side alone. */
  side?: 'left' | 'right';
  /** Cut again to line up with the model's hand, so its axes are the model's and not the body's. */
  isTurned?: true;
  /** An MRI: its stored values are the brightness to show, with no density scale. */
  isMri?: true;
  /** The small copy, while the scan itself is still loading: `grey` and `label` are empty until then. */
  soft?: { grey: Uint8Array; size: number[]; factor: number[] };
  /** Scans shown side by side as one. They keep their own volumes, and this one holds none. */
  joined?: Array<{ scan: CtScan; /** Where its first voxel lies in this scan. */ at: number[]; /** Labels of the scans before it. */ skip: number }>;
}

/** Scan axis each slice direction moves along. */
export const CT_AXIS: Record<SliceAxis, 0 | 1 | 2> = { sagittal: 0, coronal: 1, axial: 2 };
/** The same axis in the atlas. */
const ATLAS_AXIS = [0, 2, 1] as const;

export type CtWindow = 'soft' | 'lung' | 'bone';
/** Lowest and highest density shown, in Hounsfield units. */
export const CT_WINDOWS: Record<CtWindow, { label: string; range: [number, number] }> = {
  soft: { label: 'Soft tissue', range: [-160, 240] },
  lung: { label: 'Lung', range: [-1000, 200] },
  bone: { label: 'Bone', range: [-450, 1050] },
};

/** Her landmarks and part positions, as the scan's own file holds the male ones. */
interface FemaleCt {
  map: CtMeta['map'];
  views: Record<string, CtMeta['map']>;
  /** Lowest and highest corner of each part. */
  parts: Record<string, [[number, number, number], [number, number, number]]>;
}

/** The scan's file matched to the female body. An outline of something she lacks, the prostate, is left out. */
export function matchCtToFemale(meta: CtMeta): CtMeta {
  const her = femaleCt as unknown as FemaleCt;
  return {
    ...meta,
    map: her.map,
    views: Object.fromEntries(
      Object.entries(meta.views).map(([name, view]) => [name, her.views[name] ? { ...view, map: her.views[name] } : view])
    ),
    labels: meta.labels.map((l) => {
      if (!l) return null;
      const parts = l.parts.filter((p) => her.parts[p.mesh]).map((p) => ({ ...p, lo: her.parts[p.mesh][0], hi: her.parts[p.mesh][1] }));
      return l.parts.length > 0 && parts.length === 0 ? null : { ...l, parts };
    }),
  };
}

/** The scan for a region: its MRI when asked for and there is one, otherwise a CT. */
export function getCtSource(scope: ViewScope, wantsMri: MriChoice = false): string {
  const mri = getMri(scope, wantsMri);
  if (mri) return mri.source;
  // The main scan stops at mid-thigh, so the knee and the foot come from another person's
  const limb = getLimbView(scope)?.limb.label;
  return limb === 'Knee' ? 'visible-human-female-knee' : limb === 'Foot' || limb === 'Ankle' ? 'visible-human-female-foot' : 'depict-044';
}

const loading = new Map<string, Promise<CtScan>>();

/** Fetches a scan the first time it is wanted. A failed download can be tried again. */
export function loadCtScan(source: string): Promise<CtScan> {
  let scan = loading.get(source);
  if (!scan) {
    const joins = getJoinedSources(source);
    scan = (joins ? Promise.all(joins.map(loadCtScan)).then(([right, left]) => joinScans(right, left)) : fetchScan(source)).catch((error) => {
      loading.delete(source);
      throw error;
    });
    loading.set(source, scan);
  }
  return scan;
}

const softScans = new Map<string, Promise<CtScan | null>>();

/** The small copy of a big scan, to show while the scan loads. Null for one without: those are small themselves. */
export function loadSoftScan(source: string): Promise<CtScan | null> {
  let scan = softScans.get(source);
  if (!scan) {
    const joins = getJoinedSources(source);
    scan = (
      joins ? Promise.all(joins.map(loadSoftScan)).then(([right, left]) => right && left && joinScans(right, left)) : fetchSoftScan(source)
    ).catch(() => {
      // The scan itself is on its way, and says so if it fails too
      softScans.delete(source);
      return null;
    });
    softScans.set(source, scan);
  }
  return scan;
}

/** Downloads a scan's files without opening them, so that it shows sooner if it is asked for. */
export async function prefetchCtScan(source: string): Promise<void> {
  const joins = getJoinedSources(source);
  if (joins) return void (await Promise.all(joins.map(prefetchCtScan)));
  if (loading.has(source)) return;
  const meta = await fetchOutlines(source);
  // One after the other, to leave room for whatever is on screen
  for (const file of scanFileNames(source, meta)) if (!loading.has(source)) await getFile(source, file);
}

const outlines = new Map<string, Promise<CtScan>>();

/** What a scan has outlined and where, without its pictures: a small file, enough to number the other scan alike. */
export function loadCtOutlines(source: string): Promise<CtScan> {
  let scan = outlines.get(source);
  if (!scan) {
    const joins = getJoinedSources(source);
    scan = (
      joins ? Promise.all(joins.map(loadCtOutlines)).then(([right, left]) => joinScans(right, left)) : fetchOutlines(source)
    ).catch((error) => {
      outlines.delete(source);
      throw error;
    });
    outlines.set(source, scan);
  }
  return scan;
}

const files = new Map<string, Promise<Blob>>();

/** One of a scan's files, still packed. It is kept until the scan is opened, or for good when small. */
function getFile(source: string, file: string): Promise<Blob> {
  const path = `${isMriSource(source) ? 'mri' : 'ct'}/${source}/${file}`;
  let blob = files.get(path);
  if (!blob) {
    blob = fetch(`${import.meta.env.BASE_URL}${path}`).then((response) => {
      if (!response.ok) throw new Error(`${file}: ${response.status}`);
      return response.blob();
    });
    // A failed download can be tried again
    blob.catch(() => files.delete(path));
    files.set(path, blob);
  }
  return blob;
}

/** The files a scan's pictures and outlines are in, the small copy first. */
function scanFileNames(source: string, meta: CtMeta): string[] {
  const sheets = Array.from({ length: meta.sheets }, (_, sheet) => `${isMriSource(source) ? 'mri' : 'ct'}-${sheet}.webp`);
  return [...(meta.preview ? ['preview.webp'] : []), 'labels.bin', ...sheets];
}

/** The brightness of every pixel of a sheet, four bytes each. */
async function readSheet(blob: Blob): Promise<ImageData> {
  const image = await createImageBitmap(blob);
  const canvas = document.createElement('canvas');
  canvas.width = image.width;
  canvas.height = image.height;
  const context = canvas.getContext('2d', { willReadFrequently: true })!;
  context.drawImage(image, 0, 0);
  image.close();
  return context.getImageData(0, 0, canvas.width, canvas.height);
}

/** Copies slices laid out in columns on a sheet into a volume, from slice `first` on. */
function unpackSheet({ data, width }: ImageData, [nx, ny, nz]: number[], cols: number, rows: number, first: number, grey: Uint8Array) {
  for (let i = 0; i < cols * rows && first + i < nz; i++) {
    const left = (i % cols) * nx;
    const top = Math.floor(i / cols) * ny;
    let out = (first + i) * nx * ny;
    for (let y = 0; y < ny; y++) {
      let from = ((top + y) * width + left) * 4;
      for (let x = 0; x < nx; x++, from += 4) grey[out++] = data[from];
    }
  }
}

/** A scan with no pictures yet, matched to the body shown. */
async function fetchOutlines(source: string): Promise<CtScan> {
  const isMri = isMriSource(source);
  // The knee, the foot and every MRI come already matched to each body
  const isMatched = source !== 'depict-044';
  const file = JSON.parse(await (await getFile(source, isMatched ? `meta-${IS_FEMALE ? 'female' : 'male'}.json` : 'meta.json')).text()) as CtMeta;
  const meta = isMri ? { ...file, hu: [0, 255], code: [0, 255], level: [], views: {} } : file;
  const matched = IS_FEMALE && !isMatched ? matchCtToFemale(meta) : meta;
  return { ...matched, grey: new Uint8Array(0), label: new Uint8Array(0), ...(isMri && { isMri }) };
}

async function fetchSoftScan(source: string): Promise<CtScan | null> {
  const meta = await fetchOutlines(source);
  if (!meta.preview) return null;
  const { factor, cols, rows } = meta.preview;
  const size = meta.size.map((n, axis) => Math.ceil(n / factor[axis]));
  const grey = new Uint8Array(size[0] * size[1] * size[2]);
  unpackSheet(await readSheet(await getFile(source, 'preview.webp')), size, cols, rows, 0, grey);
  return { ...meta, soft: { grey, size, factor } };
}

async function fetchScan(source: string): Promise<CtScan> {
  const meta = await fetchOutlines(source);
  // The small copy has the line to itself, so that there is soon something to see
  await loadSoftScan(source);
  const [nx, ny, nz] = meta.size;
  const grey = new Uint8Array(nx * ny * nz);
  const [labelFile, ...sheets] = scanFileNames(source, meta).filter((file) => file !== 'preview.webp');
  const [label] = await Promise.all([
    getFile(source, labelFile)
      .then((blob) => new Response(blob.stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer())
      .then((bytes) => new Uint8Array(bytes)),
    ...sheets.map(async (file, sheet) => {
      const image = await readSheet(await getFile(source, file));
      unpackSheet(image, meta.size, meta.cols, meta.rows, sheet * meta.cols * meta.rows, grey);
    }),
  ]);
  if (label.length !== grey.length) throw new Error('labels.bin does not match the scan');
  // Opened now, so the packed files can go
  const folder = `${isMriSource(source) ? 'mri' : 'ct'}/${source}/`;
  for (const file of [labelFile, ...sheets]) files.delete(folder + file);
  return { ...meta, grey, label };
}

/**
 * Two scans matched to the model, such as a right and a left knee, placed beside each other as the model's are.
 * Both must be on the same scale. Only the heights that both cover are kept, unless that would
 * cut off more than 8 mm, such as the fingertips of the lower hand.
 */
export function joinScans(right: CtScan, left: CtScan): CtScan {
  const step = right.map.map(([a, b]) => (b[1] - a[1]) / (b[0] - a[0]));
  const shift = step.map((s, axis) => Math.round((interpolate(left.map[axis], 0) - interpolate(right.map[axis], 0)) / s));
  const trim = Math.abs(shift[2] * step[2]) < 0.008;
  // The first voxel both hold from the feet up, and the first either holds the other two ways
  const start = shift.map((s, axis) => (axis === 2 && trim ? Math.max(0, s) : Math.min(0, s)));
  const size = shift.map((s, axis) => {
    const ends = [right.size[axis], left.size[axis] + s];
    return (axis === 2 && trim ? Math.min(...ends) : Math.max(...ends)) - start[axis];
  }) as CtScan['size'];
  let skip = 0;
  const joined = [right, left].map((scan, i) => {
    const part = { scan, at: shift.map((s, axis) => (i === 0 ? 0 : s) - start[axis]), skip };
    skip += scan.labels.length;
    return part;
  });
  const move = (at: number[]) => (slice: number, axis: number) => Math.min(size[axis] - 1, Math.max(0, slice + at[axis]));
  return {
    ...right,
    grey: new Uint8Array(0),
    label: new Uint8Array(0),
    size,
    crop: size.map((n): [number, number] => [0, n - 1]),
    map: right.map.map((pairs, axis) => [0, size[axis] - 1].map((slice): [number, number] => [slice, interpolate(pairs, slice + start[axis])])),
    labels: joined.flatMap(({ scan, at }) =>
      scan.labels.map((l) => l && { ...l, lo: l.lo.map(move(at)), hi: l.hi.map(move(at)), best: l.best.map(move(at)) })
    ),
    joined,
  };
}

/** The scan shown between two heights in metres. */
export function cutToHeights(scan: CtScan, heights: [number, number]): CtScan {
  const [low, high] = heights.map((height) => Math.round(toCtSlice(scan, 'axial', height)));
  return { ...scan, crop: [scan.crop[0], scan.crop[1], [low, high]] };
}

/** One limb of a scan of both. */
export function cutToSide(scan: CtScan, side: 'left' | 'right'): CtScan {
  const middle = Math.round(toCtSlice(scan, 'sagittal', 0));
  const [first, last] = scan.crop[0];
  return { ...scan, crop: [side === 'right' ? [first, middle] : [middle, last], scan.crop[1], scan.crop[2]], side };
}

/** The scan framed and matched to the model for one region. */
export function getCtView(scan: CtScan, scope: ViewScope): CtScan {
  // An MRI comes matched. One made for a single region is framed too
  const limb = getLimbView(scope);
  if (scan.isMri) {
    const mri = MRI_SCANS[scope];
    // A close-up of a joint holds one side only, and lies clear of the middle
    const middle = toCtSlice(scan, 'sagittal', 0);
    if (mri?.perSide && limb && limb.side !== 'both' && middle > 0 && middle < scan.size[0]) return cutToSide(scan, limb.side);
    return mri?.perRegion ? cutToHeights(scan, getCtHeights(scope, true)!) : scan;
  }
  if (limb?.limb.label === 'Hand') return getTurnedHands(scan, limb.side);
  const onItsOwn = getCtJoint(scan, scope);
  if (onItsOwn) return onItsOwn;
  let name = scope === 'head-neck' || scope === 'brain' ? 'head' : scope === 'whole-body' ? '' : 'trunk';
  if (limb) {
    const part = { 'Upper limb': 'arm', Knee: 'knee', Foot: 'foot', Ankle: 'foot' }[limb.limb.label] ?? 'leg';
    name = limb.side === 'both' ? (part === 'foot' ? 'feet' : `${part}s`) : `${part}-${limb.side}`;
  }
  const view = scan.views[name];
  // Beside an arm the spine says nothing about the level of the arm
  if (!view) return scan;
  const frame = CT_FRAMES[scope];
  const map = view.map ?? scan.map;
  const front = frame?.front?.[IS_FEMALE ? 'female' : 'male'];
  const joint = getJointBox(scope);
  // The ankle is cut from the scan of the foot, to the stretch the model beside it shows: without the toes, and at its heights
  const cut = (axis: SliceAxis, ends: number[], [first, last]: [number, number]): [number, number] => {
    const [from, to] = ends.map((at) => Math.round(toCtSlice({ ...scan, map }, axis, at)));
    return [Math.max(from, first), Math.min(to, last)];
  };
  return {
    ...scan,
    crop: frame?.crop ?? (joint ? [view.crop[0], cut('coronal', [joint[1][2], joint[0][2]], view.crop[1]), cut('axial', [joint[0][1], joint[1][1]], view.crop[2])] : view.crop),
    map: front ? [map[0], front, map[2]] : map,
    level: name.startsWith('arm') ? [] : scan.level,
    side: limb && limb.side !== 'both' ? limb.side : undefined,
  };
}

/** Widens the frame when little or nothing of an outline lies inside it, so a selected structure is never cut away. */
export function widenCtView(scan: CtScan, labels: number[]): CtScan {
  const MARGIN = 8;
  const crop = scan.crop.map(([first, last], axis): [number, number] => {
    let [low, high] = [first, last];
    for (const { lo, hi } of labels.map((l) => scan.labels[l - 1]!)) {
      const inside = Math.min(last, hi[axis]) - Math.max(first, lo[axis]);
      if (inside >= Math.min(last - first, hi[axis] - lo[axis]) / 4) continue;
      low = Math.max(0, Math.min(low, lo[axis] - MARGIN));
      high = Math.min(scan.size[axis] - 1, Math.max(high, hi[axis] + MARGIN));
    }
    return [low, high];
  });
  return crop.some(([low, high], axis) => low < scan.crop[axis][0] || high > scan.crop[axis][1]) ? { ...scan, crop } : scan;
}

function interpolate(pairs: Array<[number, number]>, value: number): number {
  const rising = pairs[pairs.length - 1][0] > pairs[0][0];
  let i = 1;
  while (i < pairs.length - 1 && (rising ? value > pairs[i][0] : value < pairs[i][0])) i++;
  const [a, b] = [pairs[i - 1], pairs[i]];
  return a[1] + ((value - a[0]) * (b[1] - a[1])) / (b[0] - a[0]);
}

/** Scan slice at the same landmarks as an atlas position. The two are different people. */
export function toCtSlice(scan: CtScan, axis: SliceAxis, position: number): number {
  const index = interpolate(scan.map[CT_AXIS[axis]].map(([ct, atlas]) => [atlas, ct]), position);
  // Beyond a hand is empty space, not the end of the scan
  return scan.isTurned ? Math.min(scan.size[CT_AXIS[axis]] - 1, Math.max(0, index)) : index;
}

/** Atlas position at the same landmarks as a scan slice. */
export function fromCtSlice(scan: CtScan, axis: SliceAxis, index: number): number {
  return interpolate(scan.map[CT_AXIS[axis]], index);
}

/** Whether an atlas part reaches a given position along the slice direction. */
export function partReaches(part: CtLabel['parts'][number], axis: SliceAxis, position: number): boolean {
  const a = ATLAS_AXIS[CT_AXIS[axis]];
  return part.lo[a] <= position && position <= part.hi[a];
}

export function partCentre(part: CtLabel['parts'][number], axis: SliceAxis): number {
  const a = ATLAS_AXIS[CT_AXIS[axis]];
  return (part.lo[a] + part.hi[a]) / 2;
}

/**
 * Outlines standing for the selected atlas parts. An outline covering only some of them, or more
 * than them, counts only when nothing fits better: a rib does not light up every cartilage.
 */
export function findCtLabels(scan: CtScan, meshes: Set<string>): number[] {
  const touching: number[] = [];
  const whole: number[] = [];
  scan.labels.forEach((l, i) => {
    if (!l?.parts.some((p) => meshes.has(p.mesh))) return;
    touching.push(i + 1);
    // The aorta is one outline for several parts, so a card with some of them and a branch still means it
    if (l.byLevel || l.shares || l.parts.every((p) => meshes.has(p.mesh))) whole.push(i + 1);
  });
  const found = whole.length > 0 ? whole : touching;
  if (!scan.side) return found;
  // A pair picked in a view of one limb means the one in view; the far one alone is still found
  const farSide = scan.side === 'left' ? 'Right ' : 'Left ';
  const near = found.filter((l) => !scan.labels[l - 1]!.name.startsWith(farSide));
  return near.length > 0 ? near : found;
}

export interface CtSlice {
  width: number;
  height: number;
  grey: Uint8Array;
  label: Uint8Array;
}

/** Where a line of a scan's voxels falls in its small copy: the two nearest there, and the share of the second. */
function softSteps(first: number, count: number, factor: number, size: number) {
  return Array.from({ length: count }, (_, i) => {
    const at = Math.min(size - 1, Math.max(0, (first + i + 0.5) / factor - 0.5));
    const low = Math.floor(at);
    return { low, high: Math.min(size - 1, low + 1), share: at - low };
  });
}

/** A slice of the small copy, blended up to the size of the same slice of the scan. */
function cutSoft(scan: CtScan, soft: NonNullable<CtScan['soft']>, axis: SliceAxis, index: number): CtSlice {
  const [uAxis, vAxis] = axis === 'axial' ? [0, 1] : axis === 'coronal' ? [0, 2] : [1, 2];
  const wAxis = CT_AXIS[axis];
  const [width, height] = [uAxis, vAxis].map((a) => scan.crop[a][1] - scan.crop[a][0] + 1);
  const step = [1, soft.size[0], soft.size[0] * soft.size[1]];
  const along = (a: number, first: number, count: number) => softSteps(first, count, soft.factor[a], soft.size[a]);
  const [w] = along(wAxis, index, 1);
  const us = along(uAxis, scan.crop[uAxis][0], width);
  const vs = along(vAxis, scan.crop[vAxis][0], height);
  const grey = new Uint8Array(width * height);
  // The slice first, at the small size
  const plane = new Float32Array(soft.size[uAxis] * soft.size[vAxis]);
  for (let v = 0, i = 0; v < soft.size[vAxis]; v++) {
    for (let u = 0; u < soft.size[uAxis]; u++, i++) {
      const at = u * step[uAxis] + v * step[vAxis];
      plane[i] = soft.grey[at + w.low * step[wAxis]] * (1 - w.share) + soft.grey[at + w.high * step[wAxis]] * w.share;
    }
  }
  for (let row = 0; row < height; row++) {
    const line = vAxis === 2 ? height - 1 - row : row;
    const v = scan.crop[vAxis][0] + line;
    if (v < 0 || v >= scan.size[vAxis]) continue;
    const { low, high, share } = vs[line];
    const [top, bottom] = [low * soft.size[uAxis], high * soft.size[uAxis]];
    for (let column = 0; column < width; column++) {
      const u = scan.crop[uAxis][0] + column;
      if (u < 0 || u >= scan.size[uAxis]) continue;
      const s = us[column];
      const above = plane[top + s.low] * (1 - s.share) + plane[top + s.high] * s.share;
      const below = plane[bottom + s.low] * (1 - s.share) + plane[bottom + s.high] * s.share;
      grey[row * width + column] = Math.round(above * (1 - share) + below * share);
    }
  }
  return { width, height, grey, label: new Uint8Array(width * height) };
}

/** One slice as seen on a scan: from the feet, the front or the left, with the head or front at the top. */
export function cutCt(scan: CtScan, axis: SliceAxis, index: number): CtSlice {
  if (scan.joined) return cutJoined(scan, scan.joined, axis, index);
  if (scan.soft) return cutSoft(scan, scan.soft, axis, index);
  const [nx, ny] = scan.size;
  const [uAxis, vAxis] = axis === 'axial' ? [0, 1] : axis === 'coronal' ? [0, 2] : [1, 2];
  const step = [1, nx, nx * ny];
  const [u0, u1] = scan.crop[uAxis];
  const [v0, v1] = scan.crop[vAxis];
  const width = u1 - u0 + 1;
  const height = v1 - v0 + 1;
  const grey = new Uint8Array(width * height);
  const label = new Uint8Array(width * height);
  const start = index * step[CT_AXIS[axis]];
  const [columns, rows] = [scan.size[uAxis], scan.size[vAxis]];
  let out = 0;
  for (let row = 0; row < height; row++) {
    const v = vAxis === 2 ? v1 - row : v0 + row;
    // The frame of an MRI reaches past its edges, to show the head at the same size as the model
    if (v < 0 || v >= rows) {
      out += width;
      continue;
    }
    let from = start + v * step[vAxis] + u0 * step[uAxis];
    for (let column = 0; column < width; column++, out++, from += step[uAxis]) {
      if (u0 + column < 0 || u0 + column >= columns) continue;
      grey[out] = scan.grey[from];
      label[out] = scan.label[from];
    }
  }
  return { width, height, grey, label };
}

function cutJoined(scan: CtScan, joined: NonNullable<CtScan['joined']>, axis: SliceAxis, index: number): CtSlice {
  const [uAxis, vAxis] = axis === 'axial' ? [0, 1] : axis === 'coronal' ? [0, 2] : [1, 2];
  const [width, height] = [uAxis, vAxis].map((a) => scan.crop[a][1] - scan.crop[a][0] + 1);
  const out: CtSlice = { width, height, grey: new Uint8Array(width * height), label: new Uint8Array(width * height) };
  for (const { scan: part, at, skip } of joined) {
    const slice = index - at[CT_AXIS[axis]];
    if (slice < 0 || slice >= part.size[CT_AXIS[axis]]) continue;
    const crop = scan.crop.map(([first, last], a): [number, number] => [first - at[a], last - at[a]]);
    const { grey, label } = cutCt({ ...part, crop }, axis, slice);
    for (let i = 0; i < grey.length; i++) {
      // Where the edges of the two pictures overlap, one of them is air
      if (grey[i] > out.grey[i]) out.grey[i] = grey[i];
      if (label[i]) out.label[i] = label[i] + skip;
    }
  }
  return out;
}

/** Screen brightness for each stored value in a given window. */
export function windowTable(scan: CtScan, window: CtWindow): Uint8ClampedArray {
  const [low, high] = scan.isMri ? [0, 255] : CT_WINDOWS[window].range;
  const table = new Uint8ClampedArray(256);
  const pairs = scan.code.map((c, i) => [c, scan.hu[i]] as [number, number]);
  for (let i = 0; i < 256; i++) table[i] = ((interpolate(pairs, i) - low) / (high - low)) * 255;
  return table;
}

export interface CtOutline {
  path: Path2D;
  area: number;
  /** Extent in slice pixels. */
  box: { left: number; top: number; right: number; bottom: number };
}

/** Traces every label on a slice, in slice pixels, with the voxel steps smoothed off. */
export function traceOutlines(slice: CtSlice): Map<number, CtOutline> {
  const { width, height, label } = slice;
  const span = width + 1;
  const edges = new Map<number, Map<number, number[]>>();
  const out = new Map<number, CtOutline>();
  const add = (l: number, from: number, to: number) => {
    let map = edges.get(l);
    if (!map) edges.set(l, (map = new Map()));
    const list = map.get(from);
    if (list) list.push(to);
    else map.set(from, [to]);
  };
  for (let y = 0, i = 0; y < height; y++) {
    for (let x = 0; x < width; x++, i++) {
      const l = label[i];
      if (l === 0) continue;
      const corner = y * span + x;
      if (y === 0 || label[i - width] !== l) add(l, corner, corner + 1);
      if (x === width - 1 || label[i + 1] !== l) add(l, corner + 1, corner + 1 + span);
      if (y === height - 1 || label[i + width] !== l) add(l, corner + 1 + span, corner + span);
      if (x === 0 || label[i - 1] !== l) add(l, corner + span, corner);
      const entry = out.get(l);
      if (!entry) out.set(l, { path: new Path2D(), area: 1, box: { left: x, top: y, right: x + 1, bottom: y + 1 } });
      else {
        entry.area++;
        entry.box.left = Math.min(entry.box.left, x);
        entry.box.right = Math.max(entry.box.right, x + 1);
        entry.box.bottom = y + 1;
      }
    }
  }
  for (const [l, map] of edges) {
    const { path } = out.get(l)!;
    for (const [start, targets] of map) {
      while (targets.length > 0) {
        const loop: Array<[number, number]> = [];
        let at = start;
        do {
          const next = map.get(at)!.pop()!;
          loop.push([((at % span) + (next % span)) / 2, (Math.floor(at / span) + Math.floor(next / span)) / 2]);
          at = next;
        } while (at !== start);
        let points = loop;
        for (let pass = 0; pass < 2 && points.length > 6; pass++) {
          const n = points.length;
          points = points.map(([x, y], i) => {
            const before = points[(i + n - 1) % n];
            const after = points[(i + 1) % n];
            return [(before[0] + 2 * x + after[0]) / 4, (before[1] + 2 * y + after[1]) / 4];
          });
        }
        points.forEach(([x, y], i) => (i === 0 ? path.moveTo(x, y) : path.lineTo(x, y)));
        path.closePath();
      }
    }
  }
  return out;
}

/** Closest position that cuts well into a part, a quarter of the way in from its nearer end. */
export function nearestCut(part: CtLabel['parts'][number], axis: SliceAxis, position: number): number {
  const a = ATLAS_AXIS[CT_AXIS[axis]];
  const inset = (part.hi[a] - part.lo[a]) / 4;
  return Math.min(part.hi[a] - inset, Math.max(part.lo[a] + inset, position));
}
