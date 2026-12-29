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
  /** Scans of smaller parts, from other people, which a row of buttons on the picture swaps to. */
  closeUps?: MriScan[];
  /** What those buttons say, set on the close-up: its own, and the one for the whole scan. */
  buttons?: [part: string, whole: string];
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
  buttons: ['Hip joint', 'Whole leg'],
  names: HIP(side === 'left' ? 'Left' : 'Right'),
  up: { male: [0.8397, 0.9219], female: [0.8098, 0.892] },
  joint: { male: [0.084, 0.861, -0.005], female: [0.104, 0.831, 0.001] },
});

/** Hip to foot, shared by the man and the woman, so each lacks a few. */
const LEG = [
  'femur', 'hip bone', 'patella', 'tibia', 'fibula', 'iliopsoas', 'gluteus maximus muscle', 'gluteus medius muscle', 'gluteus minimus muscle', 'tensor fasciae latae', 'sartorius', 'rectus femoris',
  'vastus lateralis', 'vastus intermedius', 'vastus medialis', 'pectineus', 'adductor longus', 'adductor brevis', 'adductor magnus', 'gracilis',
  'biceps femoris long head', 'biceps femoris short head', 'semitendinosus', 'semimembranosus', 'femoral artery', 'femoral vein', 'popliteal artery and vein', 'popliteal artery', 'popliteal vein',
  'sciatic nerve', 'tibial nerve', 'common fibular nerve', 'deep femoral artery', 'obturator internus', 'obturator externus', 'quadratus femoris', 'piriformis muscle', 'iliac artery', 'iliac vein',
  'quadriceps tendon', 'patellar ligament', 'gastrocnemius medial head', 'gastrocnemius lateral head', 'soleus', 'popliteus', 'plantaris', 'great saphenous vein',
];
const SHANK = [
  'tibialis anterior', 'tibialis posterior', 'fibularis longus', 'fibularis brevis', 'flexor hallucis longus', 'flexor digitorum longus', 'extensor digitorum longus', 'extensor hallucis longus',
  'posterior tibial vessels and tibial nerve', 'anterior tibial vessels', 'fibular vessels', 'small saphenous vein',
];
const FOOT = [
  'talus', 'calcaneus', 'navicular', 'cuboid', 'medial cuneiform', 'intermediate cuneiform', 'lateral cuneiform', 'first metatarsal', 'second metatarsal', 'third metatarsal', 'fourth metatarsal', 'fifth metatarsal',
  'bones of great toe', 'bones of second toe', 'bones of third toe', 'bones of fourth toe', 'bones of little toe', 'calcaneal tendon', 'plantar aponeurosis', 'abductor hallucis', 'flexor digitorum brevis',
  'abductor digiti minimi', 'quadratus plantae', 'flexor hallucis brevis', 'adductor hallucis', 'interossei of foot', 'extensor digitorum brevis',
];
const MIDDLE = ['Sacrum', 'Urinary bladder', 'Rectum'];
const WHOLE_LEG = [...LEG, ...SHANK, ...FOOT];
const WHOLE_FOOT = [...FOOT.slice(0, 2), 'tibia', 'fibula', ...FOOT.slice(2), ...SHANK, 'soleus', 'great saphenous vein'];
const [BOTH_LEGS, RIGHT_LEG, LEFT_LEG] = [[...WHOLE_LEG.flatMap(both), ...MIDDLE], [...WHOLE_LEG.map((name) => `Right ${name}`), ...MIDDLE], [...WHOLE_LEG.map((name) => `Left ${name}`), ...MIDDLE]];
const [BOTH_FEET, RIGHT_FOOT, LEFT_FOOT] = [WHOLE_FOOT.flatMap(both), WHOLE_FOOT.map((name) => `Right ${name}`), WHOLE_FOOT.map((name) => `Left ${name}`)];

