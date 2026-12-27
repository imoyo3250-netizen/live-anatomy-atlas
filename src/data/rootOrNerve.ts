import type { LimbView } from './limbSkin';

/** "Root or nerve?" cases. Each finding comes from the root and nerve entries of the limb's nerve map. */
export interface RootOrNerveCase {
  id: string;
  findings: string[];
  /** Injury ids on the limb's nerve map: roots and nerves mixed. */
  options: [string, string, string];
  answer: string;
  why: string;
  /** The side that shows the difference best. Front if left out. */
  view?: LimbView;
  status: 'draft' | 'reviewed';
}

/** Medically checked by a doctor, 27 December 2026. */
export const ARM_CASES: RootOrNerveCase[] = [
  {
    id: 'ron-c6',
    findings: ['Numb thumb and outer forearm', 'Weak wrist extension', 'Weaker biceps and supinator jerks'],
    options: ['median-nerve', 'root-c6', 'musculocutaneous-nerve'],
    answer: 'root-c6',
    why: 'C6 takes in both the thumb and the outer forearm. The median nerve leaves the forearm skin alone, and the musculocutaneous nerve leaves the thumb alone.',
    status: 'reviewed',
  },
  {
    id: 'ron-median',
    findings: ['Numb palm side of the thumb, index, middle and half of the ring finger', 'Forearm skin normal', 'Wasted thenar muscles'],
    options: ['root-c6', 'root-c7', 'median-nerve'],
    answer: 'median-nerve',
    why: 'A line down the middle of the ring finger means a nerve, not a root. Normal forearm skin also points away from C6 and C7.',
    status: 'reviewed',
  },
  {
    id: 'ron-c7',
    findings: ['Numb index, middle and ring fingers, front and back', 'Weak elbow extension', 'Weaker triceps jerk'],
    options: ['root-c7', 'median-nerve', 'radial-nerve'],
    answer: 'root-c7',
    why: 'The numb skin is on both sides of the hand, so no single nerve fits. A radial nerve cut at the spiral groove usually spares triceps.',
    status: 'reviewed',
  },
  {
    id: 'ron-radial',
    findings: ['Numb first web space on the back of the hand', 'Wrist drop', 'Elbow extension normal'],
    options: ['root-c7', 'posterior-interosseous-nerve', 'radial-nerve'],
    answer: 'radial-nerve',
    view: 'back',
    why: 'A cut at the spiral groove spares triceps. C7 would weaken elbow extension, and the posterior interosseous nerve causes no numb skin.',
    status: 'reviewed',
  },
  {
    id: 'ron-ulnar',
    findings: ['Numb little finger and half of the ring finger, front and back', 'Forearm skin normal', 'Positive Froment sign'],
    options: ['ulnar-nerve', 'root-c8', 'root-t1'],
    answer: 'ulnar-nerve',
    why: 'The numbness stops at the wrist and splits the ring finger, so it is the ulnar nerve. C8 and T1 would also take in forearm skin.',
    status: 'reviewed',
  },
  {
    id: 'ron-c8',
    findings: ['Numb little finger and inner side of the back of the forearm', 'Weak flexion of all the fingertips', 'Weaker finger jerk'],
    options: ['ulnar-nerve', 'median-nerve', 'root-c8'],
    answer: 'root-c8',
    why: 'The ulnar nerve does not supply forearm skin, and it bends only the ring and little fingertips. C8 covers all of it.',
    status: 'reviewed',
  },
  {
    id: 'ron-axillary',
    findings: ['Shoulder dislocation', 'Numb patch over the lower deltoid', 'Weak shoulder abduction, biceps jerk normal'],
    options: ['axillary-nerve', 'root-c5', 'suprascapular-nerve'],
    answer: 'axillary-nerve',
    why: 'A small patch over the deltoid after a dislocation is the axillary nerve. C5 would numb more of the outer arm and weaken the biceps jerk.',
    status: 'reviewed',
  },
  {
    id: 'ron-t1',
    findings: ['Numb inner forearm and lower inner arm', 'Skin of the hand normal', 'Weak little finger abduction'],
    options: ['ulnar-nerve', 'root-t1', 'root-c8'],
    answer: 'root-t1',
    why: 'T1 stops above the hand. The ulnar nerve and C8 would both make the little finger numb.',
    status: 'reviewed',
  },
];

