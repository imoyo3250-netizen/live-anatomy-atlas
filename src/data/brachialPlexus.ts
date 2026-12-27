import { getReverseRelations, getStructureById } from '../lib/anatomyGraph';

export interface PlexusLesionNode {
  id: string;
  label: string;
  shortLabel: string;
  level: 'root' | 'trunk' | 'cord' | 'branch';
  roots: string;
  /** SVG path segment keys illuminated when this node is selected */
  activeSegments: string[];
  /** Nerve record IDs in our anatomy graph that are downstream of (or equal to) this lesion */
  downstreamNerveIds: string[];
  /** Optional structure IDs on the 3D model to also highlight as primary nerve meshes */
  directNerveRecordIds: string[];
  /** True if this cord segment is absent by name in Z-Anatomy Startup.blend */
  schematicOnlyInModel?: boolean;
  eponymOrMechanism: string;
  motorSummary: string;
  sensoryDeficit: string;
  clinicalPicture: string;
  source: string;
  status: 'draft' | 'reviewed';
}

export const BRACHIAL_PLEXUS_NODES: PlexusLesionNode[] = [
  {
    id: 'superior-trunk',
    label: 'Superior trunk (C5–C6)',
    shortLabel: 'Superior trunk',
    level: 'trunk',
    roots: 'C5, C6',
    activeSegments: [
      'r-c5',
      'r-c6',
      't-sup',
      'd-sup-ant',
      'd-sup-post',
      'c-lat',
      'c-post',
      'b-suprascap',
      'b-mcn',
      'b-axil',
      'b-rad',
      'b-med-lat',
    ],
    downstreamNerveIds: [
      'suprascapular-nerve',
      'subclavian-nerve',
      'axillary-nerve',
      'musculocutaneous-nerve',
    ],
    directNerveRecordIds: [
      'superior-trunk',
      'suprascapular-nerve',
      'axillary-nerve',
      'musculocutaneous-nerve',
    ],
    eponymOrMechanism: "Erb–Duchenne palsy (Erb's point traction widening neck–shoulder angle)",
    motorSummary:
      'Loss of shoulder abduction (deltoid, supraspinatus), lateral rotation (infraspinatus, teres minor), elbow flexion (biceps, brachialis, brachioradialis), and forearm supination.',
    sensoryDeficit: 'Lateral shoulder (C5 regimental badge) and lateral forearm/thumb (C6).',
    clinicalPicture:
      'Classic "waiter\'s tip" posture: arm hangs adducted, internally rotated, elbow extended, forearm pronated. Hand intrinsics spared.',
    source:
      'StatPearls: Erb Palsy; StatPearls: Anatomy, Head and Neck: Cervical Nerves; Brachial Plexus Compressive/Entrapment, PM&R KnowledgeNow (AAPM&R); The Brachial Plexus, TeachMeAnatomy; StatPearls: Anatomy, Shoulder and Upper Limb, Nerves; StatPearls: Cervical Injury; StatPearls: Anatomy, Shoulder and Upper Limb, Brachial Plexus',
    status: 'draft',
  },
  {
    id: 'inferior-trunk',
    label: 'Inferior trunk (C8–T1)',
    shortLabel: 'Inferior trunk',
    level: 'trunk',
    roots: 'C8, T1',
    activeSegments: ['r-c8', 'r-t1', 't-inf', 'd-inf-ant', 'c-med', 'b-uln', 'b-med-med', 'b-mabc'],
    downstreamNerveIds: ['ulnar-nerve', 'deep-ulnar-nerve', 'medial-pectoral-nerve'],
    directNerveRecordIds: ['inferior-trunk', 'ulnar-nerve', 'deep-ulnar-nerve', 'medial-antebrachial-cutaneous-nerve'],
    eponymOrMechanism: 'Klumpke palsy (forced hyperabduction, cervical rib, or Pancoast apical lung tumour)',
    motorSummary:
      'Paralysis and wasting of ALL intrinsic muscles of the hand (thenar, hypothenar, lumbricals, interossei) plus weakness of long finger flexors.',
    sensoryDeficit: 'Medial arm, medial forearm (T1), and ulnar 1½ digits (C8).',
    clinicalPicture:
      'Total claw hand (all digits hyperextended at MCPs and flexed at IPs). May include ipsilateral Horner syndrome if T1 sympathetic fibres are avulsed.',
    source:
      'StatPearls: Erb Palsy; StatPearls: Klumpke Palsy; StatPearls: Anatomy, Shoulder and Upper Limb, Brachial Plexus; StatPearls: Anatomy, Shoulder and Upper Limb, Ulnar Nerve; Brachial Plexus Compressive/Entrapment, PM&R KnowledgeNow (AAPM&R); StatPearls: Thoracic Discogenic Syndrome; StatPearls: Anatomy, Shoulder and Upper Limb, Cutaneous Innervation; StatPearls: Cervical Injury; StatPearls: Brachial Plexus Injuries',
    status: 'draft',
  },
  {
    id: 'lateral-cord',
    label: 'Lateral cord (C5–C7)',
    shortLabel: 'Lateral cord',
    level: 'cord',
    roots: 'C5, C6, C7',
    activeSegments: ['r-c5', 'r-c6', 'r-c7', 't-sup', 't-mid', 'd-sup-ant', 'd-mid-ant', 'c-lat', 'b-mcn', 'b-med-lat'],
    downstreamNerveIds: ['lateral-pectoral-nerve', 'musculocutaneous-nerve'],
    directNerveRecordIds: ['musculocutaneous-nerve', 'lateral-pectoral-nerve', 'median-nerve'],
    schematicOnlyInModel: true,
    eponymOrMechanism: 'Infraclavicular injury / shoulder dislocation',
    motorSummary:
      'Complete loss of anterior arm flexors (coracobrachialis, biceps, most of brachialis) plus lateral-root median forearm flexors/pronators (pronator teres, FCR). Intrinsic hand muscles spared (C8–T1 via medial cord).',
    sensoryDeficit: 'Lateral forearm (MCN) and radial hand/digits 1–3 (median lateral root).',
    clinicalPicture:
      'Weak elbow flexion/supination and forearm pronation with preserved thenar and hand intrinsic strength.',
    source:
      'StatPearls: Anatomy, Medial Antebrachial Cutaneous Nerve; Injury Patterns, Imaging Findings, and Prognosis for Muscle Strength Recovery in Surgical Infraclavicular Brachial Plexus Injuries, J Hand Surg Glob Online; Brachial Plexus Compressive/Entrapment, PM&R KnowledgeNow (AAPM&R); StatPearls: Electrodiagnostic Evaluation of Brachial Plexopathies; StatPearls: Anatomy, Shoulder and Upper Limb, Arm Nerves; StatPearls: Anatomy, Shoulder and Upper Limb, Nerves; The Musculocutaneous Nerve, TeachMeAnatomy; Brachial neuropathies, Washington University Neuromuscular Disease Center',
    status: 'draft',
  },
  {
    id: 'posterior-cord',
    label: 'Posterior cord (C5–T1)',
    shortLabel: 'Posterior cord',
    level: 'cord',
    roots: 'C5–T1',
    activeSegments: [
      'r-c5',
      'r-c6',
      'r-c7',
      'r-c8',
      'r-t1',
      't-sup',
      't-mid',
      't-inf',
      'd-sup-post',
      'd-mid-post',
      'd-inf-post',
      'c-post',
      'b-axil',
      'b-rad',
      'b-pin',
    ],
    downstreamNerveIds: [
      'superior-subscapular-nerve',
      'inferior-subscapular-nerve',
      'thoracodorsal-nerve',
      'axillary-nerve',
      'radial-nerve',
      'posterior-interosseous-nerve',
    ],
    directNerveRecordIds: [
      'posterior-cord',
      'axillary-nerve',
      'radial-nerve',
      'posterior-interosseous-nerve',
      'thoracodorsal-nerve',
    ],
    eponymOrMechanism: 'Axillary trauma / crutch compression / inferior humeral head dislocation',
    motorSummary:
      'Paralysis of deltoid, teres minor, subscapularis, teres major, latissimus dorsi, triceps, and all wrist/finger extensors.',
    sensoryDeficit: 'Regimental badge area (axillary), posterior arm/forearm, and 1st dorsal web space (radial).',
    clinicalPicture:
      'Combined axillary + high radial deficit: inability to abduct arm >15°, loss of elbow extension, and complete wrist/finger drop.',
    source:
      'StatPearls: Anatomy, Shoulder and Upper Limb, Nerves; Brachial Plexopathy: Differential Diagnosis and Treatment, PM&R KnowledgeNow (AAPM&R); StatPearls: Inferior Shoulder Dislocations; StatPearls: Electrodiagnostic Evaluation of Brachial Plexopathies; StatPearls: Anatomy, Shoulder and Upper Limb, Axillary Nerve; StatPearls: Anatomy, Head and Neck: Brachial Plexus; StatPearls: Anatomy, Thorax, Thoracodorsal Nerves; Brachial Plexus Compressive/Entrapment, PM&R KnowledgeNow (AAPM&R); The Radial Nerve, TeachMeAnatomy; StatPearls: Axillary Nerve Injury; StatPearls: Distal Radius Fractures; The Axillary Nerve, TeachMeAnatomy',
    status: 'draft',
  },
  {
    id: 'medial-cord',
    label: 'Medial cord (C8–T1)',
    shortLabel: 'Medial cord',
    level: 'cord',
    roots: 'C8, T1',
    activeSegments: ['r-c8', 'r-t1', 't-inf', 'd-inf-ant', 'c-med', 'b-uln', 'b-med-med', 'b-mabc'],
    downstreamNerveIds: ['medial-pectoral-nerve', 'ulnar-nerve', 'deep-ulnar-nerve'],
    directNerveRecordIds: ['ulnar-nerve', 'deep-ulnar-nerve', 'medial-pectoral-nerve', 'medial-antebrachial-cutaneous-nerve'],
    schematicOnlyInModel: true,
    eponymOrMechanism: 'Infraclavicular injury / clavicular fracture / anterior shoulder dislocation',
    motorSummary:
      'Loss of all ulnar-innervated muscles plus C8–T1 median muscles (thenar LOAF, FDP, FPL, pronator quadratus) and pectoralis minor.',
    sensoryDeficit: 'Medial arm, medial forearm, and ulnar 1½ digits.',
    clinicalPicture: 'Closely resembles a lower-trunk (Klumpke) palsy, with weak ulnar and C8–T1 median muscles, but the radial C8 fibres are spared. Horner\'s syndrome points to a T1 injury nearer the spine.',
    source:
      'StatPearls: Anatomy, Medial Antebrachial Cutaneous Nerve; Brachial Plexus Compressive/Entrapment, PM&R KnowledgeNow (AAPM&R); Injury Patterns, Imaging Findings, and Prognosis for Muscle Strength Recovery in Surgical Infraclavicular Brachial Plexus Injuries, J Hand Surg Glob Online; Brachial neuropathies, Washington University Neuromuscular Disease Center; StatPearls: Anatomy, Head and Neck: Cervical Nerves; StatPearls: Anatomy, Shoulder and Upper Limb, Proximal Radio-Ulnar Joint; StatPearls: Electrodiagnostic Evaluation of Brachial Plexopathies; Nerve supply of the upper limb (BJA Education, 2021); Brachial plexus injury review (2014)',
    status: 'draft',
  },
  {
    id: 'long-thoracic-nerve',
    label: 'Long thoracic nerve (C5–C7)',
    shortLabel: 'Long thoracic',
    level: 'root',
    roots: 'C5, C6, C7',
    activeSegments: ['r-c5', 'r-c6', 'r-c7', 'b-ltn'],
    downstreamNerveIds: ['long-thoracic-nerve'],
    directNerveRecordIds: ['long-thoracic-nerve'],
    eponymOrMechanism: 'Axillary lymph node dissection, mastectomy, or chest drain insertion (mid-axillary line)',
    motorSummary: 'Isolated paralysis of serratus anterior.',
    sensoryDeficit: 'None (purely motor nerve).',
    clinicalPicture: 'Medial winging of the scapula when pushing anteriorly against a wall and often an inability to abduct the arm above 90°.',
    source:
      'StatPearls: Anatomy, Head and Neck: Brachial Plexus; StatPearls: Winging of the Scapula; StatPearls: Anatomy, Thorax, Long Thoracic Nerve; Long Thoracic Nerve, TeachMeAnatomy; Long thoracic nerve injury, 50 operations (Nath, 2007); StatPearls: Anatomy, Shoulder and Upper Limb, Nerves; StatPearls: Anatomy, Shoulder and Upper Limb, Brachial Plexus',
    status: 'draft',
  },
  {
    id: 'suprascapular-nerve',
    label: 'Suprascapular nerve (C5–C6)',
    shortLabel: 'Suprascapular',
    level: 'trunk',
    roots: 'C5, C6',
    activeSegments: ['r-c5', 'r-c6', 't-sup', 'b-suprascap'],
    downstreamNerveIds: ['suprascapular-nerve'],
    directNerveRecordIds: ['suprascapular-nerve'],
    eponymOrMechanism: 'Entrapment at suprascapular notch (both) or spinoglenoid notch cyst (infraspinatus only)',
    motorSummary: 'Weakness of initiation of abduction (supraspinatus) and external rotation (infraspinatus).',
    sensoryDeficit: 'Usually no skin loss (a skin branch was found in about 15% of limbs in one study); sensory branches go to the acromioclavicular and glenohumeral joints.',
    clinicalPicture: 'Visible wasting in supraspinous and/or infraspinous fossae on posterior inspection.',
    source:
      'StatPearls: Anatomy, Head and Neck: Brachial Plexus; StatPearls: Anatomy, Shoulder and Upper Limb, Infraspinatus Muscle; StatPearls: Anatomy, Shoulder and Upper Limb, Nerves; StatPearls: Suprascapular Nerve Injury; StatPearls: Suprascapular Nerve Block; StatPearls: Anatomy, Shoulder and Upper Limb, Suprascapular Nerve; The cutaneous branch of the human suprascapular nerve (J Anat 1994)',
    status: 'draft',
  },
  {
    id: 'musculocutaneous-nerve',
    label: 'Musculocutaneous nerve (C5–C7)',
    shortLabel: 'Musculocutaneous',
    level: 'branch',
    roots: 'C5, C6, C7',
    activeSegments: ['r-c5', 'r-c6', 'r-c7', 't-sup', 't-mid', 'd-sup-ant', 'd-mid-ant', 'c-lat', 'b-mcn'],
    downstreamNerveIds: ['musculocutaneous-nerve'],
    directNerveRecordIds: ['musculocutaneous-nerve'],
    eponymOrMechanism: 'Coracoid retraction during anterior shoulder surgery (e.g. Latarjet procedure)',
    motorSummary: 'Weakness of coracobrachialis, biceps brachii, and main medial belly of brachialis.',
    sensoryDeficit: 'Lateral forearm (lateral cutaneous nerve of forearm).',
    clinicalPicture:
      'Marked weakness of supination with the elbow flexed, weakened elbow flexion (brachioradialis partly compensates), and diminished biceps jerk (C5–C6).',
    source:
      'The Musculocutaneous Nerve, TeachMeAnatomy; Neurologic Complications in Shoulder Surgery, J Am Acad Orthop Surg Glob Res Rev, 2026; StatPearls: Anatomy, Shoulder and Upper Limb, Arm Nerves; StatPearls: Biceps Tendon Rupture; StatPearls: Anatomy, Shoulder and Upper Limb, Nerves; StatPearls: Physiology, Deep Tendon Reflexes; StatPearls: Brachioradialis Reflex',
    status: 'draft',
  },
  {
    id: 'axillary-nerve',
    label: 'Axillary nerve (C5–C6)',
    shortLabel: 'Axillary',
    level: 'branch',
    roots: 'C5, C6',
    activeSegments: ['r-c5', 'r-c6', 't-sup', 'd-sup-post', 'c-post', 'b-axil'],
    downstreamNerveIds: ['axillary-nerve'],
    directNerveRecordIds: ['axillary-nerve'],
    eponymOrMechanism: 'Anterior glenohumeral dislocation or surgical neck fracture of the humerus',
    motorSummary: 'Paralysis of deltoid and teres minor.',
    sensoryDeficit: '"Regimental badge" patch over the lower lateral deltoid.',
    clinicalPicture:
      'Inability to abduct the arm beyond 15° (supraspinatus still initiates 0–15°), flattened shoulder contour, and loss of regimental badge sensation.',
    source:
      'The Axillary Nerve, TeachMeAnatomy; StatPearls: Axillary Nerve Injury; StatPearls: Anatomy, Shoulder and Upper Limb, Axillary Nerve; StatPearls: Anatomy, Shoulder and Upper Limb, Nerves; StatPearls: Anatomy, Shoulder and Upper Limb, Arm Abductor Muscles',
    status: 'draft',
  },
  {
    id: 'radial-nerve',
    label: 'Radial nerve (spiral groove)',
    shortLabel: 'Radial',
    level: 'branch',
    roots: 'C5–T1',
    activeSegments: ['r-c5', 'r-c6', 'r-c7', 'r-c8', 'r-t1', 't-sup', 't-mid', 't-inf', 'd-sup-post', 'd-mid-post', 'd-inf-post', 'c-post', 'b-rad', 'b-pin'],
    downstreamNerveIds: ['radial-nerve', 'posterior-interosseous-nerve'],
    directNerveRecordIds: ['radial-nerve', 'posterior-interosseous-nerve', 'superficial-radial-nerve'],
    eponymOrMechanism: 'Humeral shaft fracture (mid-shaft, or distal-third Holstein–Lewis) or "Saturday night" compression',
    motorSummary:
      'Paralysis of brachioradialis, ECRL, and all PIN wrist/finger/thumb extensors. Triceps is usually SPARED in mid-shaft fractures (branches arise proximal to spiral groove).',
    sensoryDeficit: 'Dorsolateral hand — autonomous zone in the 1st dorsal web space (superficial radial nerve).',
    clinicalPicture: 'Classic wrist drop and loss of MCP extension with preserved elbow extension.',
    source:
      'StatPearls: Anatomy, Shoulder and Upper Limb, Nerves; StatPearls: Radial Nerve Injury (Archived); StatPearls: Humeral Shaft Fractures; The Radial Nerve, TeachMeAnatomy; StatPearls: Wrist Drop; StatPearls: Cheiralgia Paresthetica (Wartenberg Syndrome); StatPearls: Distal Radius Fractures',
    status: 'draft',
  },
  {
    id: 'posterior-interosseous-nerve',
    label: 'Posterior interosseous nerve (PIN)',
    shortLabel: 'PIN',
    level: 'branch',
    roots: 'C7, C8',
    activeSegments: ['r-c7', 'r-c8', 't-mid', 't-inf', 'd-mid-post', 'd-inf-post', 'c-post', 'b-rad', 'b-pin'],
    downstreamNerveIds: ['posterior-interosseous-nerve'],
    directNerveRecordIds: ['posterior-interosseous-nerve'],
    eponymOrMechanism: 'Monteggia fracture-dislocation, radial head or neck fracture, or arcade of Frohse entrapment',
    motorSummary: 'Paralysis of EDC, EDM, ECU, APL, EPB, EPL, and extensor indicis (ECRL spared; ECRB and supinator may be spared, as their supply varies).',
    sensoryDeficit: 'No skin sensory loss (PIN gives sensory fibres only to the dorsal wrist capsule; superficial radial nerve is spared).',
    clinicalPicture:
      'Finger and thumb drop WITHOUT true wrist drop — wrist extends weakly with radial deviation because ECRL is intact.',
    source:
      'StatPearls: Anatomy, Shoulder and Upper Limb, Forearm Extensor Carpi Ulnaris Muscle; Posterior interosseous nerve injury after radial fractures (2019); StatPearls: Posterior Interosseous Nerve Syndrome; StatPearls: Radial Head Fractures; Posterior interosseous neuropathy (HSS Journal, 2012); Nerve anatomy review (Neurosurgical Review, 2023); StatPearls: Anatomy, Shoulder and Upper Limb, Nerves; The Radial Nerve, TeachMeAnatomy; Posterior Interosseous Nerve, TeachMeAnatomy',
    status: 'draft',
  },
  {
    id: 'median-nerve',
    label: 'Median nerve (C5–T1)',
    shortLabel: 'Median',
    level: 'branch',
    roots: 'C5–T1',
    activeSegments: ['r-c5', 'r-c6', 'r-c7', 'r-c8', 'r-t1', 't-sup', 't-mid', 't-inf', 'd-sup-ant', 'd-mid-ant', 'd-inf-ant', 'c-lat', 'c-med', 'b-med-lat', 'b-med-med', 'b-ain'],
    downstreamNerveIds: ['median-nerve', 'anterior-interosseous-nerve'],
    directNerveRecordIds: ['median-nerve', 'anterior-interosseous-nerve'],
    eponymOrMechanism: 'Carpal tunnel syndrome (distal) or supracondylar humeral fracture (proximal)',
    motorSummary:
      'Distal (carpal tunnel): thenar LOAF wasting (APB, opponens, superficial FPB, 1st–2nd lumbricals). Proximal adds pronators, FCR, FDS, FPL, and radial half of FDP.',
    sensoryDeficit:
      'Palmar radial 3½ digits (central palm spared in carpal tunnel because palmar cutaneous branch runs superficial to flexor retinaculum).',
    clinicalPicture:
      'Ape-thumb deformity & weak thumb palmar abduction (distal); "hand of benediction" on attempted fist (proximal).',
    source:
      'StatPearls: Electrodiagnostic Evaluation of Brachial Plexopathies; StatPearls: Anatomy, Shoulder and Upper Limb, Brachial Plexus; StatPearls: Anatomy, Shoulder and Upper Limb, Median Nerve; StatPearls: Anatomy, Shoulder and Upper Limb, Nerves; The Median Nerve, TeachMeAnatomy',
    status: 'draft',
  },
  {
    id: 'anterior-interosseous-nerve',
    label: 'Anterior interosseous nerve (AIN)',
    shortLabel: 'AIN',
    level: 'branch',
    roots: 'C7, C8, T1 (sources give C7–C8 or C8–T1)',
    activeSegments: ['r-c7', 'r-c8', 'r-t1', 't-mid', 't-inf', 'd-mid-ant', 'd-inf-ant', 'c-lat', 'c-med', 'b-med-lat', 'b-med-med', 'b-ain'],
    downstreamNerveIds: ['anterior-interosseous-nerve'],
    directNerveRecordIds: ['anterior-interosseous-nerve'],
    eponymOrMechanism: 'Paediatric supracondylar humeral fracture or Kiloh–Nevin (AIN) syndrome — usually neuritis, less often compression',
    motorSummary: 'Isolated paralysis of FPL, radial half of FDP (index/middle), and pronator quadratus.',
    sensoryDeficit: 'No skin sensory loss (AIN gives sensory branches only to the wrist joints).',
    clinicalPicture: 'Flattened pinch — unable to make a round "OK" sign (loss of thumb IP + index DIP flexion).',
    source:
      'Upper limb nerve examination review (Malaysian Journal of Medical Sciences, 2023); StatPearls: Anatomy, Shoulder and Upper Limb, Muscles; Transfer of extensor carpi radialis brevis branch of radial nerve to anterior interosseous nerve for lower trunk brachial plexopathy; StatPearls: Anatomy, Shoulder and Upper Limb, Forearm Anterior Interosseous Nerve; StatPearls: Anterior Interosseous Syndrome; Anterior Interosseous Nerve, TeachMeAnatomy; StatPearls: Anatomy, Shoulder and Upper Limb, Median Nerve',
    status: 'draft',
  },
  {
    id: 'ulnar-nerve',
    label: 'Ulnar nerve (C8–T1)',
    shortLabel: 'Ulnar',
    level: 'branch',
    roots: 'C8, T1',
    activeSegments: ['r-c8', 'r-t1', 't-inf', 'd-inf-ant', 'c-med', 'b-uln', 'b-duln'],
    downstreamNerveIds: ['ulnar-nerve', 'deep-ulnar-nerve'],
    directNerveRecordIds: ['ulnar-nerve', 'deep-ulnar-nerve'],
    eponymOrMechanism: 'Medial epicondyle / cubital tunnel (high) or Guyon canal / hook of hamate (low)',
    motorSummary:
      'FCU and ulnar half of FDP (high lesion only), plus hypothenar, dorsal & palmar interossei, 3rd–4th lumbricals, adductor pollicis, and deep FPB.',
    sensoryDeficit:
      'Palmar ulnar 1½ digits; dorsal ulnar hand is LOST in cubital tunnel lesions but SPARED in Guyon canal lesions.',
    clinicalPicture:
      'Ulnar claw hand (more severe in distal lesions — ulnar paradox), 1st dorsal interosseous wasting, and positive Froment sign.',
    source:
      'The Ulnar Nerve, TeachMeAnatomy; StatPearls: Anatomy, Shoulder and Upper Limb, Nerves; StatPearls: Anatomy, Shoulder and Upper Limb, Hand Guyon Canal; StatPearls: Electrodiagnostic Evaluation of Brachial Plexopathies; StatPearls: Intrinsic Hand Deformity; The Brachial Plexus, TeachMeAnatomy; StatPearls: Cubital Tunnel Syndrome (Archived); StatPearls: Electrodiagnostic Evaluation of Ulnar Neuropathy',
    status: 'draft',
  },
];

