import { IS_FEMALE } from '../data/body';
import type { SliceAxis, ViewScope } from '../types/anatomy';
import { getLimbView } from './limbViews';

const both = (name: string) => [`Right ${name}`, `Left ${name}`];

export interface MriScan {
  /** Folder in public/mri, holding mri-N.webp, labels.bin and a meta file for each body it is shown beside. */
  source: string;
  /** The right and the left scan this one is put together from. It then has no folder of its own. */
  joins?: [string, string];
  /** Shown over the picture: the kind of image and who was scanned. */
  title: string;
  /** Who drew the outlines. */
  outlinedBy: string;
  /** Outlines worth naming, the most important first: a small picture has room for only some. */
  names: string[];
  /** The one direction the scan is sharp in, when its slices are too far apart to cut it any other way. */
  only?: SliceAxis;
  /** Its lower and upper edge on each body in metres, when it shows a shorter stretch than the CT of the region. */
  up?: Record<'male' | 'female', [number, number]>;
  /** One scan shown in several regions, each cut to the heights of its CT. */
  perRegion?: true;
  /** One scan of both limbs, of which a view of one limb shows that side alone. */
  perSide?: true;
  /** A sharper scan of a smaller part, from someone else, which a button on the picture swaps to. */
  closeUp?: MriScan;
  /** What that button says, set on the close-up: to open it, and to go back. */
  buttons?: [open: string, back: string];
  /** Middle of the joint, or of the neck, on each body in metres: to the left, up and to the front. A right joint is its mirror image. */
  joint?: Record<'male' | 'female', [number, number, number]>;
  /** How much of the model to show beside it, side to side, in metres around that middle. Left out, all of its width shows. */
  across?: number;
  /** The CT beside it is of the same person. */
  sameAsCt?: true;
}

type MriScans = Partial<Record<ViewScope, MriScan>>;

const PELVIS = [
  'Urinary bladder', 'Prostate', 'Uterus', 'Vagina', 'Sigmoid colon and rectum', ...both('ovary'), 'Sacrum', 'Coccyx', ...both('hip bone'), ...both('femur'),
  ...both('obturator internus'), 'Levator ani', ...both('seminal vesicle'), 'Urethra', 'Mesorectum', ...both('piriformis muscle'), ...both('gluteus maximus muscle'), ...both('iliopsoas'),
  ...both('common and external iliac artery'), ...both('common and external iliac vein'), ...both('internal iliac artery and anterior division'), ...both('sciatic nerve'), 'Corpora cavernosa', 'Corpus spongiosum',
  ...both('ureter'), ...both('ductus deferens'), ...both('gluteus medius muscle'), ...both('gluteus minimus muscle'), ...both('obturator externus'),
  ...both('internal pudendal artery'), ...both('superior gluteal artery'), ...both('inferior gluteal artery'), ...both('S1 nerve root'), ...both('S2 nerve root'), ...both('ischio-anal fossa'), 'Vertebra L5',
];

/** One knee, shown beside both bodies. */
const KNEE = (side: string) => [
  'femur', 'tibia', 'patella', 'fibula', 'anterior cruciate ligament', 'posterior cruciate ligament', 'medial meniscus', 'lateral meniscus',
  'tibial collateral ligament', 'fibular collateral ligament',
  'femoral cartilage', 'tibial cartilage', 'patellar cartilage', 'patellar ligament', 'quadriceps tendon', 'infrapatellar fat pad',
  'gastrocnemius medial head', 'gastrocnemius lateral head', 'popliteus', 'soleus', 'vastus medialis', 'vastus lateralis and intermedius',
  'semimembranosus', 'biceps femoris short head', 'biceps femoris long head', 'sartorius', 'popliteal artery', 'popliteal vein',
  'tibial nerve', 'common fibular nerve', 'semitendinosus',
  'plantaris', 'tibialis anterior', 'tibialis posterior', 'extensor digitorum longus', 'fibularis longus', 'gracilis',
].map((name) => `${side} ${name}`);
const [RIGHT_KNEE, LEFT_KNEE] = [KNEE('Right'), KNEE('Left')];