/** Medically checked by a doctor, 27 December 2026. */
export const LEG_CASES: RootOrNerveCase[] = [
  {
    id: 'ron-l5',
    findings: ['Numb outer lower leg, top of the foot and big toe', 'Weak big toe extension', 'Weak hip abduction'],
    options: ['common-fibular-nerve', 'root-l5', 'superior-gluteal-nerve'],
    answer: 'root-l5',
    why: 'Hip abduction is weak as well, so the damage is higher than the common fibular nerve. The superior gluteal nerve alone makes no skin numb.',
    status: 'reviewed',
  },
  {
    id: 'ron-fibular',
    findings: ['Fracture of the neck of the fibula', 'Foot drop with weak eversion', 'Numb top of the foot, first web space included, with normal hip abduction'],
    options: ['deep-fibular-nerve', 'root-l5', 'common-fibular-nerve'],
    answer: 'common-fibular-nerve',
    why: 'Weak eversion and a numb top of the foot rule out the deep fibular nerve alone. Normal hip abduction points away from L5.',
    status: 'reviewed',
  },
  {
    id: 'ron-s1',
    findings: ['Numb outer foot, little toe and heel', 'Skin under the big toe normal', 'Weaker ankle jerk'],
    options: ['root-s1', 'tibial-nerve', 'common-fibular-nerve'],
    answer: 'root-s1',
    view: 'sole',
    why: 'The tibial nerve would make the whole sole numb, big toe side included. The common fibular nerve leaves the ankle jerk normal.',
    status: 'reviewed',
  },
  {
    id: 'ron-tibial',
    findings: ['Numb whole sole, big toe side included', 'Top of the foot normal', 'Cannot stand on tiptoes, absent ankle jerk'],
    options: ['root-s1', 'root-l5', 'tibial-nerve'],
    answer: 'tibial-nerve',
    view: 'sole',
    why: 'The whole sole is one nerve but two roots: L5 has the big toe side and S1 the rest. L5 would also make the top of the foot numb.',
    status: 'reviewed',
  },
  {
    id: 'ron-l4',
    findings: ['Numb inner lower leg, down to the inner ankle', 'Weak foot inversion', 'Weaker knee jerk'],
    options: ['saphenous-nerve', 'root-l4', 'femoral-nerve'],
    answer: 'root-l4',
    why: 'The saphenous nerve only supplies skin, so strength and jerks stay normal. The femoral nerve would make the front of the thigh numb too, and does not move the foot.',
    status: 'reviewed',
  },
  {
    id: 'ron-femoral',
    findings: ['Numb front of the thigh and inner lower leg', 'Cannot straighten the knee', 'Absent knee jerk'],
    options: ['femoral-nerve', 'root-l3', 'root-l4'],
    answer: 'femoral-nerve',
    why: 'The numb skin runs from the thigh to the foot. L3 stops at the knee and L4 starts below it, so one root cannot explain it.',
    status: 'reviewed',
  },
  {
    id: 'ron-lfcn',
    findings: ['Burning and numbness over the outer thigh', 'Hip flexion normal', 'Knee jerk normal'],
    options: ['root-l2', 'femoral-nerve', 'lateral-femoral-cutaneous-nerve'],
    answer: 'lateral-femoral-cutaneous-nerve',
    why: 'The lateral femoral cutaneous nerve only supplies skin. L2 would weaken hip flexion, and the femoral nerve would weaken the knee and its jerk.',
    status: 'reviewed',
  },
  {
    id: 'ron-l3',
    findings: ['Numb lower front of the thigh and knee', 'Lower leg skin normal', 'Weak knee extension, weaker knee jerk'],
    options: ['femoral-nerve', 'obturator-nerve', 'root-l3'],
    answer: 'root-l3',
    why: 'The femoral nerve would also make the inner lower leg numb, through the saphenous nerve. The obturator nerve weakens hip adduction, not the knee.',
    status: 'reviewed',
  },
];
