import LEG from './generated/leg-skin.json';
import type { LimbSkin, NumbSkin, SkinArea, ViewShapes } from './limbSkin';
import { LEG_CASES } from './rootOrNerve';

/**
 * The leg's skin chart. The root areas follow exam teaching (the simpler of the two maps in the Moore-based
 * lecture). The shapes are drawn by scripts/make_leg_skin_chart.py.
 * Areas and notes medically checked by a doctor, 27 December 2026.
 */
const ROOT_AREAS: SkinArea[] = [
  { id: 'L1', name: 'L1 root', short: 'L1', skin: 'Groin, just below the inguinal ligament.', color: '#C9BFA6', label: { front: [84, 89] } },
  { id: 'L2', name: 'L2 root', short: 'L2', skin: 'Upper front and outer side of the thigh.', color: '#E9B872', lesionId: 'root-l2', label: { front: [125, 145], back: [59, 150] } },
  { id: 'L3', name: 'L3 root', short: 'L3', skin: 'Lower front of the thigh, and the knee.', color: '#D3A5BC', lesionId: 'root-l3', label: { front: [110, 250], back: [134, 250] } },
  { id: 'L4', name: 'L4 root', short: 'L4', skin: 'Inner side of the lower leg, down to the inner ankle.', color: '#8DB48E', lesionId: 'root-l4', label: { front: [100, 370], back: [122, 390] } },
  { id: 'L5', name: 'L5 root', short: 'L5', skin: 'Outer side of the lower leg, top of the foot, and the big toe.', color: '#D9705F', lesionId: 'root-l5', label: { front: [130, 370], back: [75, 370], sole: [90, 170] } },
  { id: 'S1', name: 'S1 root', short: 'S1', skin: 'Outer side of the foot, little toe, heel and most of the sole.', color: '#6FA3BF', lesionId: 'root-s1', label: { front: [153, 490], back: [102, 494], sole: [108, 240] } },
  { id: 'S2', name: 'S2 root', short: 'S2', skin: 'Back of the thigh and calf.', color: '#A08CC0', label: { back: [98, 250] } },
  { id: 'S3', name: 'S3 root', short: 'S3', skin: 'Buttock.', color: '#D6C04F', label: { back: [126, 92] } },
];

const NERVE_AREAS: SkinArea[] = [
  { id: 'inguinal', name: 'Ilioinguinal and genitofemoral nerves', short: 'Groin', skin: 'Groin and upper inner thigh.', color: '#D9D2C3', label: { front: [84, 90] } },
  { id: 'lfcn', name: 'Lateral femoral cutaneous nerve', short: 'LFCN', skin: 'Outer side of the thigh, down to the knee.', color: '#E3A857', lesionId: 'lateral-femoral-cutaneous-nerve', label: { front: [147, 130], back: [62, 180] } },
  { id: 'femoral', name: 'Femoral nerve, anterior cutaneous branches', short: 'Femoral', skin: 'Front of the thigh and knee.', color: '#D3A5BC', lesionId: 'femoral-nerve', label: { front: [108, 180] } },
  { id: 'obturator', name: 'Obturator nerve', short: 'Obturator', skin: 'Patch on the lower inner thigh.', color: '#D6C04F', lesionId: 'obturator-nerve', label: { front: [83, 226], back: [136, 222] } },
  { id: 'saphenous', name: 'Saphenous nerve', short: 'Saphenous', skin: 'Inner side of the lower leg and foot.', color: '#A08CC0', lesionId: 'saphenous-nerve', label: { front: [92, 372], back: [124, 372] } },
  { id: 'lat-sural', name: 'Common fibular nerve, lateral sural branch', short: 'Com. fib.', skin: 'Upper outer side of the lower leg.', color: '#CF8A6B', lesionId: 'common-fibular-nerve', label: { front: [131, 340], back: [78, 340] } },
  { id: 'sup-fib', name: 'Superficial fibular nerve', short: 'Sup. fib.', skin: 'Lower outer shin and top of the foot, except the first web space.', color: '#8DB48E', lesionId: 'superficial-fibular-nerve', label: { front: [124, 430] } },
  { id: 'deep-fib', name: 'Deep fibular nerve', short: 'Deep fib.', skin: 'First web space, between the big and second toes.', color: '#C53644', lesionId: 'deep-fibular-nerve', label: { front: [110, 570] } },
  { id: 'sural', name: 'Sural nerve (from the tibial and common fibular nerves)', short: 'Sural', skin: 'Lower outer calf and outer border of the foot.', color: '#B9A488', label: { front: [156, 500], back: [87, 430], sole: [142, 212] } },
  { id: 'cluneal', name: 'Cluneal nerves', short: 'Cluneal', skin: 'Buttock.', color: '#D9D2C3', label: { back: [112, 62] } },
  { id: 'pcn', name: 'Posterior cutaneous nerve of thigh', short: 'Post. thigh', skin: 'Back of the thigh and knee.', color: '#9DB8B0', label: { back: [104, 190] } },
  { id: 'tibial', name: 'Tibial nerve, calcaneal branches', short: 'Tibial', skin: 'Heel.', color: '#6FA3BF', lesionId: 'tibial-nerve', label: { back: [106, 498] } },
  { id: 'tibial-heel', name: 'Tibial nerve, calcaneal branches', short: 'Tibial', skin: 'Heel.', color: '#6FA3BF', lesionId: 'tibial-nerve', label: { sole: [106, 288] } },
  { id: 'med-plantar', name: 'Tibial nerve, medial plantar branch', short: 'Med. plantar', skin: 'Inner sole, and the big toe to half of the fourth toe.', color: '#6FA3BF', lesionId: 'tibial-nerve', label: { sole: [94, 184] } },
  { id: 'lat-plantar', name: 'Tibial nerve, lateral plantar branch', short: 'Lat. plantar', skin: 'Outer sole, half of the fourth toe and the little toe.', color: '#5F8FB0', lesionId: 'tibial-nerve', label: { sole: [118, 236] } },
];

