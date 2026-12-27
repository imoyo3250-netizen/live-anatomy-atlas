import data from './generated/landmarks.json';
import { IS_FEMALE } from './body';
import type { CuratedRegionId, ViewFrom } from '../types/anatomy';

/** A named place on a bone. `point` is on the body being shown, in the scene's own units. */
export interface Landmark {
  name: string;
  /** Exact bone part, side included, such as `Femur.l`. */
  bone: string;
  point: [number, number, number];
  /** Not everyone has it. */
  isVariable: boolean;
}

interface Row {
  name: string;
  bone: string;
  male: number[];
  female?: number[];
  variable?: boolean;
}

/** Left out because Z-Anatomy points at the wrong place. */
export const MISPLACED = new Set([
  'Sacrum|Sacral hiatus', // at the top of the sacrum, not above the coccyx
  'Mandible|Genion', // at the angle of the jaw
  'Mandible|Mental protuberance', // to one side of the midline
  'Mandible|Mental tubercle', // nearer the midline than the protuberance
  'Tibia|Tubercle of iliotibial tract', // below the level of the tibial tuberosity
  'Femur|Medial supracondylar line', // swapped with the lateral one
  'Femur|Lateral supracondylar line',
  'Fibula|Malleolar groove of fibula', // on the tip of the malleolus, not behind it
  'Sixth rib|Crest of neck of rib', // beyond the tubercle, so not on the neck
  'Vertebra C4|Posterior tubercle of transverse process', // at the same point as the anterior one
  'Axis (C2)|Axis (C2', // the bone itself, with its name cut short
]);

export const bareBone = (bone: string) => bone.replace(/\.[lr]$/, '');

const BY_BONE = new Map<string, Landmark[]>();
for (const row of (data as { items: Row[] }).items) {
  const point = IS_FEMALE ? row.female : row.male;
  if (!point || MISPLACED.has(`${bareBone(row.bone)}|${row.name}`)) continue;
  const list = BY_BONE.get(row.bone) ?? [];
  list.push({ name: row.name, bone: row.bone, point: point as [number, number, number], isVariable: Boolean(row.variable) });
  BY_BONE.set(row.bone, list);
}

interface PinSet {
  bone: string;
  region: CuratedRegionId;
  /** Side of the body to look from, so that all the pins can be seen. */
  from: ViewFrom;
  names: string[];
}