export function getPlexusNodeById(id: string | null): PlexusLesionNode | null {
  if (!id) return null;
  return BRACHIAL_PLEXUS_NODES.find((n) => n.id === id) ?? null;
}

/**
 * Computes every affected muscle record ID dynamically from our single-source MRCS data files
 * for a simulated brachial plexus lesion at `nodeId`.
 */
export function getAffectedMusclesForLesion(nodeId: string): Array<{ id: string; name: string; extent?: string }> {
  const node = getPlexusNodeById(nodeId);
  if (!node) return [];
  const map = new Map<string, { id: string; name: string; extent?: string }>();
  for (const nerveId of node.downstreamNerveIds) {
    for (const { sourceRecord, fact } of getReverseRelations(nerveId, 'innervated_by')) {
      if (!map.has(sourceRecord.id)) {
        map.set(sourceRecord.id, {
          id: sourceRecord.id,
          name: sourceRecord.name,
          extent: fact.extent,
        });
      }
    }
  }
  return Array.from(map.values());
}

/**
 * Given any 3D structure selected on the limb (muscle or nerve), returns the matching
 * brachial plexus node ID for two-way 3D -> Diagram synchronization.
 */
export function mapStructureToPlexusNodeId(structureId: string | null): string | null {
  if (!structureId) return null;
  if (getPlexusNodeById(structureId)) return structureId;
  if (structureId === 'deep-ulnar-nerve') return 'ulnar-nerve';
  if (structureId === 'superficial-radial-nerve') return 'radial-nerve';
  if (structureId === 'thoracodorsal-nerve' || structureId === 'superior-subscapular-nerve' || structureId === 'inferior-subscapular-nerve') {
    return 'posterior-cord';
  }
  if (structureId === 'lateral-pectoral-nerve') return 'lateral-cord';
  if (structureId === 'medial-pectoral-nerve' || structureId === 'medial-antebrachial-cutaneous-nerve') {
    return 'medial-cord';
  }

  const rec = getStructureById(structureId);
  if (rec?.type === 'muscle') {
    const firstNerve = rec.facts.find((f) => f.relation === 'innervated_by')?.target;
    if (firstNerve) return mapStructureToPlexusNodeId(firstNerve);
  }
  return null;
}

/**
 * Builds the 3D HighlightResolution sets (affected muscles + downstream nerves with X-ray pass)
 * when simulating a brachial plexus lesion on the 3D upper limb.
 */
export function resolvePlexusLesionHighlights(nodeId: string | null) {
  const primaryMeshBases = new Set<string>();
  const relatedMeshBases = new Set<string>();
  const xrayNerveMeshBases = new Set<string>();

  const node = getPlexusNodeById(nodeId);
  if (!node) {
    return { primaryMeshBases, relatedMeshBases, xrayNerveMeshBases, hasFocus: false };
  }

  // Highlight downstream nerve meshes with X-ray pass
  for (const nerveId of node.directNerveRecordIds) {
    const rec = getStructureById(nerveId);
    if (!rec) continue;
    for (const m of rec.meshes) {
      primaryMeshBases.add(m);
      xrayNerveMeshBases.add(m);
    }
  }

  // Highlight every affected muscle derived from our anatomy data
  for (const mItem of getAffectedMusclesForLesion(node.id)) {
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
