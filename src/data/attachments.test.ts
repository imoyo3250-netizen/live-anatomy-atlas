import { describe, expect, it } from 'vitest';
import { attachmentMuscleName, getAttachmentKind } from './attachments';
import arm from './generated/body-manifest.json';
import male from './generated/attachments-male.json';
import female from './generated/attachments-female.json';
import maleMade from './generated/attachments-made-male.json';
import femaleMade from './generated/attachments-made-female.json';
import { getMatchingAttachmentBases, getMeshInfo } from '../lib/anatomyGraph';
import type { AttachmentManifestItem } from '../types/anatomy';

const items = (file: { items: unknown[] }) => file.items as AttachmentManifestItem[];
const bones = (file: { items: unknown[] }, muscle: string, kind: string) =>
  items(file)
    .filter((i) => i.muscleBase === muscle && getAttachmentKind(i) === kind)
    .map((i) => i.boneParent);

describe('corrected attachments', () => {
  it('turn round the ones marked as the wrong end', () => {
    for (const file of [male, female]) {
      expect(bones(file, 'Serratus anterior muscle', 'insertion').every((b) => b.startsWith('Scapula'))).toBe(true);
      expect(bones(file, 'Serratus anterior muscle', 'origin').some((b) => b.includes('rib'))).toBe(true);
      expect(bones(file, 'Pectoralis minor muscle', 'insertion').every((b) => b.startsWith('Scapula'))).toBe(true);
      expect(bones(file, 'Extensor carpi ulnaris', 'insertion')).not.toContain('Triquetrum bone.l');
    }
  });

  it('leave the others as they are', () => {
    expect(getAttachmentKind({ originalName: 'Brachialis muscle.el', muscleBase: 'Brachialis muscle', boneParent: 'Ulna.l', kind: 'insertion' })).toBe('insertion');
    expect(attachmentMuscleName('Brachialis muscle')).toBe('Brachialis muscle');
  });
});

describe('areas that are corrected away', () => {
  it('are left out of their muscle', () => {
    const hidden = items(arm.attachments).find((i) => i.boneParent === 'Triquetrum bone.l' && i.muscleBase === 'Extensor carpi ulnaris');
    expect(hidden).toBeTruthy();
    const shown = getMatchingAttachmentBases('extensor-carpi-ulnaris');
    expect(shown.size).toBeGreaterThan(0);
    expect(shown.has(hidden!.originalName)).toBe(false);
  });

  it('give the upper and lower parts of trapezius their own names', () => {
    expect(attachmentMuscleName('Ascending part of trapezius muscle')).toBe('Descending part of trapezius muscle');
    expect(attachmentMuscleName('Descending part of trapezius muscle')).toBe('Ascending part of trapezius muscle');
  });
});

describe('attachments made for the atlas', () => {
  it('are for muscles and bones the atlas has, once each', () => {
    for (const file of [maleMade, femaleMade]) {
      expect(items(file).length).toBeGreaterThan(600);
      expect(new Set(items(file).map((i) => i.originalName)).size).toBe(items(file).length);
      for (const i of items(file)) {
        expect(getMeshInfo(i.boneParent), i.boneParent).toBeTruthy();
        expect(['origin', 'insertion']).toContain(i.kind);
        // Not hidden or turned round by a correction to the source's area
        expect(getAttachmentKind(i), i.originalName).toBe(i.kind);
      }
    }
  });

  it('do not repeat one the source already has', () => {
    for (const [old, made] of [[male, maleMade], [female, femaleMade]]) {
      const key = (i: AttachmentManifestItem) => `${i.muscleBase}|${i.boneParent}`;
      const had = new Set(items(old).filter((i) => getAttachmentKind(i)).map(key));
      expect(items(made).map(key).filter((k) => had.has(k))).toEqual([]);
    }
  });

  it('are on the same side as their muscle', () => {
    for (const i of items(maleMade)) {
      const side = i.originalName.match(/^\S.*?\.([lr]) (origin|insertion) on /)?.[1];
      const bone = i.boneParent.match(/\.([lr])$/)?.[1];
      if (side && bone) expect(bone, i.originalName).toBe(side);
    }
  });

  it('are shown with their muscle', () => {
    expect([...getMatchingAttachmentBases('coracobrachialis')].join()).toMatch(/insertion on Humerus/);
  });
});
