import { describe, expect, it } from 'vitest';
import femaleManifest from '../data/generated/female-manifest.json';
import maleManifest from '../data/generated/body-manifest.json';
import { getSelectionLabel, getSelectionMeshes } from './anatomyGraph';
import { correctName } from './partNames';
import { searchStructures } from './search';

const INSULA = 'Insula (Subcentral gyrus and ant. and post. sulci*)';
const SUBCENTRAL = 'Subcentral gyrus (with anterior and posterior subcentral sulci)';

describe('corrected part names', () => {
  it('shows the right names, with the side kept', () => {
    expect(correctName(INSULA)).toBe(SUBCENTRAL);
    expect(correctName('Paracentral sulcus.l')).toBe('Middle frontal sulcus.l');
    expect(correctName('Paracentral gyrus and sulcus*')).toBe('Paracentral gyrus and sulcus*');
  });

  it.each([maleManifest, femaleManifest])('corrects parts that exist, to names no other part has', (manifest) => {
    const names = new Set(manifest.structures.map((s) => s.baseName));
    for (const old of [INSULA, 'Paracentral sulcus']) {
      expect(names).toContain(old);
      expect(names).not.toContain(correctName(old));
    }
  });

  it('still finds the part in the model', () => {
    const item = { kind: 'mesh', name: 'Paracentral sulcus.l' } as const;
    expect(getSelectionLabel(item)).toBe('Middle frontal sulcus');
    expect(getSelectionMeshes(item).sort()).toEqual(['Paracentral sulcus.l', 'Paracentral sulcus.r']);
  });

  it('finds them by the right names only', () => {
    const labels = (query: string) => searchStructures(query).map((r) => r.label);
    expect(labels('subcentral gyrus')[0]).toBe(SUBCENTRAL);
    expect(labels('middle frontal sulcus')[0]).toBe('Middle frontal sulcus');
    expect(labels('insula')).not.toContain(SUBCENTRAL);
    expect(labels('paracentral sulcus')).not.toContain('Middle frontal sulcus');
  });
});
