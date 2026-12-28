import { IS_FEMALE } from '../data/body';
import type { SliceAxis, ViewScope } from '../types/anatomy';

const both = (name: string) => [`Right ${name}`, `Left ${name}`];

export interface MriScan {
  /** Folder in public/mri, holding mri-N.webp, labels.bin and a meta file for each body it is shown beside. */
  source: string;
  /** Shown over the picture: the kind of image and who was scanned. */
  title: string;
  /** Who drew the outlines. */
  outlinedBy: string;
  /** Outlines worth naming, the most important first: a small picture has room for only some. */
  names: string[];
  /** The one direction the scan is sharp in, when its slices are too far apart to cut it any other way. */
  only?: SliceAxis;
}

type MriScans = Partial<Record<ViewScope, MriScan>>;

const PELVIS = [
  'Urinary bladder', 'Prostate', 'Uterus', 'Vagina', 'Sigmoid colon and rectum', ...both('ovary'), 'Sacrum', 'Coccyx', ...both('hip bone'), ...both('femur'),
  ...both('obturator internus'), 'Levator ani', ...both('seminal vesicle'), 'Urethra', 'Mesorectum', ...both('piriformis muscle'), ...both('gluteus maximus muscle'), ...both('iliopsoas'),
  ...both('common and external iliac artery'), ...both('common and external iliac vein'), ...both('internal iliac artery and anterior division'), ...both('sciatic nerve'), 'Corpora cavernosa', 'Corpus spongiosum',
  ...both('ureter'), ...both('ductus deferens'), ...both('gluteus medius muscle'), ...both('gluteus minimus muscle'), ...both('obturator externus'),
  ...both('internal pudendal artery'), ...both('superior gluteal artery'), ...both('inferior gluteal artery'), ...both('S1 nerve root'), ...both('S2 nerve root'), ...both('ischio-anal fossa'), 'Vertebra L5',
];

const SPINE = [
  'Spinal cord', 'Cauda equina', 'Sacrum', 'Coccyx', 'Axis (C2)', 'Atlas (C1)', 'Vertebra L5', 'Vertebra L1', 'Vertebra T12', 'Vertebra T1', 'Vertebra C7', 'Disc L5/S1', 'Disc L4/L5', 'Dural sac',
  ...['L4', 'L3', 'L2', 'T11', 'T10', 'T9', 'T8', 'T7', 'T6', 'T5', 'T4', 'T3', 'T2', 'C6', 'C5', 'C4', 'C3'].map((level) => `Vertebra ${level}`),
];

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
};

export const MRI_BY_BODY: Record<'male' | 'female', MriScans> = {
  male: {
    ...SHARED,
    'pelvis-perineum': { source: 'pelvic-atlas-male', title: 'Real MRI (T2), healthy man', outlinedBy: 'software and doctors', names: PELVIS },
    'back-spine': { source: 'fudan-spine-male', title: 'Real MRI (T2), healthy man', outlinedBy: 'software', names: SPINE, only: 'sagittal' },
  },
  female: {
    ...SHARED,
    'pelvis-perineum': { source: 'pelvic-atlas-female', title: 'Real MRI (T2), healthy woman', outlinedBy: 'software and doctors', names: PELVIS },
  },
};
export const MRI_SCANS = MRI_BY_BODY[IS_FEMALE ? 'female' : 'male'];

const SOURCES = new Set(Object.values(MRI_SCANS).map((scan) => scan.source));
export const isMriSource = (source: string) => SOURCES.has(source);
