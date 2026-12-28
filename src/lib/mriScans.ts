import type { ViewScope } from '../types/anatomy';

const both = (name: string) => [`Right ${name}`, `Left ${name}`];

export interface MriScan {
  /** Folder in public/mri, holding mri-N.webp, labels.bin, meta-male.json and meta-female.json. */
  source: string;
  /** Shown over the picture: the kind of image and who was scanned. */
  title: string;
  /** Outlines worth naming, the most important first: a small picture has room for only some. */
  names: string[];
}

/**
 * Regions with an MRI beside the CT. To add one, put its files in public/mri, add it here, and credit it
 * in CreditsModal.tsx and LICENSES/CREDITS.md. scripts/mri_scans.test.ts checks the files of every entry.
 */
export const MRI_SCANS: Partial<Record<ViewScope, MriScan>> = {
  brain: {
    source: 'human-phantom-brain',
    title: 'Real MRI (T1), healthy man',
    names: [
      'Corpus callosum', ...both('lateral ventricle'), ...both('thalamus'), ...both('caudate nucleus'), ...both('putamen'), ...both('globus pallidus'),
      'Third ventricle', 'Fourth ventricle', 'Midbrain', 'Pons', 'Medulla oblongata', ...both('hippocampus'), ...both('amygdala'), ...both('cerebellar hemisphere'),
      ...both('precentral gyrus'), ...both('central sulcus'), ...both('postcentral gyrus'), ...both('superior temporal gyrus'), ...both('middle frontal gyrus'),
      ...both('superior frontal gyrus'), ...both('precuneus'), ...both('cuneus'), ...both('lingual gyrus'), ...both('calcarine sulcus'),
    ],
  },
};

const SOURCES = new Set(Object.values(MRI_SCANS).map((scan) => scan.source));
export const isMriSource = (source: string) => SOURCES.has(source);
