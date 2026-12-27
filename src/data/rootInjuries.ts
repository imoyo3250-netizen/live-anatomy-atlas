import type { PlexusLesionNode } from './brachialPlexus';

/** One spinal root injured on its own (C5 to T1, L2 to S1): its numb skin, weak movement and reflex. */
export interface RootInjuryNode extends PlexusLesionNode {
  root: 'C5' | 'C6' | 'C7' | 'C8' | 'T1' | 'L2' | 'L3' | 'L4' | 'L5' | 'S1';
  /** The muscles that test the root. A root weakens them; it rarely paralyses them. */
  testMuscleIds: string[];
  movement: string;
  reflex: string;
}

const SKIN = 'Moore, Clinically Oriented Anatomy, Table 3.1 (shown in a University of Basrah lecture, slide 17)';
const FINGERS = "Gray's Anatomy for Students, upper limb dermatomes (shown in a University of Basrah lecture, slide 16)";
const MOTOR = 'Myotomes, LITFL';
const CAUSE = 'Cervical Radiculopathy, OrthoInfo (AAOS)';

const root = (
  r: Omit<RootInjuryNode, 'id' | 'label' | 'shortLabel' | 'level' | 'roots' | 'activeSegments' | 'downstreamNerveIds' | 'directNerveRecordIds' | 'motorSummary' | 'clinicalPicture'>
): RootInjuryNode => ({
  ...r,
  id: `root-${r.root.toLowerCase()}`,
  label: `${r.root} root`,
  shortLabel: r.root,
  level: 'root',
  roots: r.root,
  // The two diagrams name their root lines differently
  activeSegments: [/^[LS]/.test(r.root) ? r.root.toLowerCase() : `r-${r.root.toLowerCase()}`],
  downstreamNerveIds: [],
  directNerveRecordIds: [],
  motorSummary: `${r.movement} is weak. Other roots share these muscles, so they are rarely fully paralysed.`,
  clinicalPicture: r.reflex,
});

const NECK = 'Usually a prolapsed disc or wear-and-tear narrowing in the neck';

/** Medically checked by a doctor, 27 December 2026. */
export const ARM_ROOT_NODES: RootInjuryNode[] = [
  root({
    root: 'C5',
    eponymOrMechanism: NECK,
    movement: 'Shoulder abduction (deltoid)',
    sensoryDeficit: 'Outer side of the upper arm, down to the elbow.',
    reflex: 'Weaker biceps and supinator jerks (both C5, C6).',
    testMuscleIds: ['deltoid'],
    status: 'reviewed',
    source: `${SKIN}; ${FINGERS}; ${MOTOR}; ${CAUSE}`,
  }),
  root({
    root: 'C6',
    eponymOrMechanism: NECK,
    movement: 'Wrist extension (with biceps)',
    sensoryDeficit: 'Outer side of the forearm, and the thumb.',
    reflex: 'Weaker biceps and supinator jerks (both C5, C6).',
    testMuscleIds: ['extensor-carpi-radialis-longus', 'extensor-carpi-radialis-brevis', 'biceps-brachii'],
    status: 'reviewed',
    source: `${SKIN}; ${FINGERS}; ${MOTOR}; ${CAUSE}`,
  }),
  root({
    root: 'C7',
    eponymOrMechanism: NECK,
    movement: 'Elbow extension (triceps)',
    sensoryDeficit: 'Index, middle and ring fingers, the centre of the hand, and the middle of the back of the forearm.',
    reflex: 'Weaker triceps jerk (C7, C8).',
    testMuscleIds: ['triceps-brachii'],
    status: 'reviewed',
    source: `${SKIN}; ${FINGERS}; ${MOTOR}; ${CAUSE}`,
  }),
  root({
    root: 'C8',
    eponymOrMechanism: NECK,
    movement: 'Finger flexion (flexor digitorum profundus)',
    sensoryDeficit: 'Little finger, inner side of the hand, and inner side of the back of the forearm.',
    reflex: 'Weaker finger jerk (C8). The triceps jerk (C7, C8) may be weaker too.',
    testMuscleIds: ['flexor-digitorum-profundus'],
    status: 'reviewed',
    source: `${SKIN}; ${FINGERS}; ${MOTOR}; ${CAUSE}`,
  }),
  root({
    root: 'T1',
    eponymOrMechanism: 'Injury to a single spinal root',
    movement: 'Little finger abduction (abductor digiti minimi)',
    sensoryDeficit: 'Inner side of the forearm and of the lower part of the upper arm.',
    reflex: 'No arm reflex tests T1.',
    testMuscleIds: ['hypothenar-muscles'],
    status: 'reviewed',
    source: `${SKIN}; ${FINGERS}; ${MOTOR}`,
  }),
];

