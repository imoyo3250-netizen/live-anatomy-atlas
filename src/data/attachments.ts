import type { AttachmentManifestItem } from '../types/anatomy';

/**
 * Where Z-Anatomy marks an attachment as the wrong end of its muscle, or on a bone the muscle does not reach.
 * Muscle -> bone -> which end it is, or null for one that is not shown. `*` stands for its other bones.
 */
const CORRECTIONS: Record<string, Record<string, 'origin' | 'insertion' | null>> = {
  'Sternocostal head of pectoralis major muscle': { '*': 'origin' },
  'Pectoralis minor muscle': { Scapula: 'insertion', '*': 'origin' },
  'Subclavius muscle': { Clavicle: 'insertion' },
  'Serratus anterior muscle': { Scapula: 'insertion', '*': 'origin' },
  'Ascending part of trapezius muscle': { 'Occipital bone': 'origin', Clavicle: 'insertion' },
  'Transverse part of trapezius muscle': { Scapula: 'insertion' },
  'Descending part of trapezius muscle': { Scapula: 'insertion' },
  'Latissimus dorsi muscle': { Scapula: 'origin' },
  'Extensor carpi ulnaris': { 'Triquetrum bone': null },
  'Adductor pollicis': { 'Capitate bone': 'origin' },
  'Short head of biceps femoris': { Femur: 'origin' },
  // Drawn on the membrane beside the fibula, so it is made again
  'Extensor hallucis longus': { Fibula: null },
  'Lateral head of flexor hallucis brevis': { 'First metatarsal bone': null },
  'Transverse head of adductor hallucis': { 'Sesamoid bones of foot': 'insertion', '*': 'origin' },
  'Scalenus anterior muscle': { 'First rib': 'insertion', '*': 'origin' },
  'Scalenus medius muscle': { 'First rib': 'insertion', '*': 'origin' },
  'Scalenus posterior muscle': { 'Vertebra C5': 'origin' },
  'Anterior belly of digastric muscle': { Mandible: 'origin' },
  'Thyrohyoid muscle': { 'Hyoid bone': 'insertion', 'Thyroid cartilage': 'origin' },
  'Frontalis muscle': { 'Frontal bone': null },
  // These two belong to the medial pterygoid
  'Lateral pterygoid muscle': { Maxilla: null, 'Palatine bone': null },
  'Longus capitis muscle': { 'Occipital bone': 'insertion' },
  'Nasalis muscle': { 'Nasal bone': null },
  'Procerus muscle': { 'Frontal bone': null, 'Nasal bone': 'origin' },
  'Obliquus inferior capitis muscle': { 'Atlas (C1)': 'insertion', 'Axis (C2)': 'origin' },
  'Obliquus superior capitis muscle': { 'Occipital bone': 'insertion' },
  'Rectus anterior capitis muscle': { 'Occipital bone': 'insertion', 'Atlas (C1)': 'origin' },
  'Rectus lateralis capitis muscle': { 'Occipital bone': 'insertion' },
  'Rectus posterior major capitis muscle': { 'Occipital bone': 'insertion', 'Axis (C2)': 'origin' },
  'Rectus posterior minor capitis muscle': { 'Occipital bone': 'insertion', 'Atlas (C1)': 'origin' },
  // Its area on the seventh cartilage is mostly in the gap between ribs, so that one is made again
  'Rectus abdominis muscle': { 'Costal cartilage of fifth rib': 'insertion', 'Costal cartilage of seventh rib': null },
  'External abdominal oblique muscle': { 'Hip bone': 'insertion' },
  'Internal abdominal oblique muscle': { 'Hip bone': 'origin', '*': 'insertion' },
};

/** Z-Anatomy has the names of the upper and lower parts of trapezius the wrong way round. */
export function attachmentMuscleName(muscle: string) {
  if (muscle === 'Ascending part of trapezius muscle') return 'Descending part of trapezius muscle';
  if (muscle === 'Descending part of trapezius muscle') return 'Ascending part of trapezius muscle';
  return muscle;
}

/** Areas from scripts/make_attachments.py are named like `Subclavius muscle.l origin on First rib.l`. */
const MADE = / (origin|insertion) on /;

/** Which end of its muscle an area is, or null if it should not be shown. */
export function getAttachmentKind(area: Pick<AttachmentManifestItem, 'originalName' | 'muscleBase' | 'boneParent' | 'kind'>) {
  // The corrections are for Z-Anatomy's own areas
  if (MADE.test(area.originalName)) return area.kind;
  const bones = CORRECTIONS[area.muscleBase];
  if (!bones) return area.kind;
  const bone = area.boneParent.replace(/\.[lr]$/, '');
  if (bone in bones) return bones[bone];
  return '*' in bones ? bones['*'] : area.kind;
}
