import type { SliceAxis, ViewScope } from '../types/anatomy';
import { CT_AXIS, type CtScan, type CtSlice } from './ctScan';
import { getLimbView } from './limbViews';
import { getMri, type MriChoice } from './mriScans';

const both = (name: string) => [`Right ${name}`, `Left ${name}`];
const LUNGS = ['Superior lobe of right lung', 'Middle lobe of right lung', 'Inferior lobe of right lung', 'Superior lobe of left lung', 'Inferior lobe of left lung'];
const GREAT_VESSELS = [
  'Superior vena cava', 'Brachiocephalic trunk', ...both('common carotid artery'), ...both('subclavian artery'), ...both('brachiocephalic vein'),
];
const ILIACS = [...both('iliac artery'), ...both('iliac vein')];
const GLUTEI = [...both('gluteus maximus muscle'), ...both('gluteus medius muscle'), ...both('gluteus minimus muscle')];
const HIPS = [...both('hip bone'), ...both('femur')];
const BELLY = [
  'Liver', 'Spleen', 'Pancreas', ...both('kidney'), 'Aorta', 'Inferior vena cava', 'Stomach', 'Gallbladder', 'Duodenum',
  'Portal and splenic veins', 'Colon', 'Small bowel', ...both('suprarenal gland'),
];
const CHEST = ['Heart', 'Aorta', ...GREAT_VESSELS, 'Trachea and main bronchi', 'Oesophagus', 'Pulmonary veins', ...LUNGS];
const PELVIS = ['Urinary bladder', 'Prostate', 'Colon', ...ILIACS, 'Sacrum'];
const LEG = [...both('femur'), ...both('hip bone'), ...GLUTEI, ...both('iliopsoas'), 'Sacrum', ...ILIACS, 'Urinary bladder', 'Prostate'];

/** Outlines worth naming in each region, the most important first: a small picture has room for only some. */
const REGION_NAMES: Partial<Record<ViewScope, string[]>> = {
  'whole-body': ['Brain', 'Skull', ...CHEST.slice(0, 2), 'Trachea and main bronchi', ...BELLY, ...PELVIS, ...LUNGS, ...HIPS],
  'head-neck': ['Brain', 'Skull', 'Thyroid gland', 'Trachea and main bronchi', 'Oesophagus', 'Spinal canal', ...GREAT_VESSELS, ...both('deep back muscles')],
  brain: ['Brain', 'Skull', 'Spinal canal'],
  thorax: [...CHEST, 'Inferior vena cava', 'Sternum', 'Liver', 'Spleen', 'Stomach'],
  'abdomen-pelvis': [...BELLY, ...PELVIS, ...both('iliopsoas'), ...both('hip bone'), 'Heart'],
  'pelvis-perineum': [...PELVIS, ...HIPS, 'Small bowel', ...both('iliopsoas'), ...GLUTEI],
  'back-spine': ['Spinal canal', 'Sacrum', ...both('deep back muscles'), 'Aorta', 'Inferior vena cava', ...both('kidney'), ...both('iliopsoas'), ...both('hip bone')],
};
const KNEE = [
  'femur', 'tibia', 'patella', 'fibula',
  'vastus medialis', 'vastus lateralis', 'vastus intermedius', 'vastus lateralis and intermedius', 'semimembranosus', 'biceps femoris long head', 'biceps femoris short head',
  'gastrocnemius medial head', 'gastrocnemius lateral head', 'soleus', 'popliteus', 'tibialis anterior', 'tibialis posterior',
  'sartorius', 'gracilis', 'semitendinosus', 'fibularis longus', 'extensor digitorum longus', 'quadriceps tendon', 'patellar ligament', 'adductor magnus',
].flatMap(both);
const FOOT = [
  'talus', 'calcaneus', 'navicular', 'cuboid', 'first metatarsal', 'tibia', 'fibula', 'abductor hallucis', 'flexor digitorum brevis',
  'medial cuneiform', 'fifth metatarsal', 'quadratus plantae', 'adductor hallucis', 'abductor digiti minimi', 'calcaneal tendon', 'flexor hallucis longus',
  'second metatarsal', 'third metatarsal', 'fourth metatarsal', 'intermediate cuneiform', 'lateral cuneiform', 'toe bones',
  'flexor hallucis brevis', 'soleus', 'flexor digitorum longus', 'fibularis brevis', 'tibialis anterior tendon', 'long toe extensors',
  'tibialis posterior', 'tibialis posterior and flexor hallucis longus', 'flexor digiti minimi brevis', 'extensor digitorum brevis', 'extensor hallucis brevis',
].flatMap(both);
/** The hand has no outlines of its own. */
const LIMB_NAMES: Record<string, string[]> = {
  'Upper limb': [...both('humerus'), ...both('scapula'), ...both('clavicle')],
  'Lower limb': LEG,
  Knee: KNEE,
  Foot: FOOT,
  Shoulder: [...both('humerus'), ...both('scapula'), ...both('clavicle')],
  // Nothing but the humerus is outlined there
  Elbow: both('humerus'),
  Hip: LEG,
  Ankle: FOOT,
};