const TOE_NOTE = 'Textbooks differ on the big toe. This chart gives it to L5; others test L4 on its inner side.';
const SOLE = ['tibial', 'tibial-heel', 'med-plantar', 'lat-plantar'];

const NUMB: Record<string, NumbSkin> = {
  'femoral-nerve': { by: 'nerve', areas: ['femoral', 'saphenous'] },
  'obturator-nerve': { by: 'nerve', areas: ['obturator'] },
  'lateral-femoral-cutaneous-nerve': { by: 'nerve', areas: ['lfcn'] },
  'saphenous-nerve': { by: 'nerve', areas: ['saphenous'] },
  'superior-gluteal-nerve': { by: 'nerve', areas: [] },
  'sciatic-nerve': { by: 'nerve', areas: ['lat-sural', 'sup-fib', 'deep-fib', 'sural', ...SOLE] },
  'tibial-nerve': { by: 'nerve', areas: SOLE, note: 'The outer border of the foot is the sural nerve, which gets fibres from both the tibial and common fibular nerves.' },
  'common-fibular-nerve': { by: 'nerve', areas: ['lat-sural', 'sup-fib', 'deep-fib'], note: 'In an injury at the neck of the fibula the upper patch is usually spared, because its branch leaves higher up.' },
  'deep-fibular-nerve': { by: 'nerve', areas: ['deep-fib'] },
  'superficial-fibular-nerve': { by: 'nerve', areas: ['sup-fib'] },
  ...Object.fromEntries(
    ROOT_AREAS.filter((r) => r.lesionId).map((r) => [
      r.lesionId!,
      { by: 'root', areas: [r.id], note: r.id === 'L4' || r.id === 'L5' ? TOE_NOTE : undefined } satisfies NumbSkin,
    ])
  ),
};

const LEG_VIEW = '44 2 128 574';

export const LEG_SKIN: LimbSkin = {
  title: 'left leg',
  views: [
    { id: 'back', name: 'Back', viewBox: LEG_VIEW },
    { id: 'front', name: 'Front', viewBox: LEG_VIEW },
    { id: 'sole', name: 'Sole', viewBox: '40 108 128 212' },
  ],
  shapes: LEG as Record<'front' | 'back' | 'sole', ViewShapes>,
  roots: ROOT_AREAS,
  nerves: NERVE_AREAS,
  numb: NUMB,
  outside: 'It has no entry on the map above.',
  compareNerves: ['femoral-nerve', 'obturator-nerve', 'lateral-femoral-cutaneous-nerve', 'saphenous-nerve', 'sciatic-nerve', 'tibial-nerve', 'common-fibular-nerve', 'deep-fibular-nerve', 'superficial-fibular-nerve'],
  firstPair: { root: 'root-l5', nerve: 'common-fibular-nerve' },
  cases: LEG_CASES,
  about:
    'Root areas follow the simpler of the two maps in a lecture based on Moore. Skin areas overlap and vary between people, so the borders are approximate.',
  sources:
    'Moore, Clinically Oriented Anatomy, lower limb dermatomes (University of Basrah lecture based on it, slide 35); Neural injury of the lower limb, Mustansiriyah University lecture; Lower Limb Sensation, Cutaneous Nerve Supply, TeachMeAnatomy',
  checked: true,
};
