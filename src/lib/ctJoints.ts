import { IS_FEMALE } from '../data/body';
import type { ViewScope } from '../types/anatomy';
import type { CtScan } from './ctScan';
import { getJointBox } from './jointRegions';
import { getLimbView } from './limbViews';

type Point = [number, number, number];
interface Match {
  /** Voxel of the main CT, counted from the right, the front and the feet. */
  ct: Record<'left' | 'right', Point>;
  /** The same point of each model, in metres to the left, up and to the front. */
  male: Record<'left' | 'right', Point>;
  female: Record<'left' | 'right', Point>;
}

/**
 * The man on the CT holds his arms and legs differently from the models, so each joint shown on its own is matched at
 * one point of its bone: the middle of the ball of the shoulder and the hip, by fitting a sphere to it, and of the lowest
 * 3 cm of the humerus at the elbow. Measured the same way on the outlines of the CT and on both models.
 */
const MATCHES: Record<string, Match> = {
  Shoulder: {
    ct: { left: [291.1, 97.8, 492], right: [62, 106.2, 495.3] },
    male: { left: [0.1686, 1.382, -0.0267], right: [-0.1702, 1.3814, -0.0278] },
    female: { left: [0.1796, 1.3431, -0.0128], right: [-0.1566, 1.3329, -0.025] },
  },
  Elbow: {
    ct: { left: [314.3, 146.5, 315.9], right: [38.3, 149.3, 316.2] },
    male: { left: [0.2175, 1.104, -0.0351], right: [-0.2173, 1.1044, -0.0352] },
    female: { left: [0.2224, 1.0919, -0.0212], right: [-0.203, 1.081, -0.0332] },
  },
  Hip: {
    ct: { left: [226.9, 114.7, 120], right: [116.1, 117.4, 119] },
    male: { left: [0.0833, 0.8605, -0.005], right: [-0.0833, 0.8606, -0.005] },
    female: { left: [0.1056, 0.8317, 0.0019], right: [-0.1031, 0.8304, -0.0003] },
  },
};

/** The main CT cut to a joint shown on its own and matched to the model there, or null for any other region. */
export function getCtJoint(scan: CtScan, scope: ViewScope): CtScan | null {
  const view = getLimbView(scope);
  const match = MATCHES[view?.limb.label ?? ''];
  if (!view || !match) return null;
  const { side, limb } = view;
  const model = match[IS_FEMALE ? 'female' : 'male'];
  const sides = side === 'both' ? (['right', 'left'] as const) : ([side] as const);
  const voxel = scan.mm / 1000;
  const mean = (values: number[]) => values.reduce((sum, v) => sum + v, 0) / values.length;
  /** A line through the joint at the scan's own scale. */
  const line = (ct: number, at: number, step: number): Array<[number, number]> => [[ct - 1, at - step], [ct + 1, at + step]];
  const map: CtScan['map'] = [
    // Each of two joints keeps its own place and size, and the gap between them stretches
    sides.flatMap((s) => {
      const [low, high] = getJointBox(limb.scopes[s])!;
      return [low[0], high[0]].map((at): [number, number] => [match.ct[s][0] + (at - model[s][0]) / voxel, at]);
    }),
    line(mean(sides.map((s) => match.ct[s][1])), mean(sides.map((s) => model[s][2])), -voxel),
    line(mean(sides.map((s) => match.ct[s][2])), mean(sides.map((s) => model[s][1])), voxel),
  ];
  const [low, high] = getJointBox(scope)!;
  const crop = [[low[0], high[0]], [high[2], low[2]], [low[1], high[1]]].map((ends, axis): [number, number] => {
    const [[a, from], [b, to]] = [map[axis][0], map[axis][map[axis].length - 1]];
    const [first, last] = ends.map((at) => Math.round(a + ((at - from) * (b - a)) / (to - from)));
    return [Math.max(0, first), Math.min(scan.size[axis] - 1, last)];
  });
  return { ...scan, crop, map, level: [], side: side === 'both' ? undefined : side };
}