const ANKLE = [
  'tibia', 'fibula', 'talus', 'calcaneus', 'cartilage of ankle joint', 'calcaneal tendon', 'deltoid ligament', 'anterior talofibular ligament', 'posterior talofibular ligament', 'calcaneofibular ligament',
  'anterior tibiofibular ligament', 'posterior tibiofibular ligament', 'interosseous talocalcaneal ligament', 'tibialis posterior', 'posterior tibial vessels and tibial nerve', 'flexor hallucis longus',
  'flexor digitorum longus', 'tibialis posterior and flexor digitorum longus', 'fibularis longus', 'fibularis brevis', 'fibularis longus and brevis', 'navicular', 'cuboid', 'medial cuneiform',
  'intermediate cuneiform', 'lateral cuneiform', 'first metatarsal', 'second metatarsal', 'third metatarsal', 'fourth metatarsal', 'fifth metatarsal', 'tibialis anterior', 'extensor hallucis longus',
  'extensor digitorum longus', 'plantar aponeurosis', 'abductor hallucis', 'flexor digitorum brevis', 'quadratus plantae', 'abductor digiti minimi', 'flexor hallucis brevis and adductor hallucis',
  'flexor digitorum longus and flexor hallucis longus', 'extensor digitorum brevis', 'soleus',
];
const TOES = [
  'first metatarsal', 'second metatarsal', 'third metatarsal', 'fourth metatarsal', 'fifth metatarsal', 'proximal phalanx of great toe', 'distal phalanx of great toe', 'sesamoid bones of great toe',
  ...['second', 'third', 'fourth'].flatMap((toe) => ['proximal', 'middle', 'distal'].map((part) => `${part} phalanx of ${toe} toe`)), 'proximal phalanx of little toe', 'middle and distal phalanges of little toe',
  'medial cuneiform', 'intermediate cuneiform', 'lateral cuneiform', 'navicular', 'cuboid', ...['second', 'third', 'fourth', 'little'].map((toe) => `flexor tendons and plantar plate of ${toe} toe`),
  'flexor hallucis longus', 'plantar aponeurosis', 'flexor hallucis brevis', 'adductor hallucis, oblique head', 'adductor hallucis, transverse head', 'first dorsal interosseous of foot', 'interossei of foot',
  'abductor hallucis', 'flexor digitorum brevis', 'quadratus plantae', 'flexor digiti minimi brevis', 'abductor digiti minimi', 'flexor digitorum longus', 'flexor digitorum longus and flexor hallucis longus',
  'extensor hallucis longus', 'extensor digitorum longus', 'extensor digitorum brevis', 'fibularis longus',
];
const ankleCloseUp = (side: 'left' | 'right'): MriScan => ({
  source: `totalseg-ankle-${side}`,
  title: `Left ankle of another person${side === 'left' ? '' : ', mirrored'}`,
  outlinedBy: 'software',
  buttons: ['Ankle', 'Whole foot'],
  names: ANKLE.map((name) => `${side === 'left' ? 'Left' : 'Right'} ${name}`),
  only: 'coronal',
  up: { male: [-0.0149, 0.1237], female: side === 'left' ? [-0.0144, 0.1451] : [-0.0155, 0.1449] },
  joint: { male: [0.075, 0.085, -0.032], female: side === 'left' ? [0.102, 0.099, -0.014] : [0.098, 0.096, -0.025] },
});
const toesCloseUp = (side: 'left' | 'right'): MriScan => ({
  source: `totalseg-toes-${side}`,
  title: `Right forefoot of another person${side === 'right' ? '' : ', mirrored'}`,
  outlinedBy: 'software',
  buttons: ['Toes', 'Whole foot'],
  names: TOES.map((name) => `${side === 'left' ? 'Left' : 'Right'} ${name}`),
  only: 'sagittal',
  up: { male: [-0.0124, 0.0841], female: side === 'left' ? [-0.0049, 0.0886] : [-0.0064, 0.0901] },
  joint: { male: [0.109, 0.019, 0.079], female: side === 'left' ? [0.133, 0.028, 0.102] : [0.131, 0.027, 0.089] },
});

