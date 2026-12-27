import { describe, expect, it } from 'vitest';
import { attachmentMuscleName, getAttachmentKind } from './attachments';
import male from './generated/body-manifest.json';
import female from './generated/female-manifest.json';
import { getMatchingAttachmentBases } from '../lib/anatomyGraph';
import type { AttachmentManifestItem } from '../types/anatomy';

const EXPECTED = [
  ['Pectoralis minor muscle', 'Scapula.l', 'insertion'],
  ['Subclavius muscle', 'Clavicle.l', 'insertion'],
  ['Serratus anterior muscle', 'Scapula.l', 'insertion'],
  ['Ascending part of trapezius muscle', 'Clavicle.l', 'insertion'],
  ['Transverse part of trapezius muscle', 'Scapula.l', 'insertion'],
  ['Descending part of trapezius muscle', 'Scapula.l', 'insertion'],
  ['Latissimus dorsi muscle', 'Scapula.l', 'origin'],
  ['Extensor carpi ulnaris', 'Triquetrum bone.l', null],
  ['Adductor pollicis', 'Capitate bone.l', 'origin'],
] as const;

describe('attachment corrections', () => {
  it('change these nine areas on both bodies and no others', () => {
    for (const { attachments } of [male, female]) {
      const changed = (attachments.items as AttachmentManifestItem[]).filter((i) => getAttachmentKind(i) !== i.kind);
      const row = (r: readonly (string | null)[]) => r.join('|');
      expect(changed.map((i) => row([i.muscleBase, i.boneParent, getAttachmentKind(i)])).sort()).toEqual(EXPECTED.map(row).sort());
    }
  });

  it('leave the hidden area out of its muscle', () => {
    const hidden = (male.attachments.items as AttachmentManifestItem[]).find((i) => i.boneParent === 'Triquetrum bone.l' && i.muscleBase === 'Extensor carpi ulnaris')!;
    expect(getMatchingAttachmentBases('extensor-carpi-ulnaris').size).toBeGreaterThan(0);
    expect(getMatchingAttachmentBases('extensor-carpi-ulnaris').has(hidden.originalName)).toBe(false);
  });

  it('give the upper and lower parts of trapezius their own names', () => {
    expect(attachmentMuscleName('Ascending part of trapezius muscle')).toBe('Descending part of trapezius muscle');
    expect(attachmentMuscleName('Subclavius muscle')).toBe('Subclavius muscle');
  });
});