const LUNGS = [...['Superior', 'Middle', 'Inferior'].map((lobe) => `${lobe} lobe of right lung`), 'Superior lobe of left lung', 'Inferior lobe of left lung'];
const THORAX = [
  'Heart', 'Aorta', 'Pulmonary trunk', 'Superior vena cava', 'Brachiocephalic trunk', ...both('common carotid artery'), ...both('subclavian artery'), ...both('brachiocephalic vein'),
  'Trachea and main bronchi', 'Oesophagus', 'Pulmonary veins', ...LUNGS, 'Inferior vena cava', 'Sternum', 'Spinal canal', 'Liver', 'Spleen', 'Stomach',
  ...both('pectoralis major'), ...both('pectoralis minor'), ...both('serratus anterior'), ...both('latissimus dorsi and teres major'), ...both('trapezius'), ...both('rhomboid muscles'),
  ...both('subscapularis'), ...both('infraspinatus and teres minor'), ...both('deep back muscles'), ...both('scapula'), ...both('clavicle'), ...both('humerus'),
];
/** Shared by the man and the woman, so each lacks a few. */
const ABDOMEN = [
  'Liver', 'Spleen', 'Pancreas', ...both('kidney'), 'Aorta', 'Inferior vena cava', 'Stomach', 'Gallbladder', 'Duodenum',
  'Urinary bladder', 'Rectum', 'Prostate', 'Uterus', 'Seminal vesicles', ...both('ovary'), 'Vagina', 'Caecum and colon', 'Small bowel',
  'Superior mesenteric artery', 'Portal and splenic veins', 'Left renal vein', ...both('suprarenal gland'),
  ...both('iliac artery'), ...both('iliac vein'), 'Sacrum', 'Spinal canal', ...both('iliopsoas'), ...both('quadratus lumborum'), ...both('rectus abdominis'), ...both('lateral abdominal wall muscles'),
  ...both('deep back muscles'), ...both('hip bone'), ...both('femur'), ...both('gluteus maximus muscle'), ...both('gluteus medius muscle'), ...both('gluteus minimus muscle'),
  ...both('piriformis muscle'), ...both('obturator internus'), 'Heart',
];
/** Chest to hips of one person, shown in two regions. */
const trunk = (source: string, title: string, sameAsCt?: true): MriScans => {
  const scan = { source, title, outlinedBy: 'software', perRegion: true, sameAsCt } as const;
  return { thorax: { ...scan, names: THORAX }, 'abdomen-pelvis': { ...scan, names: ABDOMEN } };
};

const HIP = (side: string) => [
  'femur', 'hip bone', 'hip joint cartilage', 'ligament of head of femur', 'hip joint capsule and labrum', 'iliopsoas', 'obturator internus',
  'gluteus minimus muscle', 'gluteus medius muscle', 'gluteus maximus muscle', 'piriformis muscle', 'external iliac artery', 'external iliac vein',
].map((name) => `${side} ${name}`);
/** The left hip of one person. The right one is the same hip mirrored, as that person's own is cut off on the scan. */
const hipCloseUp = (side: 'left' | 'right'): MriScan => ({
  source: `pelvis-7t-hip-${side}`,
  title: `Left hip of another person${side === 'left' ? '' : ', mirrored'}`,
  outlinedBy: 'software',
  buttons: ['Joint close-up', 'Whole hip and thigh'],
  names: HIP(side === 'left' ? 'Left' : 'Right'),
  up: { male: [0.8397, 0.9219], female: [0.8098, 0.892] },
  joint: { male: [0.084, 0.861, -0.005], female: [0.104, 0.831, 0.001] },
});

const LEG = [
  'femur', 'hip bone', 'iliopsoas', 'gluteus maximus muscle', 'gluteus medius muscle', 'gluteus minimus muscle', 'tensor fasciae latae', 'sartorius', 'rectus femoris',
  'vastus lateralis', 'vastus intermedius', 'vastus medialis', 'pectineus', 'adductor longus', 'adductor brevis', 'adductor magnus', 'gracilis',
  'biceps femoris', 'semitendinosus', 'semimembranosus', 'femoral artery', 'femoral vein', 'femoral artery and vein', 'sciatic nerve', 'deep femoral artery',
  'obturator internus', 'obturator externus', 'quadratus femoris', 'piriformis muscle', 'iliac artery', 'iliac vein',
];
/** Hips and thighs of one person. */
const legs = (source: string, title: string, heights: [number, number], sameAsCt?: true): MriScans => {
  const scan = { source, title, outlinedBy: 'software', perSide: true, sameAsCt } as const;
  // Each is shown beside one body only
  const up = { male: heights, female: heights };
  const middle = ['Sacrum', 'Urinary bladder', 'Rectum'];
  return {
    // Two joints side by side would be small, so its close-up is of the left one, which is not mirrored
    'lower-limbs': { ...scan, up, names: [...LEG.flatMap(both), ...middle], closeUp: hipCloseUp('left') },
    'right-lower-limb': { ...scan, up, names: [...LEG.map((name) => `Right ${name}`), ...middle], closeUp: hipCloseUp('right') },
    'left-lower-limb': { ...scan, up, names: [...LEG.map((name) => `Left ${name}`), ...middle], closeUp: hipCloseUp('left') },
  };
};

