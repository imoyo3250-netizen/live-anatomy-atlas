import ARM from './generated/arm-skin.json';
import type { LimbSkin, NumbSkin, SkinArea, ViewShapes } from './limbSkin';
import { ARM_CASES } from './rootOrNerve';

/**
 * The arm's skin chart: which root and which nerve each patch of skin belongs to.
 * The root areas follow exam teaching (Moore's Table 3.1, and Gray's Anatomy for Students for the
 * index and ring fingers). The shapes are drawn by scripts/make_arm_skin_chart.py.
 */
const MOORE_SOURCE = "Moore, Clinically Oriented Anatomy, Table 3.1 (shown in a University of Basrah lecture, slide 17)";
const GRAYS_SOURCE = "Gray's Anatomy for Students, upper limb dermatomes (shown in a University of Basrah lecture, slide 16)";
const NERVE_AREA_SOURCES =
  'The Brachial Plexus, TeachMeAnatomy; The Axillary Nerve, TeachMeAnatomy; The Radial Nerve, TeachMeAnatomy; The Musculocutaneous Nerve, TeachMeAnatomy; The Median Nerve, TeachMeAnatomy; The Ulnar Nerve, TeachMeAnatomy';

/** C4 and T2 are outside the brachial plexus, so they have no injury to open. */
const ROOT_AREAS: SkinArea[] = [
  { id: 'C4', name: 'C4 root', short: 'C4', skin: 'Top of the shoulder.', color: '#D9D2C3', label: { front: [92, 46], back: [124, 46] } },
  { id: 'C5', name: 'C5 root', short: 'C5', skin: 'Outer side of the upper arm, down to the elbow.', color: '#E9B872', lesionId: 'root-c5', label: { front: [120, 130], back: [94, 150] } },
  { id: 'C6', name: 'C6 root', short: 'C6', skin: 'Outer side of the forearm, and the thumb.', color: '#D9705F', lesionId: 'root-c6', label: { front: [124, 340], back: [82, 322] } },
  { id: 'C7', name: 'C7 root', short: 'C7', skin: 'Index, middle and ring fingers, the centre of the hand, and the middle of the back of the forearm.', color: '#8DB48E', lesionId: 'root-c7', label: { front: [116, 470], back: [98, 462] } },
  { id: 'C8', name: 'C8 root', short: 'C8', skin: 'Little finger, inner side of the hand, and inner side of the back of the forearm.', color: '#6FA3BF', lesionId: 'root-c8', label: { front: [95, 448], back: [119, 408] } },
  { id: 'T1', name: 'T1 root', short: 'T1', skin: 'Inner side of the forearm and of the lower part of the upper arm.', color: '#A08CC0', lesionId: 'root-t1', label: { front: [90, 290], back: [126, 280] } },
  { id: 'T2', name: 'T2 root', short: 'T2', skin: 'Inner side of the upper part of the arm, and the armpit.', color: '#D3A5BC', label: { front: [82, 110], back: [134, 110] } },
];

/** Areas medically checked by a doctor, 27 December 2026. */
const NERVE_AREAS: SkinArea[] = [
  { id: 'supraclavicular', name: 'Supraclavicular nerves (C3, C4)', short: 'Supraclav.', skin: 'Top of the shoulder.', color: '#D9D2C3', label: { front: [90, 46], back: [126, 46] } },
  { id: 'axillary', name: 'Axillary nerve', short: 'Axillary', skin: 'The "regimental badge" patch over the lower deltoid.', color: '#E3A857', lesionId: 'axillary-nerve', label: { front: [126, 116], back: [90, 116] } },
  { id: 'radial-arm', name: 'Radial nerve, arm and forearm branches', short: 'Radial', skin: 'Lower outer arm, back of the arm and middle of the back of the forearm.', color: '#8DB48E', lesionId: 'posterior-cord', label: { front: [128, 208], back: [104, 214] } },
  { id: 'radial-hand', name: 'Radial nerve, superficial branch', short: 'Radial', skin: 'Outer part of the back of the hand and fingers.', color: '#8DB48E', lesionId: 'radial-nerve', label: { back: [92, 454] } },
  { id: 'musculocutaneous', name: 'Musculocutaneous nerve', short: 'Musc.', skin: 'Outer side of the forearm (lateral cutaneous nerve of forearm).', color: '#CF8A6B', lesionId: 'musculocutaneous-nerve', label: { front: [124, 330], back: [81, 322] } },
  { id: 'medial-arm', name: 'Medial cutaneous nerve of arm', short: 'Med. arm', skin: 'Inner side of the arm.', color: '#D3A5BC', lesionId: 'medial-cord', label: { front: [92, 176], back: [138, 176] } },
  { id: 'medial-forearm', name: 'Medial cutaneous nerve of forearm', short: 'Med. f’arm', skin: 'Inner side of the forearm.', color: '#A08CC0', lesionId: 'medial-cord', label: { front: [91, 310], back: [126, 300] } },
  { id: 'median-digits', name: 'Median nerve', short: 'Median', skin: 'Palm side of the thumb, index and middle fingers.', color: '#6FA3BF', lesionId: 'median-nerve', label: {} },
  { id: 'median-ring', name: 'Median nerve', short: 'Median', skin: 'Palm side of the outer half of the ring finger.', color: '#6FA3BF', lesionId: 'median-nerve', label: {} },
  { id: 'median-palm', name: 'Median nerve, palmar cutaneous branch', short: 'Median', skin: 'Outer part of the palm.', color: '#6FA3BF', lesionId: 'median-nerve', label: { front: [120, 458] } },
  { id: 'median-tips', name: 'Median nerve', short: 'Median', skin: 'Fingertips of the index, middle and half of the ring finger.', color: '#6FA3BF', lesionId: 'median-nerve', label: {} },
  { id: 'ulnar-palm', name: 'Ulnar nerve', short: 'Ulnar', skin: 'Little finger, inner half of the ring finger and inner palm, palm side.', color: '#D6C04F', lesionId: 'ulnar-nerve', label: { front: [90, 440] } },
  { id: 'ulnar-dorsal', name: 'Ulnar nerve, dorsal branch', short: 'Ulnar', skin: 'Back of the little finger, half of the ring finger and inner hand.', color: '#D6C04F', lesionId: 'ulnar-nerve', label: { back: [126, 438] } },
];

