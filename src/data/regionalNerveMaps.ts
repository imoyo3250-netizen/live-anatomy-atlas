import { IS_FEMALE } from './body';
import {
  BRACHIAL_PLEXUS_NODES,
  type PlexusLesionNode,
} from './brachialPlexus';
import { ARM_ROOT_NODES, LEG_ROOT_NODES } from './rootInjuries';
import { getReverseRelations, getStructureById } from '../lib/anatomyGraph';
import type { CuratedRegionId } from '../types/anatomy';

export interface RegionalLesionNode extends PlexusLesionNode {
  region: CuratedRegionId;
  /** Optional extra structure IDs (e.g. non-muscle organs/targets) to highlight on 3D model */
  extraHighlightIds?: string[];
}

export interface NerveMapRegionMeta {
  id: CuratedRegionId;
  title: string;
  subtitle: string;
  description: string;
  defaultLesionId: string;
}

export const NERVE_MAP_REGIONS: NerveMapRegionMeta[] = [
  {
    id: 'upper-limb',
    title: 'Brachial plexus (C5–T1)',
    subtitle: 'Upper limb · Two-way lesion map',
    description:
      'Click any root, trunk, cord, or terminal branch to simulate a lesion and highlight affected muscles and nerves on the 3D upper limb. The skin chart below shows what goes numb.',
    defaultLesionId: 'musculocutaneous-nerve',
  },
  {
    id: 'lower-limbs',
    title: 'Lumbosacral plexus (L2–S3)',
    subtitle: 'Lower limb · Two-way lesion map',
    description:
      'Click any root or branch to simulate a lower-limb nerve injury and light up affected compartments on the 3D model. The skin chart below shows what goes numb.',
    defaultLesionId: 'common-fibular-nerve',
  },
  {
    id: 'head-neck',
    title: 'Cranial nerves (CN I–XII) & sympathetic chain',
    subtitle: 'Head & neck · Skull-base exit map',
    description:
      'Click any cranial nerve or the cervical sympathetic chain to inspect its skull-base foramen, lesion syndrome, and 3D targets.',
    defaultLesionId: 'facial-nerve',
  },
  {
    id: 'thorax',
    title: 'Mediastinal & thoracic wall nerves',
    subtitle: 'Thorax · Surgical nerve map',
    description:
      'Click a thoracic nerve pathway (vagus/RLN, phrenic–diaphragm, intercostal VAN, or sympathetic chain) to simulate thoracic surgical injury. The skin chart below shows each root’s band.',
    defaultLesionId: 'thorax-vagus-rln',
  },
  {
    id: 'abdomen-pelvis',
    title: 'Inguinal, pelvic floor & cauda equina nerves',
    subtitle: 'Abdomen & pelvis · Hernia & pelvic map',
    description:
      'Click an inguinal, pelvic, or lumbar root pathway to review hernia-repair, colorectal, and spinal emergency deficits. The skin chart below shows each root’s band.',
    defaultLesionId: 'ilioinguinal-nerve',
  },
  {
    id: 'back-spine',
    title: 'Spinal cord tracts & cauda equina',
    subtitle: 'Back & spine · Spinal trauma map',
    description:
      'Click a spinal cord tract or cauda equina lesion syndrome to review MRCS spinal trauma deficits and highlight the spinal column in 3D. The skin chart below shows each root’s band.',
    defaultLesionId: 'spine-brown-sequard',
  },
];

const UPPER_LIMB_NODES: RegionalLesionNode[] = [
  ...BRACHIAL_PLEXUS_NODES.map((n) => ({ ...n, region: 'upper-limb' as const })),
  // A root lights the muscles that test it, which it shares with other roots
  ...ARM_ROOT_NODES.map((n) => ({ ...n, region: 'upper-limb' as const, extraHighlightIds: n.testMuscleIds })),
];