const LEG_SKIN_MAP = 'Moore, Clinically Oriented Anatomy, lower limb dermatomes (University of Basrah lecture based on it, slide 35)';
const LEG_MOVES = 'Moore, Clinically Oriented Anatomy, lower limb myotomes (shown in a University of Basrah lecture, slide 36)';
const LEG_DISC = 'Disc prolapse and the root below, University of Basrah lecture, slide 38';

/** Medically checked by a doctor, 27 December 2026. */
export const LEG_ROOT_NODES: RootInjuryNode[] = [
  root({
    root: 'L2',
    eponymOrMechanism: 'Prolapsed disc at L1–L2',
    movement: 'Hip flexion (iliopsoas)',
    sensoryDeficit: 'Upper front and outer side of the thigh.',
    reflex: 'No tendon jerk tests L2.',
    testMuscleIds: ['iliopsoas'],
    status: 'reviewed',
    source: `${LEG_SKIN_MAP}; ${LEG_MOVES}; ${MOTOR}; ${LEG_DISC}`,
  }),
  root({
    root: 'L3',
    eponymOrMechanism: 'Prolapsed disc at L2–L3',
    movement: 'Knee extension (quadriceps)',
    sensoryDeficit: 'Lower front of the thigh, and the knee.',
    reflex: 'Weaker knee jerk (L3, L4).',
    testMuscleIds: ['quadriceps-femoris'],
    status: 'reviewed',
    source: `${LEG_SKIN_MAP}; ${LEG_MOVES}; ${MOTOR}; ${LEG_DISC}`,
  }),
  root({
    root: 'L4',
    eponymOrMechanism: 'Prolapsed disc at L3–L4',
    movement: 'Foot inversion (tibialis anterior and posterior)',
    sensoryDeficit: 'Inner side of the lower leg, down to the inner ankle.',
    reflex: 'Weaker knee jerk (L3, L4).',
    testMuscleIds: ['tibialis-anterior', 'tibialis-posterior'],
    status: 'reviewed',
    source: `${LEG_SKIN_MAP}; ${LEG_MOVES}; ${MOTOR}; ${LEG_DISC}`,
  }),
  root({
    root: 'L5',
    eponymOrMechanism: 'Prolapsed disc at L4–L5',
    movement: 'Big toe extension (extensor hallucis longus)',
    sensoryDeficit: 'Outer side of the lower leg, top of the foot, and the big toe.',
    reflex: 'No tendon jerk tests L5.',
    testMuscleIds: ['extensor-hallucis-longus'],
    status: 'reviewed',
    source: `${LEG_SKIN_MAP}; ${LEG_MOVES}; ${MOTOR}; ${LEG_DISC}`,
  }),
  root({
    root: 'S1',
    eponymOrMechanism: 'Prolapsed disc at L5–S1',
    movement: 'Pointing the foot down (gastrocnemius and soleus)',
    sensoryDeficit: 'Outer side of the foot, little toe, heel and most of the sole.',
    reflex: 'Weaker ankle jerk (S1, S2).',
    testMuscleIds: ['gastrocnemius', 'soleus'],
    status: 'reviewed',
    source: `${LEG_SKIN_MAP}; ${LEG_MOVES}; ${MOTOR}; ${LEG_DISC}`,
  }),
];

export const ROOT_INJURY_NODES: RootInjuryNode[] = [...ARM_ROOT_NODES, ...LEG_ROOT_NODES];
