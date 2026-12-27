import type { CuratedRegionId } from '../types/anatomy';
import { ARM_SKIN } from './armSkin';
import { LEG_SKIN } from './legSkin';
import type { LimbSkin, NumbSkin } from './limbSkin';
import { HEAD_NECK_SKIN, TRUNK_SKIN } from './trunkSkin';

/** The nerve maps that have a skin chart. */
export const SKIN_CHARTS: Partial<Record<CuratedRegionId, LimbSkin>> = {
  'upper-limb': ARM_SKIN,
  'lower-limbs': LEG_SKIN,
  'head-neck': HEAD_NECK_SKIN,
  thorax: TRUNK_SKIN,
  'abdomen-pelvis': TRUNK_SKIN,
  'back-spine': TRUNK_SKIN,
};

export const numbSkinFor = (lesionId: string): NumbSkin | null => ARM_SKIN.numb[lesionId] ?? LEG_SKIN.numb[lesionId] ?? TRUNK_SKIN.numb[lesionId] ?? null;

export const isRootInjury = (lesionId: string) => lesionId.startsWith('root-');