const LOWER_LIMB_NODES: RegionalLesionNode[] = [
  ...LEG_ROOT_NODES.map((n) => ({ ...n, region: 'lower-limbs' as const, extraHighlightIds: n.testMuscleIds })),
  {
    id: 'femoral-nerve',
    region: 'lower-limbs',
    label: 'Femoral nerve (L2–L4)',
    shortLabel: 'Femoral',
    level: 'branch',
    roots: 'L2, L3, L4',
    activeSegments: ['l2', 'l3', 'l4', 'b-fem', 'b-saph'],
    downstreamNerveIds: ['femoral-nerve'],
    directNerveRecordIds: ['femoral-nerve', 'saphenous-nerve'],
    eponymOrMechanism: 'Pelvic/retroperitoneal haematoma, femoral catheterisation, or hip surgery',
    motorSummary:
      'Paralysis of quadriceps femoris (loss of knee extension), weak hip flexion (iliacus, sartorius, pectineus).',
    sensoryDeficit: 'Anterior thigh and medial leg/foot via the saphenous nerve.',
    clinicalPicture:
      'Knee buckles on walking/descending stairs; absent patellar (L3–L4) tendon reflex.',
    source:
      'Femoral Nerve - Course, Distribution & 3D Model (TeachMeAnatomy); Ultrasound-guided placement of a permanent percutaneous femoral nerve stimulator leads for the treatment of intractable femoral neuropathy. (Pain Physician 2009, PubMed abstract); Percutaneous decompression for femoral neuropathy secondary to heparin-induced retroperitoneal hematoma: case report and review of the literature. (Am Surg 1991, PubMed abstract); A Nerve Injury After Total Hip Arthroplasty from Etiology to Treatment: A Narrative Review. (J Clin Med 2026, PubMed abstract); StatPearls: Anatomy, Bony Pelvis and Lower Limb: Thigh Femoral Nerve; Postpartum femoral neuropathy: relic of an earlier era? (Arch Phys Med Rehabil 1990, PubMed abstract); StatPearls: Deep Tendon Reflexes; Femoral nerve dysfunction (MedlinePlus Medical Encyclopedia); Femoral neuropathy in a patient with rheumatoid arthritis (Yonsei Med J 2007, PubMed abstract)',
    status: 'draft',
  },
  {
    id: 'obturator-nerve',
    region: 'lower-limbs',
    label: 'Obturator nerve (L2–L4)',
    shortLabel: 'Obturator',
    level: 'branch',
    roots: 'L2, L3, L4',
    activeSegments: ['l2', 'l3', 'l4', 'b-obt'],
    downstreamNerveIds: ['obturator-nerve'],
    directNerveRecordIds: ['obturator-nerve'],
    eponymOrMechanism: 'Pelvic lymphadenectomy, TURBT (obturator jerk), or obturator hernia',
    motorSummary:
      'Weak hip adduction (adductor longus, brevis, magnus adductor part, gracilis).',
    sensoryDeficit: 'Small cutaneous patch on the distal medial thigh (Howship–Romberg pain in obturator hernia).',
    clinicalPicture: 'Wide-based, swing-out (circumducting) gait with the hip abducted and externally rotated; medial thigh pain on hip extension/internal rotation.',
    source:
      'StatPearls: Anatomy, Bony Pelvis and Lower Limb: Femur; StatPearls: Anatomy, Abdomen and Pelvis, Obturator Nerve; StatPearls: Obturator Hernia; Obturator Nerve - TeachMeAnatomy; Sciatic Nerve - Course, Distribution & 3D Model (TeachMeAnatomy); Femoral and obturator neuropathies. (Handb Clin Neurol 2024, PubMed abstract); Obturator neuropathy. (Curr Rev Musculoskelet Med 2008, PubMed abstract); Obturator neuropathy (Curr Rev Musculoskelet Med 2008)',
    status: 'draft',
  },
  {
    id: 'lateral-femoral-cutaneous-nerve',
    region: 'lower-limbs',
    label: 'Lateral femoral cutaneous nerve (L2–L3)',
    shortLabel: 'LFCN',
    level: 'branch',
    roots: 'L2, L3',
    activeSegments: ['l2', 'l3', 'b-lfcn'],
    downstreamNerveIds: ['lateral-femoral-cutaneous-nerve'],
    directNerveRecordIds: ['lateral-femoral-cutaneous-nerve'],
    eponymOrMechanism: 'Entrapment under inguinal ligament medial to ASIS or laparoscopic hernia tacking',
    motorSummary: 'None — purely sensory nerve.',
    sensoryDeficit: 'Burning pain, paraesthesia, or numbness over the anterolateral thigh.',
    clinicalPicture:
      'Meralgia paraesthetica: classic purely sensory syndrome with preserved quadriceps strength and knee reflex.',
    source:
      'StatPearls: Anatomy, Bony Pelvis and Lower Limb: Lateral Femoral Cutaneous Nerve; Tack entrapment of the ilioinguinal nerve during laparoscopic hernia repair. (J Laparoendosc Adv Surg Tech A 1999, PubMed abstract); StatPearls: Meralgia Paresthetica',
    status: 'draft',
  },
  {
    id: 'saphenous-nerve',
    region: 'lower-limbs',
    label: 'Saphenous nerve (L3–L4)',
    shortLabel: 'Saphenous',
    level: 'branch',
    roots: 'L3, L4',
    activeSegments: ['l3', 'l4', 'b-fem', 'b-saph'],
    downstreamNerveIds: ['saphenous-nerve'],
    directNerveRecordIds: ['saphenous-nerve'],
    eponymOrMechanism: 'Great saphenous vein stripping below the knee or medial knee arthroscopy',
    motorSummary: 'None — purely cutaneous terminal branch of femoral nerve.',
    sensoryDeficit: 'Medial aspect of the leg down to the medial malleolus and medial border of the foot.',
    clinicalPicture: 'Post-operative numbness, tingling or pain along the medial shin with intact ankle/knee motor function.',
    source:
      'StatPearls: Anatomy, Bony Pelvis and Lower Limb: Saphenous Nerve, Artery, and Vein; A systematic review of the treatment of residual below the knee venous reflux after endovenous thermal ablation of the great saphenous vein. (J Vasc Surg Venous Lymphat Disord 2022, PubMed abstract); Injury to infrapatellar branch of saphenous nerve in arthroscopic knee surgery. (Clin Orthop Relat Res 1995, PubMed abstract); StatPearls: Saphenous Nerve Block; Femoral Nerve - Course, Distribution & 3D Model (TeachMeAnatomy)',
    status: 'draft',
  },
  {
    id: 'superior-gluteal-nerve',
    region: 'lower-limbs',
    label: 'Superior gluteal nerve (L4–S1)',
    shortLabel: 'Sup. gluteal',
    level: 'branch',
    roots: 'L4, L5, S1',
    activeSegments: ['l4', 'l5', 's1', 'b-sgl'],
    downstreamNerveIds: ['superior-gluteal-nerve'],
    directNerveRecordIds: ['superior-gluteal-nerve'],
    eponymOrMechanism: 'Lateral (Hardinge) hip approach >3–5 cm proximal to greater trochanter or misplaced IM injection',
    motorSummary: 'Paralysis of gluteus medius, gluteus minimus, and tensor fasciae latae (hip abductors).',
    sensoryDeficit: 'None expected on the skin: a motor nerve, with small sensory branches to the hip joint only.',
    clinicalPicture:
      'Positive Trendelenburg sign (contralateral hemipelvis drops on single-leg stance) and Trendelenburg lurch.',
    source:
      'StatPearls: Anatomy, Abdomen and Pelvis: Superior Gluteal Nerve; The safe distance for the superior gluteal nerve in direct lateral approach to the hip and its relation with the femoral length: a cadaver study. (Arch Orthop Trauma Surg 2008, PubMed abstract); StatPearls: Anatomy, Bony Pelvis and Lower Limb: Femur; Superior Gluteal Nerve (Elsevier Complete Anatomy); StatPearls: Trendelenburg Sign; StatPearls: Trendelenburg Gait',
    status: 'draft',
  },
  {
    id: 'sciatic-nerve',
    region: 'lower-limbs',
    label: 'Sciatic nerve (L4–S3)',
    shortLabel: 'Sciatic',
    level: 'trunk',
    roots: 'L4, L5, S1, S2, S3',
    activeSegments: ['l4', 'l5', 's1', 's2', 's3', 't-sci', 'b-tib', 'b-cfn', 'b-dfn', 'b-sfn'],
    downstreamNerveIds: ['sciatic-nerve', 'tibial-nerve', 'common-fibular-nerve', 'deep-fibular-nerve', 'superficial-fibular-nerve'],
    directNerveRecordIds: ['sciatic-nerve', 'tibial-nerve', 'common-fibular-nerve'],
    eponymOrMechanism: 'Posterior hip dislocation, acetabular fracture, or inferomedial gluteal IM injection',
    motorSummary:
      'Paralysis of all hamstrings and all muscles below the knee (dorsiflexors, evertors, plantarflexors, invertors).',
    sensoryDeficit: 'All sensation below the knee EXCEPT the medial strip (saphenous nerve).',
    clinicalPicture:
      'Complete flail foot with absent ankle jerk; partial sciatic injuries usually affect the lateral common fibular fibres first.',
    source:
      'StatPearls: Anatomy, Sciatic Nerve; StatPearls: Posterior Hip Dislocation; StatPearls: Acetabular Fractures; Sciatic Nerve - Course, Distribution & 3D Model (TeachMeAnatomy); StatPearls: Foot Drop; StatPearls: Physiology, Deep Tendon Reflexes',
    status: 'draft',
  },
  {
    id: 'tibial-nerve',
    region: 'lower-limbs',
    label: 'Tibial nerve (L4–S3)',
    shortLabel: 'Tibial',
    level: 'branch',
    roots: 'L4, L5, S1, S2, S3',
    activeSegments: ['l4', 'l5', 's1', 's2', 's3', 't-sci', 'b-tib'],
    downstreamNerveIds: ['tibial-nerve'],
    directNerveRecordIds: ['tibial-nerve'],
    eponymOrMechanism: 'Popliteal fossa trauma/Baker cyst or tarsal tunnel compression behind medial malleolus',
    motorSummary:
      'Loss of ankle plantarflexion (gastrocnemius, soleus), weak inversion (tibialis posterior), and loss of toe flexion.',
    sensoryDeficit: 'Sole of the foot (medial and lateral plantar nerves) — high risk of plantar ulceration.',
    clinicalPicture: 'Weak plantar flexion and inversion, so the foot may drift into calcaneovalgus (dorsiflexed and everted); inability to stand on tiptoes, absent ankle jerk.',
    source:
      'StatPearls: Anatomy, Bony Pelvis and Lower Limb: Tibial Nerve; StatPearls: Anatomy, Bony Pelvis and Lower Limb, Foot Talus; StatPearls: Baker\'s Cyst; Tibial Nerve - Course, Distribution & 3D Model (TeachMeAnatomy); StatPearls: Anatomy, Bony Pelvis and Lower Limb: Posterior Tibial Nerve (Archived); Sensory recovery in the plantar aspect of the foot after surgical decompression of posterior tibial nerve. Possible role of steroids along with decompression. (Lepr Rev 1989, PubMed abstract); Foot deformities in spina bifida (2011); Tibial nerve lesion (GPnotebook)',
    status: 'draft',
  },
  {
    id: 'common-fibular-nerve',
    region: 'lower-limbs',
    label: 'Common fibular nerve (L4–S2)',
    shortLabel: 'Common fibular',
    level: 'branch',
    roots: 'L4, L5, S1, S2',
    activeSegments: ['l4', 'l5', 's1', 's2', 't-sci', 'b-cfn', 'b-dfn', 'b-sfn'],
    downstreamNerveIds: ['common-fibular-nerve', 'deep-fibular-nerve', 'superficial-fibular-nerve'],
    directNerveRecordIds: ['common-fibular-nerve', 'deep-fibular-nerve', 'superficial-fibular-nerve'],
    eponymOrMechanism: 'Fibular neck fracture, tight below-knee plaster cast, or lithotomy stirrup compression',
    motorSummary:
      'Paralysis of anterior (dorsiflexors) and lateral (evertors) leg compartments — foot hangs plantarflexed and inverted.',
    sensoryDeficit: 'Anterolateral lower leg and entire dorsum of the foot (including 1st web space).',
    clinicalPicture:
      'Most common lower-limb nerve palsy: classic foot drop with high-stepping gait and preserved ankle jerk.',
    source:
      'StatPearls: Anatomy, Bony Pelvis and Lower Limb: Calf Common Peroneal Nerve (Common Fibular Nerve); Common Fibular Nerve - Course & 3D Model (TeachMeAnatomy); StatPearls: Anatomy, Patient Positioning; StatPearls: Anatomy, Sciatic Nerve; New tendon transfer for correction of drop-foot in common peroneal nerve palsy. (Clin Orthop Relat Res 2008, PubMed abstract); StatPearls: Anatomy, Bony Pelvis and Lower Limb: Calf Deep Peroneal Nerve (Deep Fibular Nerve); StatPearls: Peroneal Nerve Injury; StatPearls: Foot Drop in Obstetrics; StatPearls: Physiology, Deep Tendon Reflexes',
    status: 'draft',
  },
  {
    id: 'deep-fibular-nerve',
    region: 'lower-limbs',
    label: 'Deep fibular nerve (L4–S1)',
    shortLabel: 'Deep fibular',
    level: 'branch',
    roots: 'L4, L5, S1',
    activeSegments: ['l4', 'l5', 's1', 't-sci', 'b-cfn', 'b-dfn'],
    downstreamNerveIds: ['deep-fibular-nerve'],
    directNerveRecordIds: ['deep-fibular-nerve'],
    eponymOrMechanism: 'Acute anterior leg compartment syndrome (tibial shaft fracture)',
    motorSummary: 'Weak ankle dorsiflexion (tibialis anterior) and toe extension (EHL, EDL); eversion is SPARED.',
    sensoryDeficit: 'Strictly the first dorsal web space between great toe and second toe.',
    clinicalPicture: 'First web-space numbness plus foot drop with intact foot eversion. In anterior compartment syndrome, act on pain out of proportion and pain on passive stretch rather than waiting for these signs.',
    source:
      'StatPearls: Tibial Anterior Compartment Syndrome; StatPearls: Anatomy, Bony Pelvis and Lower Limb: Calf Deep Peroneal Nerve (Deep Fibular Nerve); StatPearls: Peroneal Nerve Injury',
    status: 'draft',
  },
  {
    id: 'superficial-fibular-nerve',
    region: 'lower-limbs',
    label: 'Superficial fibular nerve (L4–S1)',
    shortLabel: 'Sup. fibular',
    level: 'branch',
    roots: 'L4, L5, S1',
    activeSegments: ['l4', 'l5', 's1', 't-sci', 'b-cfn', 'b-sfn'],
    downstreamNerveIds: ['superficial-fibular-nerve'],
    directNerveRecordIds: ['superficial-fibular-nerve'],
    eponymOrMechanism: 'Lateral compartment syndrome, surgery for distal fibular fractures, or ankle arthroscopy',
    motorSummary: 'Loss of foot eversion (fibularis longus and brevis); dorsiflexion is SPARED.',
    sensoryDeficit: 'Lower anterolateral leg and dorsum of foot (sparing the 1st web space and lateral border).',
    clinicalPicture: 'Recurrent ankle inversion sprains with dorsal foot paraesthesia and no foot drop.',
    source:
      'Superficial peroneal nerve block (2023); Superficial Fibular (Peroneal) Nerve - Course & 3D Model (TeachMeAnatomy); Kenhub: Superficial fibular nerve; Acute isolated lateral compartment syndrome of the leg after a noncontact sports injury. (Orthopedics 2009, PubMed abstract); The risk of nerve injury with minimally invasive plate osteosynthesis of distal fibula fractures: an anatomic study. (Arch Orthop Trauma Surg 2011, PubMed abstract); StatPearls: Ankle Arthroscopy; Superficial Peroneal Nerve Incarceration in the Fibular Fracture Site of a Pronation External Rotation Type Ankle Fracture; StatPearls: Anatomy, Bony Pelvis and Lower Limb: Superficial Peroneal Nerve (Superficial Fibular Nerve); StatPearls: Peroneal Nerve Injury; StatPearls: Anatomy, Bony Pelvis and Lower Limb: Sural Nerve; Superficial peroneal nerve entrapment in a young athlete: the diagnostic contribution of magnetic resonance imaging. (J Foot Ankle Surg 1997, PubMed abstract)',
    status: 'draft',
  },
];