/** Landmarks asked about together, as numbered pins on one bone. */
export const PIN_SETS: PinSet[] = [
  { bone: 'Clavicle', region: 'upper-limb', from: 'front', names: ['Sternal end', 'Acromial end', 'Conoid tubercle', 'Trapezoid line', 'Impression for costoclavicular ligament'] },
  { bone: 'Scapula', region: 'upper-limb', from: 'back', names: ['Acromion', 'Spine of scapula', 'Superior angle of scapula', 'Inferior angle of scapula', 'Spinoglenoid notch', 'Infraspinous fossa'] },
  { bone: 'Scapula', region: 'upper-limb', from: 'front', names: ['Coracoid process', 'Scapular notch', 'Subscapular fossa', 'Supraglenoid tubercle', 'Infraglenoid tubercle'] },
  { bone: 'Humerus', region: 'upper-limb', from: 'front', names: ['Greater tubercle', 'Lesser tubercle', 'Deltoid tuberosity', 'Capitulum of humerus', 'Trochlea of humerus', 'Coronoid fossa'] },
  { bone: 'Humerus', region: 'upper-limb', from: 'back', names: ['Head of humerus', 'Radial groove', 'Olecranon fossa', 'Groove for ulnar nerve', 'Medial epicondyle of humerus', 'Lateral epicondyle of humerus'] },
  { bone: 'Radius', region: 'upper-limb', from: 'back', names: ['Head of radius', 'Neck of radius', 'Radial tuberosity', 'Dorsal radial tubercle', 'Radial styloid process', 'Ulnar notch'] },
  { bone: 'Ulna', region: 'upper-limb', from: 'front', names: ['Olecranon', 'Coronoid process of ulna', 'Trochlear notch', 'Radial notch', 'Tuberosity of ulna', 'Ulnar styloid process'] },
  { bone: 'Hip bone', region: 'pelvis-perineum', from: 'front', names: ['Iliac crest', 'Iliac fossa', 'Anterior superior iliac spine', 'Anterior inferior iliac spine', 'Iliopubic eminence', 'Pubic tubercle'] },
  { bone: 'Hip bone', region: 'pelvis-perineum', from: 'back', names: ['Posterior superior iliac spine', 'Posterior inferior iliac spine', 'Greater sciatic notch', 'Ischial spine', 'Lesser sciatic notch', 'Ischial tuberosity'] },
  { bone: 'Sacrum', region: 'pelvis-perineum', from: 'back', names: ['Median sacral crest', 'Lateral sacral crest', 'Posterior sacral foramina', 'Superior articular process of sacrum', 'Sacral horn'] },
  { bone: 'Femur', region: 'lower-limbs', from: 'back', names: ['Greater trochanter', 'Lesser trochanter', 'Intertrochanteric crest', 'Gluteal tuberosity', 'Linea aspera'] },
  { bone: 'Femur', region: 'lower-limbs', from: 'back', names: ['Adductor tubercle', 'Medial epicondyle of femur', 'Lateral epicondyle of femur', 'Intercondylar fossa', 'Popliteal surface of femur'] },
  { bone: 'Tibia', region: 'lower-limbs', from: 'front', names: ['Tibial tuberosity', 'Medial condyle of tibia', 'Lateral condyle of tibia', 'Anterior border of tibia', 'Medial malleolus'] },
  { bone: 'Tibia', region: 'lower-limbs', from: 'back', names: ['Posterior intercondylar area', 'Fibular articular facet', 'Soleal line', 'Malleolar groove of tibia', 'Fibular notch'] },
  { bone: 'Fibula', region: 'lower-limbs', from: 'back', names: ['Apex of head of fibula', 'Neck of fibula', 'Interosseous crest of fibula', 'Lateral malleolus'] },
  { bone: 'Talus', region: 'lower-limbs', from: 'left', names: ['Head of talus', 'Neck of talus', 'Trochlea of talus', 'Lateral process of talus', 'Posterior process of talus'] },
  { bone: 'Calcaneus', region: 'lower-limbs', from: 'right', names: ['Sustentaculum tali', 'Calcaneal tuberosity', 'Medial process of calcaneal tuberosity', 'Anterior process of calcaneus', 'Calcaneal sulcus'] },
  { bone: 'Sphenoid bone', region: 'head-neck', from: 'top', names: ['Foramen ovale', 'Foramen rotundum', 'Foramen spinosum', 'Hypophysial fossa', 'Anterior clinoid process', 'Dorsum sellae'] },
  { bone: 'Mandible', region: 'head-neck', from: 'front', names: ['Mental foramen', 'Mandibular symphysis', 'Oblique line of mandible', 'Base of mandible'] },
  { bone: 'Thyroid cartilage', region: 'head-neck', from: 'front', names: ['Laryngeal prominence', 'Oblique line of thyroid cartilage', 'Superior horn of thyroid cartilage', 'Inferior horn of thyroid cartilage'] },
  { bone: 'Atlas (C1)', region: 'back-spine', from: 'top', names: ['Anterior tubercle of atlas', 'Superior articular surface of atlas', 'Groove for vertebral artery', 'Posterior tubercle of atlas'] },
  { bone: 'Vertebra L3', region: 'back-spine', from: 'back', names: ['Spinous process', 'Transverse process', 'Lamina of vertebral arch', 'Superior articular process of vertebra', 'Pars interarticularis of vertebral arch'] },
];