/** Hips to feet of one person. One leg has a sharper file of its own, and so do the feet, turned to stand like the model's. */
const legs = (body: 'male' | 'female', up: Record<'both' | 'right' | 'left' | 'feet', [number, number]>): MriScans => {
  // Each is shown beside one body only
  const scan = (part: string, names: string[], heights: [number, number], closeUps: MriScan[]): MriScan => ({
    source: `volunteer-${part}`,
    title: `Real MRI, healthy ${body === 'male' ? 'man' : 'woman'}`,
    outlinedBy: 'software',
    names,
    up: { male: heights, female: heights },
    closeUps,
  });
  const foot = (names: string[], side: 'left' | 'right') => ({ ...scan(`feet-${body}`, names, up.feet, [ankleCloseUp(side), toesCloseUp(side)]), perSide: true }) as const;
  return {
    // Two joints side by side would be small, so its close-up is of the left one, which is not mirrored
    'lower-limbs': scan(`legs-${body}`, BOTH_LEGS, up.both, [hipCloseUp('left')]),
    // Each file reaches a little past the middle, where the edge of the other leg would show
    'right-lower-limb': { ...scan(`legs-${body}-right`, RIGHT_LEG, up.right, [hipCloseUp('right')]), perSide: true },
    'left-lower-limb': { ...scan(`legs-${body}-left`, LEFT_LEG, up.left, [hipCloseUp('left')]), perSide: true },
    'both-feet': foot(BOTH_FEET, 'left'),
    'right-foot': foot(RIGHT_FOOT, 'right'),
    'left-foot': foot(LEFT_FOOT, 'left'),
  };
};