const HEAD_NECK_NODES: RegionalLesionNode[] = [
  {
    id: 'optic-nerve',
    region: 'head-neck',
    label: 'Optic nerve & chiasm (CN II)',
    shortLabel: 'CN II Optic',
    level: 'branch',
    roots: 'Optic canal',
    activeSegments: ['cn-2'],
    downstreamNerveIds: ['optic-nerve'],
    directNerveRecordIds: ['optic-nerve'],
    eponymOrMechanism: 'Pituitary adenoma (chiasm), orbital apex fracture, or optic neuritis',
    motorSummary: 'None (purely special sensory for vision; afferent limb of pupillary light reflex).',
    sensoryDeficit: 'Monocular blindness (nerve) or bitemporal hemianopia (central chiasm).',
    clinicalPicture: 'Relative afferent pupillary defect (Marcus Gunn pupil) on swinging flashlight test.',
    source:
      'StatPearls: Anatomy, Head and Neck, Skull Foramen; Optic Nerve (CN II) - Visual Pathway, Chiasm & 3D Model, TeachMeAnatomy; StatPearls: Compressive Optic Neuropathy; StatPearls: Optic Neuritis; StatPearls: Neuroanatomy, Cranial Nerve 2 (Optic); StatPearls: Neuroanatomy, Visual Pathway',
    status: 'draft',
  },
  {
    id: 'oculomotor-nerve',
    region: 'head-neck',
    label: 'Oculomotor nerve (CN III)',
    shortLabel: 'CN III',
    level: 'branch',
    roots: 'Sup. orbital fissure',
    activeSegments: ['cn-3', 'cav-sinus'],
    downstreamNerveIds: ['oculomotor-nerve'],
    directNerveRecordIds: ['oculomotor-nerve'],
    eponymOrMechanism: 'Posterior communicating artery aneurysm or uncal herniation (surgical 3rd nerve palsy)',
    motorSummary: 'Paralysis of levator palpebrae superioris and all extraocular muscles EXCEPT LR6 and SO4.',
    sensoryDeficit: 'None; loss of parasympathetic pupillary constriction causes a fixed dilated pupil.',
    clinicalPicture: 'Complete ptosis, "down and out" eye, and a fixed dilated pupil in compressive lesions.',
    source:
      'Cranial Foramina - Anatomical Features & 3D Model, TeachMeAnatomy; StatPearls: Cranial Nerve III Palsy (Oculomotor Palsy); StatPearls: Uncal Herniation; Oculomotor Nerve (CN III) - Course & 3D Model, TeachMeAnatomy; StatPearls: Neuroanatomy, Cranial Nerve 3 (Oculomotor)',
    status: 'draft',
  },
  {
    id: 'trochlear-nerve',
    region: 'head-neck',
    label: 'Trochlear nerve (CN IV)',
    shortLabel: 'CN IV',
    level: 'branch',
    roots: 'Sup. orbital fissure',
    activeSegments: ['cn-4', 'cav-sinus'],
    downstreamNerveIds: ['trochlear-nerve'],
    directNerveRecordIds: ['trochlear-nerve'],
    eponymOrMechanism: 'Closed head trauma (shearing along longest intracranial dorsal course)',
    motorSummary: 'Paralysis of superior oblique (loss of depression in adduction and intorsion).',
    sensoryDeficit: 'None.',
    clinicalPicture: 'Vertical diplopia worse walking downstairs or reading; compensatory head tilt AWAY from affected side.',
    source:
      'Cranial Foramina - Anatomical Features & 3D Model, TeachMeAnatomy; Trochlear Nerve (CN IV) - Course, Motor Supply & 3D Model, TeachMeAnatomy; StatPearls: Neuroanatomy, Cranial Nerve 4 (Trochlear)',
    status: 'draft',
  },
  {
    id: 'trigeminal-nerve',
    region: 'head-neck',
    label: 'Trigeminal nerve (CN V1–V3)',
    shortLabel: 'CN V',
    level: 'branch',
    roots: 'SOF / Rot. / Ovale',
    activeSegments: ['cn-5', 'cav-sinus'],
    downstreamNerveIds: ['trigeminal-nerve'],
    directNerveRecordIds: ['trigeminal-nerve'],
    eponymOrMechanism: 'Mandibular fracture (inferior alveolar), wisdom tooth / submandibular surgery (lingual), or microvascular compression',
    motorSummary: 'Weakness of muscles of mastication (masseter, temporalis, pterygoids); jaw deviates TOWARDS lesion on opening.',
    sensoryDeficit: 'Facial sensation (V1–V3), absent corneal reflex afferent limb (V1), anterior 2/3 tongue sensation (lingual V3).',
    clinicalPicture: 'Loss of corneal blink reflex or numbness of chin (mental nerve) after mandibular body fracture.',
    source:
      'StatPearls: Neuroanatomy, Cranial Nerve 5 (Trigeminal); StatPearls: Mandible Fracture; StatPearls: Anatomy, Head and Neck, Lingual Nerve; Submandibular Gland - Structure, Vasculature & 3D Model, TeachMeAnatomy; StatPearls: Trigeminal Neuralgia; StatPearls: Anatomy, Head and Neck, Mandibular Nerve; StatPearls: Cranial Nerve Testing; Trigeminal Nerve (CN V) - Course, Divisions & 3D Model, TeachMeAnatomy; StatPearls: Anatomy, Head and Neck, Tongue; StatPearls: Anatomy, Head and Neck, Mandibular Foramen',
    status: 'draft',
  },
  {
    id: 'abducens-nerve',
    region: 'head-neck',
    label: 'Abducens nerve (CN VI)',
    shortLabel: 'CN VI',
    level: 'branch',
    roots: 'Sup. orbital fissure',
    activeSegments: ['cn-6', 'cav-sinus'],
    downstreamNerveIds: ['abducens-nerve'],
    directNerveRecordIds: ['abducens-nerve'],
    eponymOrMechanism: 'Raised intracranial pressure (false localising sign) or cavernous sinus thrombosis',
    motorSummary: 'Paralysis of lateral rectus (loss of ipsilateral eye abduction).',
    sensoryDeficit: 'None.',
    clinicalPicture: 'Convergent strabismus and horizontal diplopia maximal on looking toward the affected side.',
    source:
      'Cranial Foramina - Anatomical Features & 3D Model, TeachMeAnatomy; StatPearls: Neuroanatomy, Cranial Nerve 6 (Abducens); StatPearls: Abducens Nerve Palsy; StatPearls: Cavernous Sinus Thrombosis',
    status: 'draft',
  },
  {
    id: 'facial-nerve',
    region: 'head-neck',
    label: 'Facial nerve (CN VII)',
    shortLabel: 'CN VII Facial',
    level: 'branch',
    roots: 'IAM → Stylomastoid',
    activeSegments: ['cn-7'],
    downstreamNerveIds: ['facial-nerve'],
    directNerveRecordIds: ['facial-nerve'],
    eponymOrMechanism: 'Bell palsy, parotidectomy, petrous temporal fracture, or submandibular incision (marginal mandibular)',
    motorSummary: 'LMN ipsilateral paralysis of ALL facial expression muscles including forehead (orbicularis oculi, buccinator, orbicularis oris).',
    sensoryDeficit: 'Loss of taste to anterior 2/3 of tongue (chorda tympani) and hyperacusis (stapedius) if proximal to stylomastoid foramen.',
    clinicalPicture: 'Facial droop, inability to close eye (risk of exposure keratitis), loss of nasolabial fold and forehead creases.',
    source:
      'Cranial Foramina - Anatomical Features & 3D Model, TeachMeAnatomy; Facial Nerve (CN VII) - Course, Functions & 3D Model, TeachMeAnatomy; StatPearls: Facial Nerve Palsy; Parotid Gland - Position, Vasculature & 3D Model, TeachMeAnatomy; StatPearls: Facial Nerve Intratemporal Trauma; Submandibular Gland - Structure, Vasculature & 3D Model, TeachMeAnatomy; StatPearls: Facial Nerve Anatomy and Clinical Applications; StatPearls: Bell Palsy',
    status: 'draft',
  },
  {
    id: 'vestibulocochlear-nerve',
    region: 'head-neck',
    label: 'Vestibulocochlear nerve (CN VIII)',
    shortLabel: 'CN VIII',
    level: 'branch',
    roots: 'Internal acoustic meatus',
    activeSegments: ['cn-8'],
    downstreamNerveIds: ['vestibulocochlear-nerve'],
    directNerveRecordIds: ['vestibulocochlear-nerve'],
    eponymOrMechanism: 'Vestibular schwannoma (cerebellopontine angle tumour) or petrous fracture',
    motorSummary: 'None (purely special sensory for hearing and balance).',
    sensoryDeficit: 'Unilateral sensorineural hearing loss, tinnitus, and vestibular imbalance/vertigo.',
    clinicalPicture: 'CPA syndrome: progressive CN VIII loss followed by absent corneal reflex (CN V) and facial weakness (CN VII).',
    source:
      'Cranial Foramina - Anatomical Features & 3D Model, TeachMeAnatomy; StatPearls: Vestibular Schwannoma; Vestibulocochlear Nerve (CN VIII) - Balance & 3D Model, TeachMeAnatomy; StatPearls: Neuroanatomy, Cranial Nerve 8 (Vestibulocochlear); StatPearls: Acoustic Neuroma (Archived)',
    status: 'draft',
  },
  {
    id: 'glossopharyngeal-nerve',
    region: 'head-neck',
    label: 'Glossopharyngeal nerve (CN IX)',
    shortLabel: 'CN IX',
    level: 'branch',
    roots: 'Jugular foramen',
    activeSegments: ['cn-9', 'jug-foramen'],
    downstreamNerveIds: ['glossopharyngeal-nerve'],
    directNerveRecordIds: ['glossopharyngeal-nerve'],
    eponymOrMechanism: 'Jugular foramen syndrome (glomus jugulare tumour) or tonsillectomy bed injury',
    motorSummary: 'Stylopharyngeus (minimal isolated motor deficit); loss of parotid secretomotor output.',
    sensoryDeficit: 'Loss of sensation and taste on posterior 1/3 of tongue and absent afferent gag reflex.',
    clinicalPicture: 'Absent ipsilateral gag reflex on pharyngeal touch with preserved swallowing motor when CN X intact.',
    source:
      'Cranial Foramina - Anatomical Features & 3D Model, TeachMeAnatomy; StatPearls: Jugular Foramen Syndrome; StatPearls: Glomus Jugulare; StatPearls: Tonsillectomy; Glossopharyngeal Nerve (CN IX) - Course & 3D Model, TeachMeAnatomy; A Case of Isolated Unilateral Glossopharyngeal Nerve Palsy (Clin Med Res, PubMed abstract); Disorders of Cranial Nerves IX and X (PMC4239699, full text)',
    status: 'draft',
  },
  {
    id: 'vagus-nerve',
    region: 'head-neck',
    label: 'Vagus & recurrent laryngeal nerve (CN X)',
    shortLabel: 'CN X Vagus',
    level: 'branch',
    roots: 'Jugular foramen',
    activeSegments: ['cn-10', 'jug-foramen'],
    downstreamNerveIds: ['vagus-nerve', 'recurrent-laryngeal-nerve'],
    directNerveRecordIds: ['vagus-nerve', 'recurrent-laryngeal-nerve'],
    eponymOrMechanism: 'Thyroidectomy (RLN / external laryngeal), carotid endarterectomy, or apical lung tumour',
    motorSummary: 'Paralysis of posterior cricoarytenoid (sole vocal cord abductor) and pharyngeal/palatal muscles.',
    sensoryDeficit: 'Loss of laryngeal mucosa sensation above (SLN) or below (RLN) the vocal folds.',
    clinicalPicture: 'Unilateral RLN palsy → hoarseness & bovine cough; bilateral RLN palsy → adducted cords & acute airway stridor. High CN X palsy → uvula deviates AWAY from lesion.',
    source:
      'Cranial Foramina - Anatomical Features & 3D Model, TeachMeAnatomy; StatPearls: Anatomy, Thorax; StatPearls: Thyroidectomy; StatPearls: Carotid Endarterectomy; StatPearls: Lung Pancoast Tumor; StatPearls: Anatomy, Head and Neck: Laryngeal Muscles; StatPearls: Neuroanatomy, Nucleus Ambiguus; Vagus Nerve - TeachMeAnatomy; StatPearls: Neuroanatomy, Cranial Nerve 10 (Vagus Nerve); StatPearls: Anatomy, Head and Neck, Larynx Recurrent Laryngeal Nerve; StatPearls: Unilateral Vocal Fold Paralysis; Larynx - Cartilages, Muscles & 3D Model, TeachMeAnatomy',
    status: 'draft',
  },
  {
    id: 'accessory-nerve',
    region: 'head-neck',
    label: 'Spinal accessory nerve (CN XI)',
    shortLabel: 'CN XI',
    level: 'branch',
    roots: 'Jugular foramen',
    activeSegments: ['cn-11', 'jug-foramen'],
    downstreamNerveIds: ['accessory-nerve'],
    directNerveRecordIds: ['accessory-nerve'],
    eponymOrMechanism: 'Posterior triangle lymph node biopsy (superficial on levator scapulae) or radical neck dissection',
    motorSummary: 'Paralysis of trapezius. Sternocleidomastoid is spared in posterior triangle injury and is affected only if the nerve is damaged higher up.',
    sensoryDeficit: 'None — purely motor nerve.',
    clinicalPicture: 'Dropped shoulder, weakness of arm abduction above 90° and lateral scapular winging. Contralateral head turn is weak only if the nerve is damaged above the posterior triangle.',
    source:
      'Cranial Foramina - Anatomical Features & 3D Model, TeachMeAnatomy; StatPearls: Accessory Nerve Injury; StatPearls: Radical Neck Dissection; StatPearls: Neuroanatomy, Cranial Nerve 11 (Accessory); StatPearls: Anatomy, Head and Neck, Posterior Cervical Region; Accessory Nerve (CN XI) - Course, Motor Supply & 3D Model, TeachMeAnatomy; StatPearls: Winging of the Scapula',
    status: 'draft',
  },
  {
    id: 'hypoglossal-nerve',
    region: 'head-neck',
    label: 'Hypoglossal nerve (CN XII)',
    shortLabel: 'CN XII',
    level: 'branch',
    roots: 'Hypoglossal canal',
    activeSegments: ['cn-12'],
    downstreamNerveIds: ['hypoglossal-nerve'],
    directNerveRecordIds: ['hypoglossal-nerve'],
    eponymOrMechanism: 'Carotid endarterectomy or submandibular gland excision',
    motorSummary: 'Paralysis of ipsilateral genioglossus and all intrinsic/extrinsic tongue muscles (except palatoglossus).',
    sensoryDeficit: 'None — purely motor nerve.',
    clinicalPicture: 'Ipsilateral tongue wasting and fasciculation; protruded tongue deviates TOWARDS the side of the lesion.',
    source:
      'Hypoglossal Nerve (CN XII) - Course, Motor Supply & 3D Model, TeachMeAnatomy; StatPearls: Neuroanatomy, Cranial Nerve 12 (Hypoglossal); Submandibular Gland - Structure, Vasculature & 3D Model, TeachMeAnatomy; StatPearls: Anatomy, Head and Neck, Tongue',
    status: 'draft',
  },
  {
    id: 'cervical-sympathetic-trunk',
    region: 'head-neck',
    label: 'Cervical sympathetic trunk (Horner)',
    shortLabel: 'Sympathetic',
    level: 'trunk',
    roots: 'T1 → Sup. cervical',
    activeSegments: ['symp'],
    downstreamNerveIds: ['cervical-sympathetic-trunk'],
    directNerveRecordIds: ['cervical-sympathetic-trunk'],
    eponymOrMechanism: 'Pancoast tumour, carotid artery dissection, central line trauma, or T1 root avulsion',
    motorSummary: 'Loss of superior tarsal (Müller) smooth muscle and dilator pupillae.',
    sensoryDeficit: 'None; loss of sympathetic sudomotor fibres causes facial anhidrosis.',
    clinicalPicture: "Classic Horner's syndrome triad: ipsilateral partial ptosis, miosis (small pupil), and hemifacial anhidrosis.",
    source:
      'StatPearls: Horner Syndrome; StatPearls: Lung Pancoast Tumor; Horner Syndrome Caused by Central Venous Port Placement via the Internal Jugular Vein: A Case Report; StatPearls: Brachial Plexus Injuries; StatPearls: Harlequin Syndrome',
    status: 'draft',
  },
];