/** Vertebrae are left out: each has its level written on it. */
const SPINE = ['Spinal cord', 'Cauda equina', 'Dural sac', 'Sacrum', 'Coccyx'];

const NECK_ROOTS = ['C2', 'C3', 'C4', 'C5', 'C6', 'C7', 'C8'].flatMap((level) => both(`${level} nerve root`));
const NECK_BONES = ['Atlas (C1)', 'Axis (C2)', ...['C3', 'C4', 'C5', 'C6', 'C7', 'T1'].map((level) => `Vertebra ${level}`)];
const NECK_DISCS = ['C2/C3', 'C3/C4', 'C4/C5', 'C5/C6', 'C6/C7', 'C7/T1'].map((level) => `Disc ${level}`);
const NECK_MUSCLES = [
  ...both('sternocleidomastoid'), ...both('longus colli and longus capitis'), ...both('scalenus anterior'), ...both('scalenus medius and posterior'), ...both('levator scapulae'),
  ...both('trapezius'), ...both('splenius muscles'), ...both('semispinalis capitis'), ...both('semispinalis cervicis and multifidus'),
  ...both('obliquus capitis inferior'), ...both('obliquus capitis superior'), ...both('rectus capitis posterior muscles'), ...both('infrahyoid muscles'),
];
const HEAD_NECK = [
  'Spinal cord', 'Pituitary gland', ...both('eyeball'), ...both('optic nerve'), 'Thyroid gland', ...both('common carotid artery'), ...both('internal carotid artery'), ...both('external carotid artery'),
  ...both('internal jugular vein'), ...both('vertebral artery'), 'Tongue', 'Pharynx', 'Air in the larynx', 'Trachea', 'Oesophagus', ...both('parotid gland'), ...both('submandibular gland'),
  ...both('medial rectus'), ...both('lateral rectus'), ...both('superior rectus'), ...both('inferior rectus'), 'Mandible', ...both('masseter'), ...both('temporalis'), ...both('medial pterygoid'), ...both('lateral pterygoid'),
  ...both('maxillary sinus'), 'Sphenoidal sinus', ...both('inferior nasal concha'), 'Soft palate', ...both('palatine tonsil'), 'Epiglottis', ...both('vocal fold'), 'Hyoid bone', 'Thyroid cartilage', 'Cricoid cartilage',
  ...NECK_BONES, ...NECK_DISCS, ...NECK_MUSCLES, 'Floor of mouth muscles', ...both('digastric anterior belly'), ...NECK_ROOTS, 'Cerebrum', 'Cerebellum', 'Brainstem',
];
/** The neck of the person on the head and neck MRI, cut out and matched to the vertebrae. The whole spine is sharp from the side only. */
const NECK_CLOSE_UP: MriScan = {
  source: 'harvard-t1-neck',
  title: 'Neck of another person (T1)',
  outlinedBy: 'software',
  buttons: ['Neck close-up', 'Whole spine'],
  names: ['Spinal cord', ...NECK_BONES, ...NECK_DISCS, ...NECK_ROOTS, ...both('vertebral artery'), ...both('internal carotid artery'), ...both('internal jugular vein'), ...NECK_MUSCLES],
  up: { male: [1.4395, 1.563], female: [1.3828, 1.5063] },
  joint: { male: [0, 1.484, -0.009], female: [0.005, 1.427, -0.011] },
  across: 0.18,
};

/**
 * Regions with an MRI beside the CT, for each body. To add one, put its files in public/mri, add it here, and credit it
 * in CreditsModal.tsx and LICENSES/CREDITS.md. scripts/mri_scans.test.ts checks the files of every entry.
 */
