import { IS_FEMALE } from '../data/body';
import jointRegions from '../data/generated/joint-regions.json';
import jointBoxes from '../data/jointBoxes.json';
import type { ExportedStructureEntry, ViewScope } from '../types/anatomy';
import { LIMB_REGIONS, LIMB_SIDES } from '../types/anatomy';
import { getLimbView } from './limbViews';

export type JointBody = 'male' | 'female';
type Box = [min: [number, number, number], max: [number, number, number]];
type Joint = keyof typeof jointBoxes;

const BODY: JointBody = IS_FEMALE ? 'female' : 'male';
const JOINTS = LIMB_REGIONS.filter((limb) => limb.within);

/** The space around a joint shown on its own, in metres: to the left, up and to the front. Null for any other region. */
export function getJointBox(scope: ViewScope, body: JointBody = BODY): Box | null {
  const view = getLimbView(scope);
  if (!view?.limb.within) return null;
  const sides = jointBoxes[view.limb.label.toLowerCase() as Joint][body] as unknown as Record<'left' | 'right', Box>;
  if (view.side !== 'both') return sides[view.side];
  const pick = (end: 0 | 1, most: (...n: number[]) => number) => sides.left[end].map((v, axis) => most(v, sides.right[end][axis])) as Box[0];
  return [pick(0, Math.min), pick(1, Math.max)];
}

const PARTS = JOINTS.map((limb) => ({ limb, bases: new Set(jointRegions[BODY][limb.label.toLowerCase() as Joint]) }));

/** The joint regions a part of the model is shown in. Midline parts such as the sacrum belong to either side. */
export function getJointScopes({ baseName, side }: Pick<ExportedStructureEntry, 'baseName' | 'side'>): ViewScope[] {
  return PARTS.filter(({ bases }) => bases.has(baseName)).flatMap(({ limb }) =>
    LIMB_SIDES.filter((s) => s === 'both' || side === 'midline' || side === s).map((s) => limb.scopes[s])
  );
}