const THORAX_NODES: RegionalLesionNode[] = [
  {
    id: 'thorax-vagus-rln',
    region: 'thorax',
    label: 'Left vagus & recurrent laryngeal loop (CN X)',
    shortLabel: 'Vagus / Left RLN',
    level: 'branch',
    roots: 'CN X · T4 arch',
    activeSegments: ['th-vagus', 'th-rln'],
    downstreamNerveIds: ['vagus-nerve', 'recurrent-laryngeal-nerve'],
    directNerveRecordIds: ['vagus-nerve', 'recurrent-laryngeal-nerve'],
    extraHighlightIds: ['aortic-arch', 'oesophagus'],
    eponymOrMechanism: 'Left apical/hilar lung cancer, aortic arch aneurysm, or thoracic oesophagectomy',
    motorSummary: 'Left vocal fold paralysis (all intrinsic laryngeal muscles except cricothyroid); vagal trunk injury slows gastric emptying.',
    sensoryDeficit: 'Subglottic laryngeal mucosa sensation on the left.',
    clinicalPicture: 'Hoarseness and weak bovine cough in a smoker or thoracic aneurysm patient (Ortner cardiovocal syndrome if compressed by enlarged left atrium).',
    source:
      'StatPearls: Anatomy, Head and Neck, Larynx Recurrent Laryngeal Nerve; StatPearls: Anatomy, Head and Neck: Anterior Vagus Nerve; StatPearls: Traumatic Aortic Injuries; StatPearls: Recurrent Laryngeal Nerve Injury; StatPearls: Anatomy, Thorax; StatPearls: Unilateral Vocal Fold Paralysis; StatPearls: Gastroparesis; Vocal cord paralysis - GPnotebook; Bovine cough - GPnotebook; StatPearls: Cardiogenic Pulmonary Edema (Archived)',
    status: 'draft',
  },
  {
    id: 'thorax-diaphragm-phrenic',
    region: 'thorax',
    label: 'Phrenic nerve pathway (C3–C5 → Diaphragm)',
    shortLabel: 'Phrenic (C3–C5)',
    level: 'branch',
    roots: 'C3, C4, C5',
    activeSegments: ['th-phrenic'],
    downstreamNerveIds: [],
    directNerveRecordIds: [],
    extraHighlightIds: ['diaphragm', 'superior-vena-cava'],
    schematicOnlyInModel: true,
    eponymOrMechanism: 'Cardiac surgery cold cardioplegia, mediastinal tumour, or neck surgery on scalenus anterior',
    motorSummary: 'Unilateral hemidiaphragm paralysis (descends anterior to lung hilum on pericardium to supply diaphragm).',
    sensoryDeficit: 'Irritation of the central diaphragmatic pleura/peritoneum refers pain to the C4 shoulder tip (Kehr sign is this pain on the left, from blood under the left hemidiaphragm).',
    clinicalPicture: 'Elevated hemidiaphragm on CXR with paradoxical upward movement on sniff fluoroscopy.',
    source:
      'StatPearls: Anatomy, Thorax, Phrenic Nerves; StatPearls: Phrenic Nerve Injury; StatPearls: Unilateral Diaphragmatic Paralysis; StatPearls: Anatomy, Head and Neck: Cervical Nerves; StatPearls: Anatomy, Head and Neck: Interscalene Triangle; StatPearls: Anatomy, Thorax: Diaphragm; StatPearls: Physiology, Pleural Fluid; StatPearls: Acute Abdomen',
    status: 'draft',
  },
  {
    id: 'intercostal-nerves',
    region: 'thorax',
    label: 'Intercostal nerves (T1–T11 VAN bundle)',
    shortLabel: 'Intercostal (VAN)',
    level: 'branch',
    roots: 'T1–T11',
    activeSegments: ['th-ic'],
    downstreamNerveIds: ['intercostal-nerves'],
    directNerveRecordIds: ['intercostal-nerves'],
    eponymOrMechanism: 'Chest drain placed at inferior rib border, thoracotomy retraction, or rib fracture',
    motorSummary: 'Segmental paralysis of intercostal muscles (and abdominal wall muscles for T7–T11).',
    sensoryDeficit: 'Dermatomal band numbness or chronic post-thoracotomy neuropathic pain (T4 nipple, T6 xiphoid, T10 umbilicus).',
    clinicalPicture: 'Always insert chest drains just ABOVE the upper border of the lower rib to avoid the subcostal VAN neurovascular bundle.',
    source:
      'StatPearls: Anatomy, Thorax, Intercostal Nerves; StatPearls: Care of a Chest Tube; StatPearls: Intercostal Neuralgia; Electro-physiological evidence of intercostal nerve injury after thoracotomy: an experimental study in a sheep model - Zhang - Journal of Thoracic Disease; StatPearls: Thoracic Discogenic Syndrome; StatPearls: Anatomy, Abdomen and Pelvis: Abdomen',
    status: 'draft',
  },
  {
    id: 'thorax-sympathetic-chain',
    region: 'thorax',
    label: 'Thoracic sympathetic chain & stellate ganglion',
    shortLabel: 'Sympathetic chain',
    level: 'trunk',
    roots: 'T1–T12',
    activeSegments: ['th-symp'],
    downstreamNerveIds: ['cervical-sympathetic-trunk'],
    directNerveRecordIds: ['cervical-sympathetic-trunk'],
    extraHighlightIds: ['first-rib'],
    eponymOrMechanism: 'Pancoast tumour at lung apex or thoracoscopic T2–T3 sympathectomy for palmar hyperhidrosis',
    motorSummary: 'Loss of sympathetic vasomotor/sudomotor tone to the upper limb and face.',
    sensoryDeficit: 'No somatic sensory loss (the chain carries sympathetic efferents and visceral afferents).',
    clinicalPicture: "Horner's syndrome if stellate/T1 ganglion is damaged; warm, dry hands after T2–T3 sympathectomy.",
    source:
      'StatPearls: Anatomy, Thorax; StatPearls: Neuroanatomy, Stellate Ganglion; Novel Full-Length Dissection of the Sympathetic Chain and Spinal Cord From T1-L1 in a Human Cadaver; StatPearls: Lung Pancoast Tumor; StatPearls: Neuroanatomy, Sympathetic Nervous System; Thoracic endoscopic T2-T3 sympathectomy in palmar hyperhidrosis: experience of 112 cases (Surg Today 1993, PubMed abstract); StatPearls: Horner Syndrome; StatPearls: Sympathetic Nerve Block; Thoracoscopic sympathectomy for primary palmar hyperhidrosis: resection versus transection (World J Surg 2007, PubMed abstract)',
    status: 'draft',
  },
];