const SHARED: MriScans = {
  brain: {
    source: 'human-phantom-brain',
    title: 'Real MRI (T1), healthy man',
    outlinedBy: 'software',
    names: [
      'Corpus callosum', ...both('lateral ventricle'), ...both('thalamus'), ...both('caudate nucleus'), ...both('putamen'), ...both('globus pallidus'),
      'Third ventricle', 'Fourth ventricle', 'Midbrain', 'Pons', 'Medulla oblongata', ...both('hippocampus'), ...both('amygdala'), ...both('cerebellar hemisphere'),
      ...both('precentral gyrus'), ...both('central sulcus'), ...both('postcentral gyrus'), ...both('superior temporal gyrus'), ...both('middle frontal gyrus'),
      ...both('superior frontal gyrus'), ...both('precuneus'), ...both('cuneus'), ...both('lingual gyrus'), ...both('calcarine sulcus'),
    ],
  },
  'head-neck': {
    source: 'harvard-t1-head-neck',
    title: 'Real MRI (T1), healthy volunteer',
    outlinedBy: 'software',
    names: HEAD_NECK,
    up: { male: [1.4374, 1.7007], female: [1.3834, 1.6467] },
  },
  'left-knee': {
    source: 'stanford-qdess-knee-left',
    title: 'Real MRI, healthy volunteer',
    outlinedBy: 'software',
    names: LEFT_KNEE,
    up: { male: [0.350, 0.509], female: [0.348, 0.510] },
  },
  'right-knee': {
    source: 'stanford-qdess-knee',
    title: 'Real MRI, healthy volunteer',
    outlinedBy: 'software',
    names: RIGHT_KNEE,
    up: { male: [0.354, 0.513], female: [0.353, 0.516] },
  },
  'both-knees': {
    source: 'stanford-qdess-knees',
    joins: ['stanford-qdess-knee', 'stanford-qdess-knee-left'],
    title: 'Real MRI, healthy volunteer',
    outlinedBy: 'software',
    names: RIGHT_KNEE.flatMap((name, i) => [name, LEFT_KNEE[i]]),
    // The stretch both scans cover
    up: { male: [0.354, 0.509], female: [0.353, 0.510] },
  },
};

export const MRI_BY_BODY: Record<'male' | 'female', MriScans> = {
  male: {
    ...SHARED,
    ...trunk('depict-044-male', 'Real MRI (T1, fat dark), healthy man', true),
    ...legs('depict-044-male-legs', 'Real MRI (T1, fat dark), healthy man', [0.633, 1.0133], true),
    'pelvis-perineum': { source: 'pelvic-atlas-male', title: 'Real MRI (T2), healthy man', outlinedBy: 'software and doctors', names: PELVIS },
    'back-spine': { source: 'fudan-spine-male', title: 'Real MRI (T2), healthy man', outlinedBy: 'software', names: SPINE, only: 'sagittal', closeUp: NECK_CLOSE_UP },
  },
  female: {
    ...SHARED,
    ...trunk('depict-002-female', 'Real MRI (T1, fat dark), healthy woman'),
    ...legs('depict-002-female-legs', 'Real MRI (T1, fat dark), healthy woman', [0.6044, 0.9825]),
    'pelvis-perineum': { source: 'pelvic-atlas-female', title: 'Real MRI (T2), healthy woman', outlinedBy: 'software and doctors', names: PELVIS },
    'back-spine': { source: 'fudan-spine-female', title: 'Real MRI (T2), healthy woman', outlinedBy: 'software', names: SPINE, only: 'sagittal', closeUp: NECK_CLOSE_UP },
  },
};
export const MRI_SCANS = MRI_BY_BODY[IS_FEMALE ? 'female' : 'male'];

const ALL = Object.values(MRI_SCANS).flatMap((scan) => (scan.closeUp ? [scan, scan.closeUp] : [scan]));
const SOURCES = new Set(ALL.map((scan) => scan.source));
export const isMriSource = (source: string) => SOURCES.has(source);
const JOINED = new Map(ALL.flatMap((scan) => (scan.joins ? [[scan.source, scan.joins] as const] : [])));
export const getJoinedSources = (source: string) => JOINED.get(source);

/** Which scan of a region is wanted: the CT, its MRI, or the MRI's close-up of the joint. */
export type MriChoice = boolean | 'close-up';
export function getMri(scope: ViewScope, choice: MriChoice): MriScan | undefined {
  const scan = choice ? MRI_SCANS[scope] : undefined;
  return choice === 'close-up' ? scan?.closeUp ?? scan : scan;
}

/** Where to move a slice that misses the close-up so that it cuts through the middle, or null when it already shows it. */
export function findJoint(scope: ViewScope, axis: SliceAxis, position: number): number | null {
  const body = IS_FEMALE ? 'female' : 'male';
  const closeUp = MRI_SCANS[scope]?.closeUp;
  const joint = closeUp?.joint?.[body];
  if (!joint) return null;
  const middle = joint[axis === 'sagittal' ? 0 : axis === 'axial' ? 1 : 2];
  const [low, high] = closeUp!.up![body];
  // Any height on it will do, short of its last few slices
  if (axis === 'axial') return position > low + 0.005 && position < high - 0.005 ? null : middle;
  const at = axis === 'sagittal' && getLimbView(scope)?.side === 'right' ? -middle : middle;
  return Math.abs(position - at) > 0.03 ? at : null;
}