const ARM = [
  'humerus', 'scapula', 'clavicle', 'radius', 'ulna', 'deltoid', 'biceps brachii', 'brachialis', 'triceps brachii, long head', 'triceps brachii, lateral and medial heads',
  'supraspinatus', 'infraspinatus and teres minor', 'subscapularis', 'latissimus dorsi and teres major', 'pectoralis major', 'coracobrachialis', 'brachioradialis and extensor carpi radialis',
  'superficial flexors of forearm', 'deep flexors of forearm', 'flexor carpi ulnaris', 'extensor muscles of forearm', 'pronator teres', 'supinator', 'axillary artery and vein',
  'neurovascular bundle of arm', 'basilic vein', 'cephalic vein', 'carpal bones', 'metacarpals', 'flexor tendons at wrist', 'pronator quadratus', 'thenar muscles and adductor pollicis',
  'pectoralis minor', 'anconeus',
];
const SHOULDER = [
  'humerus', 'scapula', 'clavicle', 'supraspinatus', 'supraspinatus tendon', 'infraspinatus', 'teres minor', 'subscapularis', 'long head of biceps tendon', 'shoulder joint cartilage',
  'superior glenoid labrum', 'inferior glenoid labrum', 'shoulder joint capsule', 'deltoid', 'axillary nerve and posterior circumflex humeral vessels', 'axillary artery', 'axillary vein',
  'brachial plexus', 'teres major', 'triceps brachii, long head', 'coracobrachialis and short head of biceps', 'suprascapular vessels', 'circumflex scapular vessels', 'trapezius',
  'latissimus dorsi', 'triceps brachii, lateral head', 'serratus anterior',
];
const shoulderCloseUp = (side: 'left' | 'right'): MriScan => ({
  source: `totalseg-shoulder-${side}`,
  title: `Left shoulder of another person${side === 'left' ? '' : ', mirrored'}`,
  outlinedBy: 'software',
  buttons: ['Shoulder', 'Whole arm'],
  names: SHOULDER.map((name) => `${side === 'left' ? 'Left' : 'Right'} ${name}`),
  only: 'coronal',
  // Her two shoulders are not quite mirror images
  up: { male: [1.303, 1.443], female: side === 'left' ? [1.263, 1.403] : [1.254, 1.393] },
  joint: { male: [0.1665, 1.383, -0.0274], female: side === 'left' ? [0.1782, 1.343, -0.0117] : [0.1571, 1.3333, -0.025] },
});
const ELBOW = [
  'humerus', 'radius', 'ulna', 'tendon of biceps brachii', 'brachial artery', 'median nerve', 'ulnar nerve', 'brachialis', 'triceps brachii', 'brachioradialis',
  'pronator teres', 'supinator', 'radial collateral ligament', 'ulnar collateral ligament', 'extensor carpi radialis longus', 'common extensor muscles', 'anconeus',
  'biceps brachii', 'flexor carpi radialis and palmaris longus', 'flexor digitorum superficialis', 'flexor carpi ulnaris', 'flexor digitorum profundus', 'radial artery',
  'ulnar artery', 'radial nerve', 'superficial branch of radial nerve', 'deep branch of radial nerve', 'cephalic vein', 'basilic vein', 'median cubital vein',
  'anular ligament of radius',
];
const WRIST = [
  'scaphoid', 'lunate', 'triquetrum', 'capitate', 'hamate', 'trapezium', 'trapezoid', 'pisiform', 'median nerve', 'flexor retinaculum', 'radius', 'ulna', 'ulnar nerve',
  'scapholunate ligament', 'articular disc of distal radio-ulnar joint', 'first metacarpal', 'second metacarpal', 'third metacarpal', 'fourth metacarpal',
  'fifth metacarpal', 'flexor pollicis longus', 'flexor digitorum superficialis', 'flexor digitorum profundus', 'flexor carpi radialis', 'flexor carpi ulnaris',
  'ulnar artery and superficial palmar arch', 'radial artery', 'abductor pollicis longus and extensor pollicis brevis', 'extensor carpi radialis longus and brevis',
  'extensor pollicis longus', 'extensor digitorum and extensor indicis', 'extensor digiti minimi', 'extensor carpi ulnaris', 'pronator quadratus', 'thenar muscles',
  'adductor pollicis', 'interossei of hand', 'hypothenar muscles', 'lumbricals of hand', 'lunotriquetral ligament',
];
const HAND = [
  'first metacarpal', 'second metacarpal', 'third metacarpal', 'fourth metacarpal', 'fifth metacarpal', 'scaphoid', 'lunate', 'capitate', 'hamate', 'trapezium',
  'median nerve', 'flexor retinaculum', 'flexor tendons of index finger', 'flexor tendons of middle finger', 'flexor tendons of ring finger',
  'flexor tendons of little finger', 'thenar muscles', 'hypothenar muscles', 'interossei of hand', 'adductor pollicis', 'radius', 'ulna', 'triquetrum', 'pisiform',
  'trapezoid', 'proximal phalanx of thumb', 'distal phalanx of thumb', 'proximal phalanx of index finger', 'middle phalanx of index finger',
  'distal phalanx of index finger', 'proximal phalanx of middle finger', 'middle phalanx of middle finger', 'distal phalanx of middle finger',
  'proximal phalanx of ring finger', 'middle phalanx of ring finger', 'distal phalanx of ring finger', 'proximal phalanx of little finger',
  'middle phalanx of little finger', 'distal phalanx of little finger', 'flexor carpi radialis', 'flexor pollicis longus', 'flexor carpi ulnaris', 'ulnar nerve',
  'ulnar artery', 'radial artery', 'abductor pollicis longus and extensor pollicis brevis', 'extensor carpi radialis longus and brevis',
  'extensor digitorum and extensor indicis', 'extensor carpi ulnaris', 'flexor digitorum superficialis', 'flexor digitorum profundus',
  'extensor tendons of index finger', 'extensor tendons of middle finger', 'extensor tendons of ring finger', 'extensor tendons of little finger', 'pronator quadratus',
  'lumbricals of hand',
];
const SIDE = { left: 'Left', right: 'Right' };
/** The three below were scanned on the right, so the left one is the mirrored copy. */
const elbowCloseUp = (side: 'left' | 'right'): MriScan => ({
  source: `totalseg-elbow-${side}`,
  title: `Right elbow of another person${side === 'right' ? '' : ', mirrored'}`,
  outlinedBy: 'software',
  buttons: ['Elbow', 'Whole arm'],
  names: ELBOW.map((name) => `${SIDE[side]} ${name}`),
  only: 'axial',
  up: { male: [1.047, 1.143], female: side === 'left' ? [1.037, 1.126] : [1.0265, 1.1159] },
  joint: { male: [0.216, 1.093, -0.036], female: side === 'left' ? [0.222, 1.08, -0.023] : [0.203, 1.07, -0.037] },
});
const wristCloseUp = (side: 'left' | 'right'): MriScan => ({
  source: `totalseg-wrist-${side}`,
  title: `Right wrist of another person${side === 'right' ? '' : ', mirrored'}`,
  outlinedBy: 'software',
  buttons: ['Wrist', 'Whole hand'],
  names: WRIST.map((name) => `${SIDE[side]} ${name}`),
  up: { male: [0.796, 0.907], female: side === 'left' ? [0.795, 0.914] : [0.7844, 0.9025] },
  joint: { male: [0.265, 0.843, 0.018], female: side === 'left' ? [0.26, 0.844, 0.027] : [0.241, 0.833, 0.013] },
});
const handScan = (side: 'left' | 'right'): MriScan => ({
  source: `totalseg-hand-${side}`,
  title: `Real MRI, hospital patient${side === 'right' ? '' : ', right hand mirrored'}`,
  outlinedBy: 'software',
  names: HAND.map((name) => `${SIDE[side]} ${name}`),
  only: 'axial',
  up: { male: [0.686, 0.881], female: side === 'left' ? [0.689, 0.882] : [0.6773, 0.8719] },
  closeUps: [wristCloseUp(side)],
});
/** Both arms of one person, whose sex is not given, so shown beside both bodies. */
const armScan = (names: string[], side: 'left' | 'right'): MriScan => ({
  source: 'totalseg-arms',
  title: 'Real MRI, hospital patient',
  outlinedBy: 'software',
  names,
  perSide: true,
  up: { male: [0.8226, 1.4333], female: [0.8185, 1.3876] },
  closeUps: [shoulderCloseUp(side), elbowCloseUp(side)],
});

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
  buttons: ['Neck', 'Whole spine'],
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
    source: 'human-phantom-brain-250um',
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
  'left-hand': handScan('left'),
  'right-hand': handScan('right'),
  'both-hands': {
    ...handScan('left'),
    source: 'totalseg-hands',
    joins: ['totalseg-hand-right', 'totalseg-hand-left'],
    up: { male: [0.686, 0.881], female: [0.6773, 0.8824] },
    names: HAND.flatMap(both),
  },
  'both-upper-limbs': armScan(ARM.flatMap(both), 'left'),
  'right-upper-limb': armScan(ARM.map((name) => `Right ${name}`), 'right'),
  'upper-limb': armScan(ARM.map((name) => `Left ${name}`), 'left'),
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