/** Wording for the female body, where the male text names male anatomy. */
const FEMALE_NODE_TEXT: Record<string, Partial<RegionalLesionNode>> = {
  'ilioinguinal-nerve': {
    eponymOrMechanism: 'Open Lichtenstein inguinal hernia repair (mesh entrapment beside the round ligament)',
    sensoryDeficit: 'Upper medial thigh, mons pubis and front of the labium majus.',
    clinicalPicture: 'A common cause of chronic post-herniorrhaphy groin neuralgia (burning pain radiating to the labium majus).',
  },
  'genitofemoral-nerve': {
    motorSummary: 'No weakness to test. The cremasteric reflex is tested only in males.',
    sensoryDeficit: 'Skin over the femoral triangle (femoral branch), and the mons pubis and labium majus (genital branch).',
    clinicalPicture: 'Paraesthesia of the groin, labium majus and anterior thigh after laparoscopic hernia repair.',
  },
};

const ABDOMEN_PELVIS_NODES: RegionalLesionNode[] = [
  {
    id: 'ilioinguinal-nerve',
    region: 'abdomen-pelvis',
    label: 'Ilioinguinal nerve (L1)',
    shortLabel: 'Ilioinguinal',
    level: 'branch',
    roots: 'L1',
    activeSegments: ['ab-l1', 'ab-ilioing'],
    downstreamNerveIds: ['ilioinguinal-nerve'],
    directNerveRecordIds: ['ilioinguinal-nerve'],
    extraHighlightIds: ['external-oblique', 'internal-oblique'],
    eponymOrMechanism: 'Open Lichtenstein inguinal hernia repair (mesh entrapment on anterior cord surface)',
    motorSummary: 'Minor lower fibres of internal oblique and transversus abdominis (conjoint tendon).',
    sensoryDeficit: 'Upper medial thigh, root of penis, and anterior scrotum or labium majus.',
    clinicalPicture: 'A recognised cause of chronic groin neuralgia after hernia repair (burning pain that can reach the scrotum/labium).',
    source:
      'StatPearls: Anatomy, Anterolateral Abdominal Wall Nerves; StatPearls: Anatomy, Abdomen and Pelvis: Inguinal Region (Inguinal Canal); StatPearls: Ilioinguinal Neuralgia; StatPearls: Anatomy, Abdomen and Pelvis: Anterolateral Abdominal Wall; Long-term outcome following ilioinguinal neurectomy for chronic pain. (J Neurosurg 2010, PubMed abstract); Effectiveness of multiple neurectomies to prevent chronic groin pain after tension-free hernia repair (Int Surg 2010, PubMed abstract)',
    status: 'draft',
  },
  {
    id: 'iliohypogastric-nerve',
    region: 'abdomen-pelvis',
    label: 'Iliohypogastric nerve (L1)',
    shortLabel: 'Iliohypogastric',
    level: 'branch',
    roots: 'L1',
    activeSegments: ['ab-l1', 'ab-iliohypo'],
    downstreamNerveIds: ['iliohypogastric-nerve'],
    directNerveRecordIds: ['iliohypogastric-nerve'],
    extraHighlightIds: ['transversus-abdominis'],
    eponymOrMechanism: 'Pfannenstiel incision, Lanz/gridiron appendicectomy, or laparoscopic port placement',
    motorSummary: 'Weakness of the lower fibres of internal oblique and transversus abdominis.',
    sensoryDeficit: 'Suprapubic skin and superolateral gluteal skin.',
    clinicalPicture: 'Suprapubic and groin neuropathic pain or numbness after lower abdominal surgery.',
    source:
      'StatPearls: Anatomy, Anterolateral Abdominal Wall Nerves; Nerve entrapment after Pfannenstiel incision. (Am J Obstet Gynecol 1987, PubMed abstract); The iliohypogastric and ilioinguinal nerves. Distribution in the abdominal wall, danger areas in surgical incisions in the inguinal and pubic regions and reflected visceral pain in their dermatomes. (Surg Radiol Anat 1988, PubMed abstract); StatPearls: Surgical Access Incisions; StatPearls: Anatomy, Abdomen and Pelvis, Posterior Abdominal Wall Nerves; StatPearls: Ilioinguinal Neuralgia',
    status: 'draft',
  },
  {
    id: 'genitofemoral-nerve',
    region: 'abdomen-pelvis',
    label: 'Genitofemoral nerve (L1–L2)',
    shortLabel: 'Genitofemoral',
    level: 'branch',
    roots: 'L1, L2',
    activeSegments: ['ab-l1', 'ab-l2', 'ab-genfem'],
    downstreamNerveIds: ['genitofemoral-nerve'],
    directNerveRecordIds: ['genitofemoral-nerve'],
    eponymOrMechanism: 'Laparoscopic TEP/TAPP hernia mesh tacking in the "triangle of pain" or psoas abscess',
    motorSummary: 'Loss of cremaster muscle contraction (efferent limb of the cremasteric reflex).',
    sensoryDeficit: 'Skin over the femoral triangle (femoral branch) and anterior scrotum/labium (genital branch).',
    clinicalPicture: 'Absent cremasteric reflex with groin/anterior thigh paraesthesia after laparoscopic hernia repair.',
    source:
      'StatPearls: Anatomy, Abdomen and Pelvis: Genitofemoral Nerve; StatPearls: Minimally Invasive Inguinal Hernia Repair; Tack entrapment of the ilioinguinal nerve during laparoscopic hernia repair. (J Laparoendosc Adv Surg Tech A 1999, PubMed abstract); StatPearls: Genitofemoral Neuralgia; StatPearls: Anatomy, Back, Lumbar Plexus; StatPearls: Lumbar Plexus Block; StatPearls: Anatomy, Abdomen and Pelvis, Posterior Abdominal Wall Nerves; Laparoscopic identification of preperitoneal nerve anatomy in the inguinal area. (Surg Endosc 1994, PubMed abstract)',
    status: 'draft',
  },
  {
    id: 'pudendal-nerve',
    region: 'abdomen-pelvis',
    label: 'Pudendal nerve (S2–S4)',
    shortLabel: 'Pudendal',
    level: 'branch',
    roots: 'S2, S3, S4',
    activeSegments: ['ab-s234', 'ab-pud'],
    downstreamNerveIds: ['pudendal-nerve'],
    directNerveRecordIds: ['pudendal-nerve'],
    eponymOrMechanism: 'Obstetric stretch injury, pelvic floor surgery, or compression at the ischial spine or in Alcock\'s canal',
    motorSummary: 'Weakness of external anal sphincter, external urethral sphincter, and perineal muscles.',
    sensoryDeficit: 'Perineum, external genitalia, and anal canal BELOW the dentate line.',
    clinicalPicture: 'Faecal/urinary stress incontinence and perineal sensory loss; blocked transvaginally at the ischial spine.',
    source:
      'StatPearls: Anatomy, Abdomen and Pelvis, Pudendal Nerve; StatPearls: Pudendal Nerve Entrapment Syndrome; StatPearls: Pudendal Nerve Block; Electrical stimulation of the pudendal nerve promotes neuroregeneration and functional recovery from stress urinary incontinence in a rat model. (Am J Physiol Renal Physiol 2018, PubMed abstract)',
    status: 'draft',
  },
  {
    id: 'cauda-equina',
    region: 'abdomen-pelvis',
    label: 'Cauda equina (L2–Co1 roots)',
    shortLabel: 'Cauda equina',
    level: 'root',
    roots: 'L2–S5 and the coccygeal nerve (Co1)',
    activeSegments: ['ab-l1', 'ab-l2', 'ab-s234', 'ab-cauda'],
    downstreamNerveIds: ['cauda-equina', 'pudendal-nerve'],
    directNerveRecordIds: ['cauda-equina'],
    extraHighlightIds: ['lumbar-vertebrae', 'urinary-bladder'],
    eponymOrMechanism: 'Acute central L4/L5 or L5/S1 intervertebral disc herniation, epidural abscess, or metastasis',
    motorSummary: 'Lower motor neuron bilateral leg weakness and reduced/absent resting & voluntary anal sphincter tone.',
    sensoryDeficit: 'Saddle anaesthesia (S2–S4 perianal, perineal, and inner buttock skin).',
    clinicalPicture: 'Surgical emergency: painless urinary retention with overflow incontinence + saddle numbness + bilateral sciatica → urgent MRI & decompression.',
    source:
      'StatPearls: Anatomy, Back, Lumbar Spine; StatPearls: Cauda Equina and Conus Medullaris Syndromes; Body mass index has an impact on preoperative symptoms but not clinical outcome in acute cauda equina syndrome. (Sci Rep 2021, PubMed abstract); StatPearls: Anatomy, Back, Cauda Equina; StatPearls: Neoplastic Lumbosacral Plexopathy; StatPearls: Physiology, Spinal Cord; StatPearls: Anatomy, Back, Intervertebral Discs; Evaluation and management of cauda equina syndrome in the emergency department. (Am J Emerg Med 2020, PubMed abstract); StatPearls: Spinal Osteoarthritis; StatPearls: Nucleus Pulposus Herniation (Archived)',
    status: 'draft',
  },
];

