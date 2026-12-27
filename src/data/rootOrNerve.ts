/** "Root or nerve?" cases. Each finding comes from the root and nerve entries of the arm's nerve map. Medically checked by a doctor, 27 December 2026. */
export interface RootOrNerveCase {
  id: string;
  findings: string[];
  /** Injury ids on the arm's nerve map: roots and nerves mixed. */
  options: [string, string, string];
  answer: string;
  why: string;
  status: 'draft' | 'reviewed';
}

export const ROOT_OR_NERVE_CASES: RootOrNerveCase[] = [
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