const PELVIC_ATLAS: Record<'male' | 'female', MriScan> = {
  male: { source: 'pelvic-atlas-male', title: 'Real MRI (T2), healthy man', outlinedBy: 'software and doctors', names: PELVIS },
  female: { source: 'pelvic-atlas-female', title: 'Real MRI (T2), healthy woman', outlinedBy: 'software and doctors', names: PELVIS },
};
/** The same heights as the Pelvis region's. */
const PELVIC_UP: MriScan['up'] = { male: [0.747, 1.012], female: [0.727, 0.99] };
/** The close-ups of the joints again, each as the MRI of its own region. */
const jointScans = (joint: string, plural: string, closeUp: (side: 'left' | 'right') => MriScan, title: string, scanned: 'left' | 'right', up: MriScan['up'], frame: { across: number; middle: (side: 'left' | 'right') => MriScan['joint'] }): MriScans => {
  const other = scanned === 'left' ? 'right' : 'left';
  const scan = (side: 'left' | 'right'): MriScan => {
    const { buttons, ...rest } = closeUp(side);
    return { ...rest, across: frame.across, joint: frame.middle(side), title: `${title}${side === scanned ? '' : `, ${scanned} ${joint} mirrored`}` };
  };
  const [left, right] = [scan('left'), scan('right')];
  return {
    [`left-${joint}`]: left,
    [`right-${joint}`]: right,
    [`both-${plural}`]: {
      ...left,
      across: undefined,
      joint: undefined,
      title: `${title}, ${other} ${joint} mirrored`,
      source: left.source.replace(/-left$/, 's'),
      joins: [right.source, left.source],
      names: left.names.flatMap((name, i) => [right.names[i], name]),
      up,
    },
  };
};
/** Up is the scan's own heights, and middle its own middle, with the right side as the mirror of the left. */
const JOINT_SCANS: MriScans = {
  // Her two shoulders and elbows are at different heights, and both are kept whole
  ...jointScans('shoulder', 'shoulders', shoulderCloseUp, 'Real MRI, hospital patient', 'left', { male: [1.3033, 1.4429], female: [1.2536, 1.403] }, {
    across: 0.14,
    middle: (side) => ({ male: [0.1488, 1.373, -0.026], female: side === 'left' ? [0.1605, 1.333, -0.0103] : [0.1394, 1.3234, -0.0236] }),
  }),
  ...jointScans('elbow', 'elbows', elbowCloseUp, 'Real MRI, hospital patient', 'right', { male: [1.047, 1.143], female: [1.0265, 1.1263] }, {
    across: 0.112,
    middle: (side) => ({ male: [0.229, 1.095, -0.027], female: side === 'left' ? [0.2328, 1.0816, -0.0139] : [0.214, 1.0712, -0.0277] }),
  }),
  ...jointScans('hip', 'hips', hipCloseUp, 'Real MRI, volunteer', 'left', { male: [0.8397, 0.9219], female: [0.8098, 0.892] }, {
    across: 0.085,
    middle: (side) => ({ male: [0.0769, 0.8808, -0.029], female: side === 'left' ? [0.0986, 0.8509, -0.0219] : [0.0957, 0.8509, -0.0244] }),
  }),
  ...jointScans('ankle', 'ankles', ankleCloseUp, 'Real MRI, hospital patient', 'left', { male: [-0.0149, 0.1237], female: [-0.0144, 0.1449] }, {
    across: 0.1,
    middle: (side) => ({ male: [0.0632, 0.0544, -0.0189], female: side === 'left' ? [0.0879, 0.0654, 0.0012] : [0.0845, 0.0647, -0.0111] }),
  }),
};