const BACK_SPINE_NODES: RegionalLesionNode[] = [
  {
    id: 'spine-brown-sequard',
    region: 'back-spine',
    label: 'Brown–Séquard syndrome (cord hemisection)',
    shortLabel: 'Brown–Séquard',
    level: 'trunk',
    roots: 'Lateral half of cord',
    activeSegments: ['sp-cst', 'sp-dc', 'sp-stt'],
    downstreamNerveIds: ['spinal-cord-tracts'],
    directNerveRecordIds: ['spinal-cord-tracts'],
    extraHighlightIds: ['thoracic-vertebrae'],
    eponymOrMechanism: 'Penetrating spinal injury (stab/gunshot) or asymmetric extradural mass',
    motorSummary: 'Ipsilateral upper motor neuron paralysis (lateral corticospinal tract) below the level of injury.',
    sensoryDeficit: 'Ipsilateral loss of vibration/proprioception (dorsal columns) + contralateral loss of pain/temperature (spinothalamic) starting 1–2 levels below.',
    clinicalPicture: 'Classic dissociated sensory loss with ipsilateral spastic hemiparesis — best prognosis of incomplete cord syndromes.',
    source:
      'StatPearls: Anatomy, Back, Spinal Cord (Archived); StatPearls: Brown-Séquard Syndrome; StatPearls: Spinal Cord Injuries; Incomplete Spinal Cord Injuries - Spine - Orthobullets',
    status: 'draft',
  },
  {
    id: 'spine-anterior-cord',
    region: 'back-spine',
    label: 'Anterior cord syndrome (anterior spinal artery)',
    shortLabel: 'Anterior cord',
    level: 'trunk',
    roots: 'Anterior 2/3 of cord',
    activeSegments: ['sp-cst', 'sp-stt'],
    downstreamNerveIds: ['spinal-cord-tracts'],
    directNerveRecordIds: ['spinal-cord-tracts'],
    extraHighlightIds: ['thoracic-vertebrae'],
    eponymOrMechanism: 'Thoracoabdominal aortic aneurysm repair (artery of Adamkiewicz) or flexion burst fracture',
    motorSummary: 'Bilateral loss of motor power below the lesion (bilateral corticospinal tracts).',
    sensoryDeficit: 'Bilateral loss of pain and temperature (spinothalamic tracts); vibration and proprioception (dorsal columns) are SPARED.',
    clinicalPicture: 'Worst prognosis of incomplete spinal cord syndromes; dorsal columns survive via paired posterior spinal arteries.',
    source:
      'StatPearls: Anterior Spinal Artery Syndrome; StatPearls: Anterior Cord Syndrome (Ventral Cord Syndrome); Incomplete Spinal Cord Injuries - Spine - Orthobullets; StatPearls: Spinal Cord Injuries; StatPearls: Neuroanatomy, Spinal Cord Arteries',
    status: 'draft',
  },
  {
    id: 'spine-central-cord',
    region: 'back-spine',
    label: 'Central cord syndrome (cervical hyperextension)',
    shortLabel: 'Central cord',
    level: 'trunk',
    roots: 'Cervical cord, most often C4–T1 (central)',
    activeSegments: ['sp-cst', 'sp-stt'],
    downstreamNerveIds: ['spinal-cord-tracts'],
    directNerveRecordIds: ['spinal-cord-tracts'],
    extraHighlightIds: ['cervical-vertebrae'],
    eponymOrMechanism: 'Hyperextension fall in an older patient with cervical spondylosis (buckling of ligamentum flavum)',
    motorSummary: 'Upper-limb weakness disproportionately GREATER than lower-limb weakness (probably because the lateral corticospinal tract mainly serves the hand and upper limb).',
    sensoryDeficit: 'Cape-like loss of pain and temperature across the shoulders/arms (decussating anterior white commissure fibres).',
    clinicalPicture: 'Most common incomplete spinal cord injury; variable bladder dysfunction with sacral sparing.',
    source:
      'StatPearls: Central Cord Syndrome; Acute Traumatic Central Cord Syndrome: Etiology, Pathophysiology, Clinical Manifestation, and Treatment (Praxis 2021, PubMed abstract); Incomplete Spinal Cord Injuries - Spine - Orthobullets; StatPearls: Neuroanatomy, Anterior White Commissure',
    status: 'draft',
  },
  {
    id: 'spine-cauda-equina',
    region: 'back-spine',
    label: 'Cauda equina syndrome (L2–S5 roots)',
    shortLabel: 'Cauda equina',
    level: 'root',
    roots: 'Below conus (L1/L2)',
    activeSegments: ['sp-cauda'],
    downstreamNerveIds: ['cauda-equina'],
    directNerveRecordIds: ['cauda-equina'],
    extraHighlightIds: ['lumbar-vertebrae'],
    eponymOrMechanism: 'Acute central L4/L5 or L5/S1 disc prolapse, epidural abscess, or metastatic compression',
    motorSummary: 'Lower motor neuron bilateral leg weakness, reduced ankle jerks, and lax anal sphincter tone.',
    sensoryDeficit: 'Saddle anaesthesia across S2–S4 perianal, perineal, and inner buttock dermatomes.',
    clinicalPicture: 'Neurosurgical emergency: painless urinary retention + saddle numbness + bilateral sciatica → urgent MRI & surgical decompression.',
    source:
      'StatPearls: Anatomy, Back, Cauda Equina; StatPearls: Cauda Equina and Conus Medullaris Syndromes; StatPearls: Disk Herniation; StatPearls: Cervical Injury; StatPearls: Low Back Pain: Evaluation and Management',
    status: 'draft',
  },
];

