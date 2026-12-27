import type { CuratedRegionId } from '../types/anatomy';
import { ARM_SKIN } from './armSkin';
import { LEG_SKIN } from './legSkin';
import type { LimbSkin, NumbSkin } from './limbSkin';

/** The nerve maps that have a skin chart. */
export const SKIN_CHARTS: Partial<Record<CuratedRegionId, LimbSkin>> = {
  'upper-limb': ARM_SKIN,
  'lower-limbs': LEG_SKIN,
};

export const numbSkinFor = (lesionId: string): NumbSkin | null => ARM_SKIN.numb[lesionId] ?? LEG_SKIN.numb[lesionId] ?? null;

export const isRootInjury = (lesionId: string) => lesionId.startsWith('root-');
