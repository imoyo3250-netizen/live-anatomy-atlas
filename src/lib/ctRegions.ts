import type { SliceAxis, ViewScope } from '../types/anatomy';
import type { CtWindow } from './ctScan';
import { IS_FEMALE } from '../data/body';
import { getJointBox } from './jointRegions';
import { getLimbView } from './limbViews';
import { getMri, type MriChoice } from './mriScans';

interface CtRegion {
  /** Atlas height to open at in metres, when the middle of the region is not on the scan or not worth seeing. */
  start?: number;
  /** Why there is no picture. */
  missing?: string;
  /** Offered instead: a level of this region, or the abdomen when the scan has none of it. */
  goTo?: string;
}

/** Its muscles and nerves reach down the back, which puts the middle of the region in the chest. */
const HEAD: CtRegion = { start: IS_FEMALE ? 1.432 : 1.49 };
/** Halfway up the brain. The middle of the region is level with the skull base, as it takes in the vessels of the neck. */
const BRAIN: CtRegion = { start: IS_FEMALE ? 1.582 : 1.636 };
const LIMBS: Record<string, CtRegion> = {
  'Lower limb': { start: IS_FEMALE ? 0.837 : 0.865, missing: 'This scan stops at mid-thigh.', goTo: 'Go to the hip' },
  // Its nerves and vessels reach up the arm, which puts the middle of the region above the wrist
  Hand: { start: IS_FEMALE ? 0.802 : 0.805 },
};

/** What the scan holds of a region, or null when it holds the middle of it. Heights only matter to axial slices. */
export function getCtRegion(scope: ViewScope, axis: SliceAxis): CtRegion | null {
  const region = scope === 'head-neck' ? HEAD : scope === 'brain' ? BRAIN : LIMBS[getLimbView(scope)?.limb.label ?? ''];
  return region && (axis === 'axial' || region.start === undefined) ? region : null;
}

interface CtFrame {
  /** Part of the scan shown, first and last voxel from the right, the front and the feet. */
  crop: Array<[number, number]>;
  /** Heights of the same lower and upper edge on each body, in metres, so the model beside it is framed alike. */
  up: { male: [number, number]; female: [number, number] };
  /** Landmark pairs from front to back, scan slice and metres, where the region needs its own. */
  front?: { male: Array<[number, number]>; female: Array<[number, number]> };
}

/** Regions of the trunk and head shown closer than the scan's own views. */
export const CT_FRAMES: Partial<Record<ViewScope, CtFrame>> = {
  // First ribs to the lowest ribs
  thorax: { crop: [[58, 288], [48, 202], [282, 540]], up: { male: [1.076, 1.465], female: [1.051, 1.407] } },
  // Dome of the diaphragm to the sit bones
  'abdomen-pelvis': { crop: [[58, 288], [48, 202], [70, 415]], up: { male: [0.791, 1.276], female: [0.767, 1.231] } },
  // L5 to below the perineum, and out to the skin over both hips
  'pelvis-perineum': { crop: [[50, 297], [44, 202], [40, 235]], up: { male: [0.747, 1.012], female: [0.727, 0.99] } },
  // Atlas to coccyx, from the front of the vertebral bodies to the skin of the back
  'back-spine': { crop: [[62, 285], [80, 202], [95, 612]], up: { male: [0.827, 1.598], female: [0.801, 1.544] } },
  // Matched front and back at the skull: this man's head sits further forward on his spine than the model's
  brain: {
    crop: [[106, 232], [6, 146], [575, 693]],
    up: { male: [1.519, 1.708], female: [1.46, 1.653] },
    front: { male: [[7, 0.1], [128, -0.103]], female: [[7, 0.098], [128, -0.105]] },
  },
};

/** The same for the scans of the knee and the foot, which are shown from edge to edge. */
const LIMB_UP: Record<string, CtFrame['up']> = {
  Knee: { male: [0.324, 0.558], female: [0.323, 0.564] },
  Foot: { male: [-0.01, 0.139], female: [-0.005, 0.148] },
};

/** Lower and upper edge of the model beside a coronal or sagittal scan, in metres. */
export function getCtHeights(scope: ViewScope, wantsMri: MriChoice = false): [number, number] | undefined {
  const joint = getJointBox(scope);
  const mri = getMri(scope, wantsMri);
  if (joint && !mri) return [joint[0][1], joint[1][1]];
  const up = mri?.up ?? CT_FRAMES[scope]?.up ?? LIMB_UP[getLimbView(scope)?.limb.label ?? ''];
  return up?.[IS_FEMALE ? 'female' : 'male'];
}

const REGION_WINDOWS: Partial<Record<ViewScope, CtWindow>> = { thorax: 'lung', 'back-spine': 'bone' };

/** The contrast a region opens with. Limbs open on bone, which the scan shows best. */
export function getStartWindow(scope: ViewScope): CtWindow {
  return getLimbView(scope) ? 'bone' : REGION_WINDOWS[scope] ?? 'soft';
}