export const ALL_LESION_NODES: RegionalLesionNode[] = [
  ...UPPER_LIMB_NODES,
  ...LOWER_LIMB_NODES,
  ...HEAD_NECK_NODES,
  ...THORAX_NODES,
  ...ABDOMEN_PELVIS_NODES.map((n) => (IS_FEMALE ? { ...n, ...FEMALE_NODE_TEXT[n.id] } : n)),
  ...BACK_SPINE_NODES,
];

const lesionById = new Map<string, RegionalLesionNode>(ALL_LESION_NODES.map((n) => [n.id, n]));

export function getLesionNodesForRegion(region: CuratedRegionId): RegionalLesionNode[] {
  return ALL_LESION_NODES.filter((n) => n.region === region);
}

export function getRegionalLesionById(id: string): RegionalLesionNode | null {
  return lesionById.get(id) ?? null;
}

export function getNerveMapRegionMeta(region: CuratedRegionId): NerveMapRegionMeta {
  return NERVE_MAP_REGIONS.find((r) => r.id === region) ?? NERVE_MAP_REGIONS[0];
}

export function getAffectedMusclesForRegionalLesion(
  lesionId: string
): Array<{ id: string; name: string; extent?: string }> {
  const node = getRegionalLesionById(lesionId);
  if (!node) return [];

  const muscles = new Map<string, { id: string; name: string; extent?: string }>();
  for (const nerveId of node.downstreamNerveIds) {
    for (const { sourceRecord, fact } of getReverseRelations(nerveId, 'innervated_by')) {
      if (!muscles.has(sourceRecord.id)) {
        muscles.set(sourceRecord.id, {
          id: sourceRecord.id,
          name: sourceRecord.name,
          extent: fact.extent,
        });
      }
    }
  }
  return Array.from(muscles.values());
}

