// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { StrictMode, useState } from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { ARM_SHAPES, NERVE_AREAS, ROOT_AREAS, numbSkinFor } from '../data/armSkin';
import { getLesionNodesForRegion, getRegionalLesionById, resolveRegionalLesionHighlights } from '../data/regionalNerveMaps';
import { ROOT_INJURY_NODES } from '../data/rootInjuries';
import { ROOT_OR_NERVE_CASES } from '../data/rootOrNerve';
import { getStructureById } from '../lib/anatomyGraph';
import { NerveMapPanel } from './NerveMapPanel';

afterEach(cleanup);

function Panel({ start = 'musculocutaneous-nerve' }: { start?: string }) {
  const [id, setId] = useState(start);
  return <NerveMapPanel region="upper-limb" selectedLesionId={id} onChangeRegion={() => undefined} onSelectLesion={setId} onInspectStructure={() => undefined} />;
}
const lit = () => [...new Set([...document.querySelectorAll('[data-lit]')].map((e) => e.getAttribute('data-area')))].sort();
const pill = (name: string) => screen.getAllByRole('button', { name }).find((b) => b.tagName === 'BUTTON')!;
const patch = (id: string) => document.querySelector(`[data-area="${id}"]`)!;

describe('arm skin data', () => {
  it('says what every arm injury makes numb, with areas the chart can draw', () => {
    for (const n of getLesionNodesForRegion('upper-limb')) {
      const skin = numbSkinFor(n.id);
      expect(skin, n.id).not.toBeNull();
      const key = skin!.by === 'root' ? 'roots' : 'nerves';
      for (const a of skin!.areas) expect(a in ARM_SHAPES.front[key] || a in ARM_SHAPES.back[key], `${n.id}: ${a}`).toBe(true);
    }
  });

  it('opens an injury that numbs the patch that was tapped', () => {
    for (const a of [...ROOT_AREAS, ...NERVE_AREAS]) if (a.lesionId) expect(numbSkinFor(a.lesionId)!.areas, a.id).toContain(a.id);
  });

  it('gives a root the same skin on the chart and on the map, and muscles the model has', () => {
    for (const n of ROOT_INJURY_NODES) {
      expect(n.sensoryDeficit).toBe(ROOT_AREAS.find((r) => r.id === n.root)!.skin);
      for (const m of n.testMuscleIds) expect(getStructureById(m), m).toBeTruthy();
      expect(resolveRegionalLesionHighlights(n.id).relatedMeshBases.size, n.id).toBeGreaterThan(0);
    }
  });

  it('has quiz cases whose choices are real and mix roots with nerves', () => {
    for (const q of ROOT_OR_NERVE_CASES) {
      expect(q.options).toContain(q.answer);
      expect(new Set(q.options).size).toBe(3);
      for (const o of q.options) expect(getRegionalLesionById(o), o).toBeTruthy();
      const roots = q.options.filter((o) => o.startsWith('root-')).length;
      expect(roots === 0 || roots === 3, q.id).toBe(false);
    }
  });
});

describe('skin chart', () => {
  it('starts with every root in colour and nothing lit', () => {
    render(<StrictMode><Panel /></StrictMode>);
    expect(lit()).toEqual([]);
    expect(patch('C6').getAttribute('fill-opacity')).toBe('1');
  });

  it('lights the numb skin when a nerve is cut, and the root view for a root or trunk', () => {
    render(<Panel />);
    fireEvent.click(pill('Ulnar'));
    expect(lit()).toEqual(['ulnar-dorsal', 'ulnar-palm']);
    fireEvent.click(pill('Superior trunk'));
    expect(lit()).toEqual(['C5', 'C6']);
    fireEvent.click(pill('PIN'));
    expect(lit()).toEqual([]);
    expect(patch('radial-hand').getAttribute('fill-opacity')).toBe('0.22');
  });

  it('opens the root when its skin is tapped, and goes back to the whole map', () => {
    render(<Panel />);
    fireEvent.click(patch('C6'));
    expect(lit()).toEqual(['C6']);
    expect(patch('C7').getAttribute('fill-opacity')).toBe('0.22');
    expect(screen.getByRole('heading', { name: 'C6 root' })).toBeTruthy();
    fireEvent.click(screen.getByText('Show all areas'));
    expect(lit()).toEqual([]);
  });

  it('lights skin outside the plexus without changing the injury', () => {
    render(<Panel start="ulnar-nerve" />);
    fireEvent.click(screen.getByRole('button', { name: 'By root' }));
    fireEvent.click(patch('T2'));
    expect(lit()).toEqual(['T2']);
    expect(screen.getByRole('heading', { name: /Ulnar nerve/ })).toBeTruthy();
  });

  it('keeps comparing while a root and a nerve are chosen', () => {
    render(<Panel />);
    fireEvent.click(screen.getByRole('button', { name: 'Compare' }));
    fireEvent.click(patch('C8'));
    fireEvent.click(patch('ulnar-palm'));
    expect(lit()).toEqual(['C8', 'ulnar-palm']);
    fireEvent.click(screen.getByRole('button', { name: 'Back' }));
    expect(lit()).toEqual(['C8', 'ulnar-dorsal']);
  });

  it('hides the findings during the quiz, marks answers and keeps score', () => {
    render(<Panel />);
    fireEvent.click(screen.getByRole('button', { name: 'Quiz' }));
    expect(screen.queryByText('Clinical findings')).toBeNull();
    ROOT_OR_NERVE_CASES.forEach((q, i) => {
      const id = i === 0 ? q.options.find((o) => o !== q.answer)! : q.answer;
      const name = `${getRegionalLesionById(id)!.shortLabel} ${id.startsWith('root-') ? 'root' : 'nerve'}`;
      fireEvent.click(screen.getByRole('button', { name }));
      expect(screen.getByText(q.why)).toBeTruthy();
      fireEvent.click(screen.getByRole('button', { name: /Next case|See your score/ }));
    });
    expect(screen.getByText('You got 7 of 8 right.')).toBeTruthy();
  });
});