/** Worth showing first on the bones that have many, besides the ones asked about. The rest show on request. */
const ALSO_KEY: Record<string, string[]> = {
  Clavicle: ['Groove for subclavius muscle'],
  Scapula: ['Glenoid fossa', 'Neck of scapula', 'Supraspinous fossa', 'Medial border of scapula', 'Lateral border of scapula'],
  Humerus: ['Anatomical neck of humerus', 'Surgical neck of humerus', 'Intertubercular sulcus', 'Lateral supracondylar ridge', 'Medial supracondylar ridge', 'Radial fossa'],
  Radius: ['Interosseous border of radius', 'Pronator tuberosity', 'Carpal articular surface'],
  Ulna: ['Supinator crest', 'Sublime tubercle', 'Head of ulna', 'Interosseous border of ulna'],
  'Hip bone': ['Acetabulum', 'Acetabular notch', 'Obturator foramen', 'Obturator groove', 'Pecten pubis', 'Pubic crest', 'Arcuate line of ilium', 'Anterior gluteal line', 'Posterior gluteal line', 'Inferior gluteal line', 'Iliac tubercle', 'Symphysial surface of pubis', 'Ischiopubic ramus'],
  Sacrum: ['Promontory', 'Ala of sacrum', 'Anterior sacral foramina', 'Auricular surface of sacrum', 'Sacral canal'],
  Femur: ['Quadrate tubercle', 'Head of femur', 'Neck of femur', 'Fovea for ligament of head of femur', 'Intertrochanteric line', 'Trochanteric fossa', 'Pectineal line of femur', 'Medial condyle of femur', 'Lateral condyle of femur', 'Patellar surface of femur', 'Groove for popliteus muscle'],
  Tibia: ['Intercondylar eminence', 'Anterior intercondylar area', 'Posterior malleolus', 'Interosseous border of tibia'],
  Fibula: ['Head of fibula', 'Malleolar fossa'],
  Talus: ['Medial tubercle', 'Lateral tubercle', 'Talar sulcus', 'Groove for tendon of flexor hallucis longus of talus'],
  Calcaneus: ['Lateral process of calcaneal tuberosity', 'Groove for tendon of flexor hallucis longus of calcaneus', 'Tarsal sinus'],
  'Sphenoid bone': ['Optic canal', 'Posterior clinoid process', 'Tuberculum sellae', 'Carotid sulcus', 'Greater wing', 'Lesser wing', 'Lateral pterygoid plate', 'Medial pterygoid plate', 'Pterygoid hamulus', 'Pterygoid canal', 'Spine of sphenoid bone', 'Scaphoid fossa'],
  'Occipital bone': ['Foramen magnum', 'Occipital condyle', 'Hypoglossal canal', 'Condylar canal', 'Pharyngeal tubercle', 'Jugular notch of occipital bone', 'External occipital protuberance', 'Internal occipital protuberance', 'Superior nuchal line', 'Inferior nuchal line', 'Groove for transverse sinus'],
  'Frontal bone': ['Glabella', 'Supra-orbital notch', 'Frontal crest', 'Foramen caecum of frontal bone', 'Zygomatic process of frontal bone', 'Temporal line', 'Fossa for lacrimal gland', 'Frontal eminence'],
  'Parietal bone': ['Superior temporal line', 'Inferior temporal line', 'Groove for middle meningeal artery', 'Parietal eminence', 'Parietal foramen'],
  Mandible: ['Mylohyoid line', 'Digastric fossa', 'Superior mental spine', 'Inferior mental spine', 'Sublingual fossa'],
  'Vertebra L3': ['Pedicle of vertebral arch', 'Vertebral body', 'Vertebral foramen', 'Inferior articular facet of vertebra', 'Intervertebral foramen'],
};

const KEY_NAMES = new Map<string, Set<string>>();
for (const { bone, names } of [...PIN_SETS, ...Object.entries(ALSO_KEY).map(([bone, names]) => ({ bone, names }))]) {
  KEY_NAMES.set(bone, new Set([...(KEY_NAMES.get(bone) ?? []), ...names]));
}

/** With this few there is nothing to leave out. */
const FEW = 12;

export function isKeyLandmark({ bone, name }: Landmark): boolean {
  return (BY_BONE.get(bone)?.length ?? 0) <= FEW || (KEY_NAMES.get(bareBone(bone))?.has(name) ?? false);
}

/** Landmarks of an exact bone part, such as `Femur.l`. */
export function getLandmarks(bone: string, all = false): Landmark[] {
  const list = BY_BONE.get(bone) ?? [];
  return all ? list : list.filter(isKeyLandmark);
}

export const landmarkKey = ({ bone, name }: Pick<Landmark, 'bone' | 'name'>) => `${bone}|${name}`;

/** Whether two keys name the same place, on either side of the body. */
export const isSamePlace = (a: string, b: string | null) =>
  b !== null && a.replace(/\.[lr]\|/, '|') === b.replace(/\.[lr]\|/, '|');

/** The left bone of a pair, or the single one in the midline. */
export const pinnedBone = (bone: string) => (BY_BONE.has(`${bone}.l`) ? `${bone}.l` : bone);
