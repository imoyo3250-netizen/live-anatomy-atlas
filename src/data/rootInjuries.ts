import type { PlexusLesionNode } from './brachialPlexus';

/** One spinal root injured on its own (C5 to T1): its numb skin, weak movement and reflex. */
export interface RootInjuryNode extends PlexusLesionNode {
  root: 'C5' | 'C6' | 'C7' | 'C8' | 'T1';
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
  r: Omit<RootInjuryNode, 'id' | 'label' | 'shortLabel' | 'level' | 'roots' | 'activeSegments' | 'downstreamNerveIds' | 'directNerveRecordIds' | 'motorSummary' | 'clinicalPicture' | 'status'>
): RootInjuryNode => ({
  ...r,
  id: `root-${r.root.toLowerCase()}`,
  label: `${r.root} root`,
  shortLabel: r.root,
  level: 'root',
  roots: r.root,
  activeSegments: [`r-${r.root.toLowerCase()}`],
  downstreamNerveIds: [],
  directNerveRecordIds: [],
  motorSummary: `${r.movement} is weak. Other roots share these muscles, so they are rarely fully paralysed.`,
  clinicalPicture: r.reflex,
  // Medically checked by a doctor, 27 December 2026.
  status: 'reviewed',
});

const NECK = 'Usually a prolapsed disc or wear-and-tear narrowing in the neck';

export const ROOT_INJURY_NODES: RootInjuryNode[] = [
  root({
    root: 'C5',
    eponymOrMechanism: NECK,
    movement: 'Shoulder abduction (deltoid)',
    sensoryDeficit: 'Outer side of the upper arm, down to the elbow.',
    reflex: 'Weaker biceps and supinator jerks (both C5, C6).',
    testMuscleIds: ['deltoid'],
    source: `${SKIN}; ${FINGERS}; ${MOTOR}; ${CAUSE}`,
  }),
  root({
    root: 'C6',
    eponymOrMechanism: NECK,
    movement: 'Wrist extension (with biceps)',
    sensoryDeficit: 'Outer side of the forearm, and the thumb.',
    reflex: 'Weaker biceps and supinator jerks (both C5, C6).',
    testMuscleIds: ['extensor-carpi-radialis-longus', 'extensor-carpi-radialis-brevis', 'biceps-brachii'],
    source: `${SKIN}; ${FINGERS}; ${MOTOR}; ${CAUSE}`,
  }),
  root({
    root: 'C7',
    eponymOrMechanism: NECK,
    movement: 'Elbow extension (triceps)',
    sensoryDeficit: 'Index, middle and ring fingers, the centre of the hand, and the middle of the back of the forearm.',
    reflex: 'Weaker triceps jerk (C7, C8).',
    testMuscleIds: ['triceps-brachii'],
    source: `${SKIN}; ${FINGERS}; ${MOTOR}; ${CAUSE}`,
  }),
  root({
    root: 'C8',
    eponymOrMechanism: NECK,
    movement: 'Finger flexion (flexor digitorum profundus)',
    sensoryDeficit: 'Little finger, inner side of the hand, and inner side of the back of the forearm.',
    reflex: 'Weaker finger jerk (C8). The triceps jerk (C7, C8) may be weaker too.',
    testMuscleIds: ['flexor-digitorum-profundus'],
    source: `${SKIN}; ${FINGERS}; ${MOTOR}; ${CAUSE}`,
  }),
  root({
    root: 'T1',
    eponymOrMechanism: 'Injury to a single spinal root',
    movement: 'Little finger abduction (abductor digiti minimi)',
    sensoryDeficit: 'Inner side of the forearm and of the lower part of the upper arm.',
    reflex: 'No arm reflex tests T1.',
    testMuscleIds: ['hypothenar-muscles'],
    source: `${SKIN}; ${FINGERS}; ${MOTOR}`,
  }),
];