const RING_NOTE =
  'Textbooks differ on the ring finger. This chart gives all of it to C7, as Moore and Gray’s do; the lower trunk entry gives its inner half to C8.';
const MEDIAN = ['median-digits', 'median-ring', 'median-palm', 'median-tips'];

/** Trunks are shown by root. */
const NUMB: Record<string, NumbSkin> = {
  'superior-trunk': { by: 'root', areas: ['C5', 'C6'] },
  'inferior-trunk': { by: 'root', areas: ['C8', 'T1'], note: RING_NOTE },
  'lateral-cord': { by: 'nerve', areas: ['musculocutaneous', 'median-digits', 'median-palm'] },
  'posterior-cord': { by: 'nerve', areas: ['axillary', 'radial-arm', 'radial-hand'] },
  'medial-cord': { by: 'nerve', areas: ['medial-arm', 'medial-forearm', 'ulnar-palm', 'ulnar-dorsal'] },
  'axillary-nerve': { by: 'nerve', areas: ['axillary'] },
  'musculocutaneous-nerve': { by: 'nerve', areas: ['musculocutaneous'] },
  'radial-nerve': { by: 'nerve', areas: ['radial-hand'], note: 'Cut at the spiral groove. The most reliable place to test is the first web space, on the back of the hand.' },
  'median-nerve': { by: 'nerve', areas: MEDIAN, note: 'In carpal tunnel syndrome the palm is spared, because its branch passes over the tunnel.' },
  'ulnar-nerve': { by: 'nerve', areas: ['ulnar-palm', 'ulnar-dorsal'], note: 'The back of the hand is numb when the cut is at the elbow, and spared when it is at the wrist (Guyon canal).' },
  'suprascapular-nerve': { by: 'nerve', areas: [] },
  'long-thoracic-nerve': { by: 'nerve', areas: [] },
  'posterior-interosseous-nerve': { by: 'nerve', areas: [] },
  'anterior-interosseous-nerve': { by: 'nerve', areas: [] },
  ...Object.fromEntries(
    ROOT_AREAS.filter((r) => r.lesionId).map((r) => [
      r.lesionId!,
      { by: 'root', areas: [r.id], note: r.id === 'C7' || r.id === 'C8' ? RING_NOTE : undefined } satisfies NumbSkin,
    ])
  ),
};

export const ARM_SKIN: LimbSkin = {
  title: 'left arm',
  views: [
    { id: 'back', name: 'Back', viewBox: '32 24 152 536' },
    { id: 'front', name: 'Front', viewBox: '32 24 152 536' },
  ],
  shapes: ARM as Record<'front' | 'back', ViewShapes>,
  roots: ROOT_AREAS,
  nerves: NERVE_AREAS,
  numb: NUMB,
  outside: 'Not part of the brachial plexus, so it has no entry on the map above.',
  compareNerves: ['axillary-nerve', 'musculocutaneous-nerve', 'radial-nerve', 'median-nerve', 'ulnar-nerve'],
  firstPair: { root: 'root-c6', nerve: 'median-nerve' },
  cases: ARM_CASES,
  about:
    'Root areas follow Moore, with the index and ring fingers as Gray’s Anatomy for Students shows them. Skin areas overlap and vary between people, so the borders are approximate.',
  sources: `${MOORE_SOURCE}; ${GRAYS_SOURCE}; ${NERVE_AREA_SOURCES}`,
  checked: true,
};