export function getCtNames(scope: ViewScope, wantsMri: MriChoice = false): string[] {
  const mri = getMri(scope, wantsMri);
  if (mri) return mri.names;
  const limb = getLimbView(scope)?.limb.label;
  return [...new Set(limb ? LIMB_NAMES[limb] : REGION_NAMES[scope])];
}

/**
 * One order and one set of numbers for two scans shown together, so a number means the same structure on both.
 * Side by side, what both scans show on this slice comes first and the rest takes turns. When only one is in view
 * they take turns throughout, so what matters most on each keeps its place where there is little room.
 */
export function shareCtNames(axis: SliceAxis, scans: Array<{ scan: CtScan | null; index: number; names: string[] }>, areTogether = true): { names: string[]; numbers: Map<string, number> } {
  const along = CT_AXIS[axis];
  const shown = scans.map(({ scan, index, names }) => {
    const here = new Set(scan?.labels.filter((l) => l && l.lo[along] <= index && index <= l.hi[along]).map((l) => l!.name));
    return names.filter((name) => here.has(name));
  });
  const common = !areTogether ? [] : shown[0].filter((name) => shown.every((list) => list.includes(name)));
  const rest = shown.map((list) => list.filter((name) => !common.includes(name)));
  const turns = Array.from({ length: Math.max(...rest.map((list) => list.length)) }, (_, i) => rest.flatMap((list) => list.slice(i, i + 1)));
  // Names not on this slice stay at the end: the scans keep room for the key, so they do not change size while scrolling
  const names = [...new Set([...common, ...turns.flat(), ...scans.flatMap((s) => s.names)])];
  return { names, numbers: new Map(names.map((name, i) => [name, i + 1])) };
}

const LOBES: Record<string, string> = { Superior: 'upper', Middle: 'middle', Inferior: 'lower' };

/** The outline's name as the key shows it. */
export function shortCtName(name: string, isAboveSacrum = false): string {
  if (name === 'Colon') return isAboveSacrum ? 'Colon' : 'Colon and rectum'; // One outline, caecum to rectum
  const lobe = /^(\w+) lobe of (left|right) lung$/.exec(name);
  if (lobe) return `${lobe[2] === 'left' ? 'Left' : 'Right'} ${LOBES[lobe[1]]} lobe`;
  return name.replace(/^(.* gluteus \w+) muscle$/, '$1');
}

/** "T12" for a vertebra, which then needs no line in the key. */
function vertebraLevel(name: string): string | null {
  return /^Vertebra (\w\d+)$|\((C[12])\)$/.exec(name)?.slice(1).find(Boolean) ?? null;
}

/** The point of each outline furthest from its edge, in slice pixels. */
export function findDeepestPoints({ width, height, label }: CtSlice): Map<number, { x: number; y: number }> {
  const depth = new Uint16Array(width * height);
  const same = (i: number, x: number, step: number, dx: number) =>
    x + dx >= 0 && x + dx < width && i + step >= 0 && i + step < label.length && label[i + step] === label[i] ? depth[i + step] : 0;
  for (let i = 0; i < label.length; i++) {
    if (label[i] === 0) continue;
    const x = i % width;
    depth[i] = 1 + Math.min(same(i, x, -1, -1), same(i, x, -width, 0), same(i, x, -width - 1, -1), same(i, x, -width + 1, 1));
  }
  const best = new Map<number, number>();
  for (let i = label.length - 1; i >= 0; i--) {
    const l = label[i];
    if (l === 0) continue;
    const x = i % width;
    depth[i] = Math.min(depth[i], 1 + Math.min(same(i, x, 1, 1), same(i, x, width, 0), same(i, x, width + 1, 1), same(i, x, width - 1, -1)));
    const at = best.get(l);
    if (at === undefined || depth[i] > depth[at]) best.set(l, i);
  }
  return new Map([...best].map(([l, i]) => [l, { x: (i % width) + 0.5, y: Math.floor(i / width) + 0.5 }]));
}