export function resolveRegionalLesionHighlights(lesionId: string): {
  primaryMeshBases: Set<string>;
  relatedMeshBases: Set<string>;
  xrayNerveMeshBases: Set<string>;
  hasFocus: boolean;
} {
  const primaryMeshBases = new Set<string>();
  const relatedMeshBases = new Set<string>();
  const xrayNerveMeshBases = new Set<string>();

  const node = getRegionalLesionById(lesionId);
  if (!node) {
    return { primaryMeshBases, relatedMeshBases, xrayNerveMeshBases, hasFocus: false };
  }

  for (const nid of [...node.directNerveRecordIds, ...node.downstreamNerveIds]) {
    const rec = getStructureById(nid);
    if (!rec) continue;
    for (const m of rec.meshes) {
      primaryMeshBases.add(m);
      if (rec.type === 'nerve') xrayNerveMeshBases.add(m);
    }
  }

  for (const extraId of node.extraHighlightIds ?? []) {
    const rec = getStructureById(extraId);
    if (!rec) continue;
    for (const m of rec.meshes) {
      relatedMeshBases.add(m);
    }
  }

  for (const mItem of getAffectedMusclesForRegionalLesion(lesionId)) {
    const rec = getStructureById(mItem.id);
    if (!rec) continue;
    for (const m of rec.meshes) {
      relatedMeshBases.add(m);
    }
  }

  return {
    primaryMeshBases,
    relatedMeshBases,
    xrayNerveMeshBases,
    hasFocus: primaryMeshBases.size > 0 || relatedMeshBases.size > 0,
  };
}

export function mapStructureToRegionalLesion(
  structureId: string
): { region: CuratedRegionId; lesionId: string } | null {
  const direct = getRegionalLesionById(structureId);
  if (direct) return { region: direct.region, lesionId: direct.id };

  const rec = getStructureById(structureId);
  if (!rec) return null;

  if (rec.type === 'muscle') {
    const inn = rec.facts.find((f) => f.relation === 'innervated_by');
    if (inn) {
      const targetNode = getRegionalLesionById(inn.target);
      if (targetNode) return { region: targetNode.region, lesionId: targetNode.id };
      const owner = ALL_LESION_NODES.find((n) => n.downstreamNerveIds.includes(inn.target));
      if (owner) return { region: owner.region, lesionId: owner.id };
    }
  }

  if (rec.type === 'nerve') {
    const owner = ALL_LESION_NODES.find(
      (n) => n.directNerveRecordIds.includes(rec.id) || n.downstreamNerveIds.includes(rec.id)
    );
    if (owner) return { region: owner.region, lesionId: owner.id };
  }

  return null;
}
