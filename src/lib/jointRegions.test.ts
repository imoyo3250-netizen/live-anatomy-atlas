import { describe, expect, it } from 'vitest';
import female from '../data/generated/female-manifest.json';
import joints from '../data/generated/joint-regions.json';
import male from '../data/generated/body-manifest.json';
import { LIMB_REGIONS } from '../types/anatomy';
import { getStructureById, getScopeForRecord, isMeshInScope, MANIFEST } from './anatomyGraph';
import { getJointBox } from './jointRegions';
import { getCtHeights } from './ctRegions';

const JOINTS = LIMB_REGIONS.filter((l) => l.within);

describe.each(JOINTS)('$label on its own', ({ label, within, scopes }) => {
  const key = label.toLowerCase() as keyof typeof joints.male;
  const partsIn = (scope: typeof scopes.left) => MANIFEST.structures.filter((m) => isMeshInScope(m.originalName, scope));

  it('lists only parts of each body, all of them in its limb', () => {
    for (const [body, manifest] of [['male', male], ['female', female]] as const) {
      const limb = new Set(manifest.structures.filter((s) => s.regions?.includes(within!)).map((s) => s.baseName));
      expect(joints[body][key].length).toBeGreaterThan(50);
      for (const base of joints[body][key]) expect(limb.has(base), `${body} ${base}`).toBe(true);
    }
  });

  it('shows each side its own parts, and both sides all of them', () => {
    expect(partsIn(scopes.left).some((m) => m.side === 'right')).toBe(false);
    expect(partsIn(scopes.right).some((m) => m.side === 'left')).toBe(false);
    const all = new Set([...partsIn(scopes.left), ...partsIn(scopes.right)]);
    expect(new Set(partsIn(scopes.both))).toEqual(all);
  });

  it('is framed on the joint, the same stretch as the CT beside it', () => {
    for (const body of ['male', 'female'] as const) {
      const [left, right, both] = [getJointBox(scopes.left, body)!, getJointBox(scopes.right, body)!, getJointBox(scopes.both, body)!];
      expect(left[0][0]).toBeGreaterThan(-0.02);
      expect(right[1][0]).toBeLessThan(0.02);
      expect(both[0][0]).toBe(right[0][0]);
      expect(both[1][0]).toBe(left[1][0]);
    }
    const [low, high] = getJointBox(scopes.left)!;
    expect(getCtHeights(scopes.left)).toEqual([low[1], high[1]]);
  });
});

it('has the main parts of each joint', () => {
  const main = {
    shoulder: ['Humerus', 'Scapula', 'Glenoid labrum', 'Supraspinatus muscle', 'Subscapularis muscle', 'Axillary nerve'],
    elbow: ['Humerus', 'Radius', 'Ulna', 'Annular ligament of radius', 'Ulnar nerve', 'Brachial artery'],
    hip: ['Femur', 'Hip bone', 'Acetabular labrum', 'Ligament of head of femur', 'Sciatic nerve', 'Femoral artery'],
    ankle: ['Tibia', 'Fibula', 'Talus', 'Calcaneus', 'Anterior talofibular ligament', 'Tibialis posterior muscle'],
  };
  for (const body of ['male', 'female'] as const) for (const [joint, names] of Object.entries(main)) expect(joints[body][joint as keyof typeof main]).toEqual(expect.arrayContaining(names));
});

it('stays in the joint when a part of it is picked, and leaves for one that is not', () => {
  expect(getScopeForRecord(getStructureById('supraspinatus')!, 'right-shoulder')).toBe('right-shoulder');
  expect(getScopeForRecord(getStructureById('scaphoid')!, 'left-shoulder')).toBe('upper-limb');
});
