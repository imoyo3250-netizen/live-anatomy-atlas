import { IS_FEMALE } from '../data/body';
import type { CtScan } from './ctScan';

/**
 * This man's palms are turned in towards his thighs, while the model's face forward, so a straight cut
 * through his hand shows its edge where the model shows the palm. The scan is therefore cut again at the
 * angle his hand lies. Each hand was matched at nine points of the same bones on him and on the model:
 * both ends of the second to fifth metacarpals, and the pisiform.
 */
interface HandMatch {
  /** Middle of the nine points: voxels from the right, front and feet, and metres from the right, front to back and up. */
  scan: Vector;
  atlas: Vector;
  /** Which way the model's left, back and top lie on the scan. */
  axes: [Vector, Vector, Vector];
}
type Vector = [number, number, number];
type Side = 'left' | 'right';

const MATCHES: Record<'male' | 'female', { size: number } & Record<Side, HandMatch>> = {
  male: {
    size: 0.924, // His hand against the model's
    right: {
      scan: [31.3, 148.1, 123.9],
      atlas: [-0.2619, 0.0296, 0.8095],
      axes: [[0.3533, 0.8733, 0.3353], [-0.9337, 0.3515, 0.0684], [-0.0581, -0.3373, 0.9396]],
    },
    left: {
      scan: [307, 149.8, 123.4],
      atlas: [0.262, 0.0297, 0.8094],
      axes: [[0.3661, -0.8609, -0.3532], [0.9257, 0.3758, 0.0434], [0.0954, -0.3428, 0.9345]],
    },
  },
  female: {
    size: 0.962,
    right: {
      scan: [31.3, 148.1, 123.9],
      atlas: [-0.2424, 0.0231, 0.8007],
      axes: [[0.1312, 0.9116, 0.3895], [-0.9913, 0.117, 0.06], [0.0091, -0.394, 0.9191]],
    },
    left: {
      scan: [307, 149.8, 123.4],
      atlas: [0.2611, 0.0387, 0.8115],
      axes: [[0.1448, -0.9033, -0.4037], [0.9895, 0.1342, 0.0546], [0.0048, -0.4074, 0.9132]],
    },
  },
};

/** Voxels kept on each side of the middle of the hand: towards the body and away from it, front and back, down and up. */
const INWARD = 62;
const OUTWARD = 62;
const FRONT = 57;
const BACK = 38;
const DOWN = 84;
const UP = 70;
/** Heights framed on coronal and sagittal slices; axial slices run on up the forearm. */
const FRAME: [number, number] = [DOWN - 74, DOWN + 50];
/** Empty columns between two hands shown together. */
const GAP = 6;

let last: { from: CtScan; side: Side | 'both'; turned: CtScan } | null = null;

/** The scan of one or both hands lined up with the model's. Kept, as every selection asks for it again. */
export function getTurnedHands(scan: CtScan, side: Side | 'both'): CtScan {
  if (last?.from !== scan || last.side !== side) last = { from: scan, side, turned: turnHands(scan, side, IS_FEMALE ? 'female' : 'male') };
  return last.turned;
}

/** Cuts one or both hands out of the scan again, lined up with the model's. They have no outlines. */
export function turnHands(scan: CtScan, side: Side | 'both', body: 'male' | 'female'): CtScan {
  const match = MATCHES[body];
  const sides: Side[] = side === 'both' ? ['right', 'left'] : [side];
  const step = scan.mm / 1000 / match.size;
  // Her two hands do not hang quite level, so a pair is cut about the point midway between them
  const [front, height] = [1, 2].map((axis) => sides.reduce((sum, s) => sum + match[s].atlas[axis], 0) / sides.length);
  const wide = INWARD + OUTWARD + 1;
  const [nx, ny, nz] = [sides.length * wide + (sides.length - 1) * GAP, FRONT + BACK + 1, DOWN + UP + 1];
  const grey = new Uint8Array(nx * ny * nz);
  const across: Array<[number, number]> = [];

  sides.forEach((s, n) => {
    const { scan: middle, atlas, axes } = match[s];
    const [right, first] = [s === 'left' ? INWARD : OUTWARD, n * (wide + GAP)];
    const drop = (atlas[1] - front) / step;
    const rise = (height - atlas[2]) / step;
    across.push([first, atlas[0] - right * step], [first + wide - 1, atlas[0] + (wide - 1 - right) * step]);
    // The outermost layers stay empty, so a slice beyond the hand shows nothing
    for (let k = 1; k < nz - 1; k++) {
      for (let j = 1; j < ny - 1; j++) {
        const [back, up] = [j - FRONT + drop, k - DOWN + rise];
        const at = (axis: number) => middle[axis] - right * axes[0][axis] + back * axes[1][axis] + up * axes[2][axis];
        const [x, y, z] = [at(0), at(1), at(2)];
        const row = first + nx * (j + ny * k);
        for (let i = 1; i < wide - 1; i++) grey[row + i] = readBetween(scan, x + i * axes[0][0], y + i * axes[0][1], z + i * axes[0][2]);
      }
    }
  });

  return {
    ...scan,
    isTurned: true,
    size: [nx, ny, nz],
    crop: [[0, nx - 1], [0, ny - 1], FRAME],
    map: [
      across,
      [[0, front + FRONT * step], [ny - 1, front - BACK * step]],
      [[0, height - DOWN * step], [nz - 1, height + UP * step]],
    ],
    labels: scan.labels.map(() => null),
    level: [],
    grey,
    label: new Uint8Array(grey.length),
  };
}

/** Value between the eight voxels around a point; air beyond the scan. */
function readBetween({ grey, size: [nx, ny, nz] }: CtScan, x: number, y: number, z: number): number {
  const [i, j, k] = [Math.floor(x), Math.floor(y), Math.floor(z)];
  if (i < 0 || j < 0 || k < 0 || i >= nx - 1 || j >= ny - 1 || k >= nz - 1) return 0;
  const [fx, fy, fz] = [x - i, y - j, z - k];
  const at = i + nx * (j + ny * k);
  const line = (from: number) => grey[from] + (grey[from + 1] - grey[from]) * fx;
  const sheet = (from: number) => line(from) + (line(from + nx) - line(from)) * fy;
  const low = sheet(at);
  return low + (sheet(at + nx * ny) - low) * fz + 0.5;
}
