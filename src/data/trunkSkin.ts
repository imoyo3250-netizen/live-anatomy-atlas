import TRUNK from './generated/trunk-skin.json';
import type { LimbSkin, SkinArea, ViewShapes } from './limbSkin';

/**
 * The skin chart of the head, neck and trunk, by root only: there the nerves run in the same bands as
 * the roots. The shapes are drawn by scripts/make_trunk_skin_chart.py.
 * Areas and wording medically checked by a doctor, 27 December 2026.
 */
const area = (id: string, skin: string, color: string, label: SkinArea['label'], short = id): SkinArea => ({
  id,
  name: /^[CTLS]\d$/.test(id) ? `${id} root` : id,
  short,
  skin,
  color,
  label,
});

const BAND_COLORS = ['#D3A5BC', '#E9B872', '#8DB48E', '#D9705F', '#6FA3BF', '#D6C04F', '#A08CC0', '#CF8A6B', '#9DB8B0'];
const BANDS = [
  'Upper chest, just below C4, and the armpit.',
  'Chest, between the armpit and the nipple.',
  'Level of the nipple.',
  'Just below the nipple.',
  'Level of the xiphoid process.',
  'Upper abdomen, just below the xiphoid process.',
  'Halfway between the xiphoid process and the umbilicus.',
  'Just above the umbilicus.',
  'Level of the umbilicus.',
  'Between the umbilicus and the groin.',
  'Lowest part of the abdomen, just above the groin.',
];

const ROOT_AREAS: SkinArea[] = [
  { ...area('face', 'Supplied by a cranial nerve, not a spinal root.', '#EFEADF', { front: [108, 54] }, 'CN V'), name: 'Face, trigeminal nerve (CN V)' },
  area('C2', 'Back of the head, and under the jaw.', '#A08CC0', { back: [108, 50], front: [108, 104] }),
  area('C3', 'Neck.', '#8DB48E', { back: [108, 112], front: [108, 126] }),
  area('C4', 'Top of the shoulders and upper chest.', '#D9D2C3', { back: [108, 149], front: [108, 156] }),
  area('C5', 'Outer side of the upper arm. The rest is on the arm’s chart.', '#E9B872', { back: [181, 194], front: [181, 194] }),
  ...BANDS.map((skin, i) => area(`T${i + 2}`, skin, BAND_COLORS[i % 9], { back: [108, 174 + 16.5 * i], front: [108, 181 + 20 * i] })),
  area('L1', 'Groin, and a band round the lower back.', '#C9BFA6', { back: [108, 355.5], front: [108, 408] }),
  area('L2', 'Upper front and outer side of the thigh, and a band across the lower back.', '#E9B872', { back: [108, 372], front: [150, 460] }),
  area('L3', 'Band across the lower back. The rest is on the leg’s chart.', '#D3A5BC', { back: [108, 388.5] }),
  area('S2', 'Outer ring of the saddle area, and the back of the thigh.', '#A08CC0', { back: [158, 464], saddle: [44, 100] }),
  area('S3', 'Inner buttock and the ring inside S2. Genital skin is shown as S3, but S2 to S4 share it.', '#D6C04F', { back: [137, 424], front: [108, 438], saddle: [150, 100] }),
  area('S4', 'Ring around the anus, outside S5.', '#D9705F', { saddle: [83, 100] }),
  area('S5', 'Skin right around the anus.', '#6FA3BF', { saddle: [108, 100] }),
  { ...area('S4-5', 'Skin around the anus.', '#D9705F', { back: [108, 440] }), name: 'S4 and S5 roots' },
];

const SADDLE = {
  by: 'root' as const,
  areas: ['S2', 'S3', 'S4', 'S5', 'S4-5'],
  note: 'The cauda equina also carries S5, so the skin right around the anus is lit too.',
};
const BODY_VIEW = '16 8 184 480';

export const TRUNK_SKIN: LimbSkin = {
  title: 'head, neck and trunk',
  views: [
    { id: 'back', name: 'Back', viewBox: BODY_VIEW },
    { id: 'front', name: 'Front', viewBox: BODY_VIEW },
    { id: 'saddle', name: 'Saddle area', viewBox: '16 26 184 148' },
  ],
  shapes: TRUNK as Record<'front' | 'back' | 'saddle', ViewShapes>,
  roots: ROOT_AREAS,
  nerves: [],
  numb: {
    'intercostal-nerves': {
      by: 'root',
      areas: ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'T8', 'T9', 'T10', 'T11'],
      note: 'T1 supplies the arm, so it is on the arm’s chart.',
    },
    'trigeminal-nerve': { by: 'root', areas: ['face'] },
    'cauda-equina': SADDLE,
    'spine-cauda-equina': SADDLE,
  },
  hint: 'Tap a patch of skin to see its root and landmark.',
  outside: '',
  compareNerves: [],
  firstPair: { root: '', nerve: '' },
  cases: [],
  about:
    'Areas follow the whole-body map in a lecture based on Moore. On the trunk the nerves run in the same bands as the roots. Skin areas overlap and vary between people, so the borders are approximate.',
  sources:
    'Moore, Clinically Oriented Anatomy, dermatomes of the whole body (University of Basrah lecture based on it, slide 10); Dermatomes, Kenhub; Dermatome (anatomy), Wikipedia',
  checked: true,
};

/** The same chart under the cranial nerves, where a tap on the face opens the trigeminal nerve. */
export const HEAD_NECK_SKIN: LimbSkin = {
  ...TRUNK_SKIN,
  roots: ROOT_AREAS.map((a) => (a.id === 'face' ? { ...a, lesionId: 'trigeminal-nerve' } : a)),
};