export interface Box {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

export interface CtMark {
  label: number;
  /** Number in the key, or the level written on a vertebra. */
  text: string;
  /** Name in the key; null for a vertebra. */
  name: string | null;
  /** Middle of the badge, and the point on the structure it stands for. */
  x: number;
  y: number;
  at: { x: number; y: number };
  halfWidth: number;
}

export interface MarkLayout {
  /** Half the height of a badge. */
  radius: number;
  /** Where badges may go. */
  bounds: Box;
  /** Something already there that badges must not cover. */
  taken: Box | null;
  /** Room in the key. */
  rows: number;
  rowWidth: number;
  /** Width kept free in the last row. */
  reserved: number;
  /** Width of a name in the key, with its number and the gap after it. */
  measure: (name: string) => number;
  /** Numbers agreed with another scan; without them the names are counted as they are placed. */
  numbers?: Map<string, number>;
}

/** Slivers smaller than this many voxels are not worth a number. */
const MIN_AREA = 25;

/**
 * Numbers the main outlines on a slice. Badges never touch: one that finds no room near its
 * structure is left out, and so is its line in the key.
 */
export function markCtSlice(
  scan: CtScan,
  names: string[],
  slice: CtSlice,
  areas: Map<number, { area: number }>,
  isAboveSacrum: boolean,
  toScreen: (point: { x: number; y: number }) => { x: number; y: number },
  { radius, bounds, taken, rows, rowWidth, reserved, measure, numbers }: MarkLayout
): CtMark[] {
  const points = findDeepestPoints(slice);
  const marks: CtMark[] = [];
  const boxes: Box[] = taken ? [taken] : [];
  const boxAt = (x: number, y: number, halfWidth: number): Box => ({ left: x - halfWidth, top: y - radius, right: x + halfWidth, bottom: y + radius });
  const isFree = (b: Box) =>
    b.left >= bounds.left && b.right <= bounds.right && b.top >= bounds.top && b.bottom <= bounds.bottom &&
    !boxes.some((o) => b.left < o.right + 1 && b.right > o.left - 1 && b.top < o.bottom + 1 && b.bottom > o.top - 1);
  const place = (at: { x: number; y: number }, halfWidth: number, reach: number, side = 1) => {
    for (let distance = 0; distance <= reach; distance += 3) {
      const turns = distance === 0 ? 1 : 16;
      for (let turn = 0; turn < turns; turn++) {
        // Leftwards first: the front of the body in a side view
        const x = at.x + side * distance * Math.cos((turn * Math.PI) / 8);
        const y = at.y + distance * Math.sin((turn * Math.PI) / 8);
        if (isFree(boxAt(x, y, halfWidth))) return { x, y };
      }
    }
    return null;
  };
  const byName = new Map<string, number>();
  scan.labels.forEach((l, i) => l && (areas.get(i + 1)?.area ?? 0) >= MIN_AREA && byName.set(l.name, i + 1));

  const writeLevels = (reach: number) =>
    scan.labels.forEach((l, i) => {
      const text = l && vertebraLevel(l.name);
      if (!text || names.includes(l.name) || (areas.get(i + 1)?.area ?? 0) < MIN_AREA) return;
      const at = toScreen(points.get(i + 1)!);
      const halfWidth = radius * (text.length > 2 ? 1.75 : 1.4);
      const spot = place(at, halfWidth, reach, -1);
      if (!spot) return;
      boxes.push(boxAt(spot.x, spot.y, halfWidth));
      marks.push({ label: i + 1, text, name: null, ...spot, at, halfWidth });
    });
  // On an MRI of the spine the levels matter most, so they go first
  const heights = scan.labels.flatMap((l, i) => (scan.isMri && l && vertebraLevel(l.name) && points.has(i + 1) ? [toScreen(points.get(i + 1)!).y] : []));
  const isSpine = heights.length > 5;
  // One without room moves aside, unless the picture is too small for most of them: then only those that fit are written
  const hasRoom = Math.max(...heights) - Math.min(...heights) > heights.length * radius * 1.9;
  if (isSpine && names.length > 0) writeLevels(hasRoom ? radius * 6 : 0);

  let row = 0;
  let used = 0;
  let number = 0;
  for (const name of names) {
    const label = byName.get(name);
    if (!label) continue;
    const short = shortCtName(name, isAboveSacrum);
    const width = measure(short);
    let [nextRow, nextUsed] = [row, used + width];
    if (nextUsed > rowWidth) [nextRow, nextUsed] = [row + 1, width];
    // A shorter name further down the list may still fit
    if (nextRow >= rows || nextUsed > rowWidth - (nextRow === rows - 1 ? reserved : 0)) continue;
    const at = toScreen(points.get(label)!);
    const spot = place(at, radius, radius * 4);
    if (!spot) continue;
    [row, used] = [nextRow, nextUsed];
    boxes.push(boxAt(spot.x, spot.y, radius));
    marks.push({ label, text: String(numbers?.get(name) ?? ++number), name: short, ...spot, at, halfWidth: radius });
  }
  // Elsewhere vertebrae take what room is left, and are dropped rather than moved
  if (!isSpine && names.length > 0) writeLevels(0);
  return marks;
}
