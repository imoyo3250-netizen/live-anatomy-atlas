import type { AttachmentManifestItem } from '../types/anatomy';

/**
 * Where Z-Anatomy marks an attachment as the wrong end of its muscle, or on a bone the muscle does not reach.
 * Muscle -> bone -> which end it is, or null for one that is not shown.
 */
const CORRECTIONS: Record<string, Record<string, 'origin' | 'insertion' | null>> = {
  'Pectoralis minor muscle': { Scapula: 'insertion' },
  'Subclavius muscle': { Clavicle: 'insertion' },
  'Serratus anterior muscle': { Scapula: 'insertion' },
  'Ascending part of trapezius muscle': { Clavicle: 'insertion' },
  'Transverse part of trapezius muscle': { Scapula: 'insertion' },
  'Descending part of trapezius muscle': { Scapula: 'insertion' },
  'Latissimus dorsi muscle': { Scapula: 'origin' },
  'Extensor carpi ulnaris': { 'Triquetrum bone': null },
  'Adductor pollicis': { 'Capitate bone': 'origin' },
};

/** Z-Anatomy has the names of the upper and lower parts of trapezius the wrong way round. */
export function attachmentMuscleName(muscle: string) {
  if (muscle === 'Ascending part of trapezius muscle') return 'Descending part of trapezius muscle';
  if (muscle === 'Descending part of trapezius muscle') return 'Ascending part of trapezius muscle';
  return muscle;
}

/** Which end of its muscle an area is, or null if it should not be shown. */
export function getAttachmentKind(area: Pick<AttachmentManifestItem, 'muscleBase' | 'boneParent' | 'kind'>) {
  const corrected = CORRECTIONS[area.muscleBase]?.[area.boneParent.replace(/\.[lr]$/, '')];
  return corrected === undefined ? area.kind : corrected;
}