export const MRI_BY_BODY: Record<'male' | 'female', MriScans> = {
  male: {
    ...SHARED,
    ...JOINT_SCANS,
    ...trunk('depict-044-male', 'Real MRI (T1, fat dark), healthy man', true),
    ...legs('male', { both: [0.0111, 0.9847], right: [0.0104, 0.9825], left: [0.0115, 0.9823], feet: [-0.0098, 0.1713] }),
    'pelvis-perineum': PELVIC_ATLAS.male,
    // The close-ups would be two small pictures far apart, and this scan holds both hips
    'both-hips': { ...PELVIC_ATLAS.male, up: PELVIC_UP },
    'back-spine': { source: 'fudan-spine-male', title: 'Real MRI (T2), healthy man', outlinedBy: 'software', names: SPINE, only: 'sagittal', closeUps: [NECK_CLOSE_UP] },
  },
  female: {
    ...SHARED,
    ...JOINT_SCANS,
    ...trunk('depict-002-female', 'Real MRI (T1, fat dark), healthy woman'),
    ...legs('female', { both: [0.0142, 0.982], right: [0.0137, 0.9835], left: [0.0148, 0.9822], feet: [0.0018, 0.175] }),
    'pelvis-perineum': PELVIC_ATLAS.female,
    // The close-ups would be two small pictures far apart, and this scan holds both hips
    'both-hips': { ...PELVIC_ATLAS.female, up: PELVIC_UP },
    'back-spine': { source: 'fudan-spine-female', title: 'Real MRI (T2), healthy woman', outlinedBy: 'software', names: SPINE, only: 'sagittal', closeUps: [NECK_CLOSE_UP] },
  },
};
export const MRI_SCANS = MRI_BY_BODY[IS_FEMALE ? 'female' : 'male'];

const ALL = Object.values(MRI_SCANS).flatMap((scan) => [scan, ...(scan.closeUps ?? [])]);
const SOURCES = new Set(ALL.map((scan) => scan.source));
export const isMriSource = (source: string) => SOURCES.has(source);
const JOINED = new Map(ALL.flatMap((scan) => (scan.joins ? [[scan.source, scan.joins] as const] : [])));
export const getJoinedSources = (source: string) => JOINED.get(source);

/** Which scan of a region is wanted: the CT, its MRI, or one of the MRI's close-ups, counted from 1. */
export type MriChoice = boolean | number;
export function getMri(scope: ViewScope, choice: MriChoice): MriScan | undefined {
  const scan = choice ? MRI_SCANS[scope] : undefined;
  return typeof choice === 'number' ? scan?.closeUps?.[choice - 1] ?? scan : scan;
}

/** Where to move a slice that misses the close-up so that it cuts through the middle, or null when it already shows it. */
export function findJoint(scope: ViewScope, choice: number, axis: SliceAxis, position: number): number | null {
  const body = IS_FEMALE ? 'female' : 'male';
  const closeUp = MRI_SCANS[scope]?.closeUps?.[choice - 1];
  const joint = closeUp?.joint?.[body];
  if (!joint) return null;
  const middle = joint[axis === 'sagittal' ? 0 : axis === 'axial' ? 1 : 2];
  const [low, high] = closeUp!.up![body];
  // Any height on it will do, short of its last few slices
  if (axis === 'axial') return position > low + 0.005 && position < high - 0.005 ? null : middle;
  const at = axis === 'sagittal' && getLimbView(scope)?.side === 'right' ? -middle : middle;
  return Math.abs(position - at) > 0.03 ? at : null;
}
