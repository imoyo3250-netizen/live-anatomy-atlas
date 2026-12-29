// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { StrictMode, useState } from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import FACT_SOURCES from '../data/factSources.json';
import { getLesionNodesForRegion, getRegionalLesionById, resolveRegionalLesionHighlights } from '../data/regionalNerveMaps';
import { ROOT_INJURY_NODES } from '../data/rootInjuries';
import { ARM_CASES, LEG_CASES } from '../data/rootOrNerve';
import { SKIN_CHARTS } from '../data/skinCharts';
import { getStructureById } from '../lib/anatomyGraph';
import type { CuratedRegionId } from '../types/anatomy';
import { NerveMapPanel } from './NerveMapPanel';
import { splitSources } from './SourceList';

afterEach(cleanup);

function Panel({ start = 'musculocutaneous-nerve', region = 'upper-limb' }: { start?: string; region?: CuratedRegionId }) {
  const [id, setId] = useState(start);
  const [unlit, setUnlit] = useState(false);
  const select = (next: string) => {
    setId(next);
    setUnlit(false);
  };
  return <NerveMapPanel region={region} selectedLesionId={id} unlit={unlit} onChangeUnlit={setUnlit} onChangeRegion={() => undefined} onSelectLesion={select} onInspectStructure={() => undefined} />;
}
const lit = () => [...new Set([...document.querySelectorAll('[data-lit]')].map((e) => e.getAttribute('data-area')))].sort();
/** The point on the diagram for an injury. */
const point = (id: string) => document.querySelector(`[data-lesion="${id}"]`)!;
const show = (view: 'Findings' | 'Skin chart') => fireEvent.click(screen.getByRole('button', { name: view }));
const findings = (name: RegExp | string) => {
  show('Findings');
  const found = screen.queryByRole('heading', { name });
  show('Skin chart');
  return found;
};
const patch = (id: string) => document.querySelector(`[data-area="${id}"]`)!;

describe.each(Object.entries(SKIN_CHARTS))('skin data of %s', (region, chart) => {
  it('says what every injury makes numb, with areas the chart can draw', () => {
    for (const n of getLesionNodesForRegion(region as CuratedRegionId)) {
      const skin = chart.numb[n.id];
      // The trunk's chart answers only the injuries that follow whole roots
      if (!skin && !chart.nerves.length) continue;
      expect(skin, n.id).toBeDefined();
      const key = skin.by === 'root' ? 'roots' : 'nerves';
      for (const a of skin.areas) {
        expect(chart[key].some((x) => x.id === a), `${n.id}: ${a}`).toBe(true);
        expect(Object.values(chart.shapes).some((v) => v[key][a]), `${n.id}: ${a}`).toBe(true);
      }
    }
  });

  it('names every shape it draws', () => {
    for (const v of Object.values(chart.shapes))
      for (const key of ['roots', 'nerves'] as const) for (const id of Object.keys(v[key])) expect(chart[key].some((a) => a.id === id), id).toBe(true);
  });

  it('leaves no scrap of one area behind another', () => {
    for (const [view, v] of Object.entries(chart.shapes))
      for (const key of ['roots', 'nerves'] as const)
        for (const [id, d] of Object.entries(v[key]))
          for (const piece of d!.split('M').slice(1)) {
            const at = piece.replace('Z', '').split('L').map((p) => p.split(' ').map(Number));
            const [w, h] = [0, 1].map((i) => Math.max(...at.map((p) => p[i])) - Math.min(...at.map((p) => p[i])));
            expect(w * h, `${view} ${id}`).toBeGreaterThan(60);
          }
  });

  it('opens an injury that numbs the patch that was tapped', () => {
    for (const a of [...chart.roots, ...chart.nerves]) if (a.lesionId) expect(chart.numb[a.lesionId].areas, a.id).toContain(a.id);
  });

  it('gives a root the same skin on the chart and on the map, and muscles the model has', () => {
    for (const n of ROOT_INJURY_NODES.filter((x) => chart.numb[x.id])) {
      expect(n.sensoryDeficit).toBe(chart.roots.find((r) => r.id === n.root)!.skin);
      for (const m of n.testMuscleIds) expect(getStructureById(m), m).toBeTruthy();
      expect(resolveRegionalLesionHighlights(n.id).relatedMeshBases.size, n.id).toBeGreaterThan(0);
    }
  });

  it('links every source to a page', () => {
    for (const s of splitSources([chart.sources])) expect((FACT_SOURCES as Record<string, string>)[s], s).toBeDefined();
  });

  it('is not called checked while anything on it is a draft', () => {
    const roots = ROOT_INJURY_NODES.filter((n) => chart.numb[n.id]);
    if (!roots.length) return;
    expect(chart.checked).toBe([...roots, ...chart.cases].every((x) => x.status === 'reviewed'));
  });

  it('has quiz cases whose choices are real and mix roots with nerves', () => {
    for (const q of chart.cases) {
      expect(q.options).toContain(q.answer);
      expect(new Set(q.options).size).toBe(3);
      for (const o of q.options) expect(chart.numb[o], o).toBeDefined();
      const roots = q.options.filter((o) => o.startsWith('root-')).length;
      expect(roots === 0 || roots === 3, q.id).toBe(false);
      if (q.view) expect(chart.shapes[q.view]).toBeDefined();
    }
  });
});

describe('skin chart', () => {
  it('starts with every root in colour and nothing lit', () => {
    render(<StrictMode><Panel /></StrictMode>);
    show('Skin chart');
    expect(lit()).toEqual([]);
    expect(patch('C6').getAttribute('fill-opacity')).toBe('1');
  });

  it('lights the numb skin when a nerve is cut, and the root view for a root or trunk', () => {
    render(<Panel />);
    show('Skin chart');
    fireEvent.click(point('ulnar-nerve'));
    expect(lit()).toEqual(['ulnar-dorsal', 'ulnar-palm']);
    fireEvent.click(point('superior-trunk'));
    expect(lit()).toEqual(['C5', 'C6']);
    fireEvent.click(point('posterior-interosseous-nerve'));
    expect(lit()).toEqual([]);
    expect(patch('radial-hand').getAttribute('fill-opacity')).toBe('0.22');
  });

  it('opens the root when its skin is tapped, and goes back to the whole map', () => {
    render(<Panel />);
    show('Skin chart');
    fireEvent.click(patch('C6'));
    expect(lit()).toEqual(['C6']);
    expect(patch('C7').getAttribute('fill-opacity')).toBe('0.22');
    expect(findings('C6 root')).toBeTruthy();
    fireEvent.click(screen.getByText('Show all areas'));
    expect(lit()).toEqual([]);
  });

  it('lights skin outside the plexus without changing the injury', () => {
    render(<Panel start="ulnar-nerve" />);
    show('Skin chart');
    fireEvent.click(screen.getByRole('button', { name: 'By root' }));
    fireEvent.click(patch('T2'));
    expect(lit()).toEqual(['T2']);
    expect(findings(/Ulnar nerve/)).toBeNull();
    fireEvent.click(screen.getByText('Show all areas'));
    expect(findings(/Ulnar nerve/)).toBeTruthy();
  });

  it('keeps comparing while a root and a nerve are chosen', () => {
    render(<Panel />);
    show('Skin chart');
    fireEvent.click(screen.getByRole('button', { name: 'Compare' }));
    fireEvent.click(patch('C8'));
    fireEvent.click(patch('ulnar-palm'));
    expect(lit()).toEqual(['C8', 'ulnar-palm']);
    fireEvent.click(screen.getByRole('button', { name: 'Back' }));
    expect(lit()).toEqual(['C8', 'ulnar-dorsal']);
  });

  it('hides the findings during the quiz, marks answers and keeps score', () => {
    render(<Panel />);
    show('Skin chart');
    fireEvent.click(screen.getByRole('button', { name: 'Quiz' }));
    show('Findings');
    expect(screen.queryByText('Clinical findings')).toBeNull();
    expect(screen.getByText(/put away while the skin quiz is open/)).toBeTruthy();
    show('Skin chart');
    ARM_CASES.forEach((q, i) => {
      const id = i === 0 ? q.options.find((o) => o !== q.answer)! : q.answer;
      const name = `${getRegionalLesionById(id)!.shortLabel} ${id.startsWith('root-') ? 'root' : 'nerve'}`;
      fireEvent.click(screen.getByRole('button', { name }));
      expect(screen.getByText(q.why)).toBeTruthy();
      fireEvent.click(screen.getByRole('button', { name: /Next case|See your score/ }));
    });
    expect(screen.getByText('You got 7 of 8 right.')).toBeTruthy();
  });

  it('puts the chosen nerve away for a patch that has none on the map, and brings it back', () => {
    render(<StrictMode><Panel region="lower-limbs" start="common-fibular-nerve" /></StrictMode>);
    show('Skin chart');
    fireEvent.click(point('tibial-nerve'));
    const on = () => point('tibial-nerve').getAttribute('aria-pressed') === 'true' && !!findings(/Tibial nerve/);
    expect(on()).toBe(true);
    fireEvent.click(patch('sural'));
    expect(lit()).toEqual(['sural']);
    expect(point('tibial-nerve').getAttribute('aria-pressed')).toBe('false');
    show('Findings');
    expect(screen.queryByText('Clinical findings')).toBeNull();
    expect(screen.getByText(/has no nerve on this map/)).toBeTruthy();
    show('Skin chart');
    fireEvent.click(screen.getByRole('button', { name: 'Show all areas' }));
    expect(on()).toBe(true);
    fireEvent.click(patch('sural'));
    fireEvent.click(point('tibial-nerve'));
    expect(on()).toBe(true);
    fireEvent.click(patch('sural'));
    fireEvent.click(screen.getByRole('button', { name: 'Compare' }));
    expect(on()).toBe(true);
  });

  it('starts each quiz case with no nerve lit on the map, and lights it again on leaving', () => {
    render(<StrictMode><Panel /></StrictMode>);
    show('Skin chart');
    const pressed = () => screen.queryAllByRole('button', { pressed: true }).filter((b) => !b.closest('[aria-label="Injuries"]')).map((b) => b.getAttribute('data-lesion') ?? b.textContent).filter((b) => b !== 'Skin chart');
    expect(pressed()).toEqual(['musculocutaneous-nerve', 'By root']);
    fireEvent.click(screen.getByRole('button', { name: 'Quiz' }));
    expect(pressed()).toEqual(['Quiz']);
    fireEvent.click(point('ulnar-nerve'));
    expect(pressed()).toEqual(['ulnar-nerve', 'Quiz']);
    const { answer } = ARM_CASES[0];
    fireEvent.click(screen.getByRole('button', { name: `${getRegionalLesionById(answer)!.shortLabel} ${answer.startsWith('root-') ? 'root' : 'nerve'}` }));
    fireEvent.click(screen.getByRole('button', { name: 'Next case' }));
    expect(pressed()).toEqual(['Quiz']);
    fireEvent.click(screen.getByRole('button', { name: 'By nerve' }));
    expect(pressed().slice(0, 2)).toEqual(['ulnar-nerve', 'By nerve']);
    expect(lit()).toEqual(['ulnar-dorsal', 'ulnar-palm']);
  });

  it('works on the leg: all in colour, sole included, then a cut, a tap and the comparison', () => {
    render(<Panel region="lower-limbs" start="common-fibular-nerve" />);
    show('Skin chart');
    expect(lit()).toEqual([]);
    expect(screen.getAllByRole('group', { name: /^Left leg/ })).toHaveLength(3);
    fireEvent.click(point('tibial-nerve'));
    expect(lit()).toEqual(['lat-plantar', 'med-plantar', 'tibial', 'tibial-heel']);
    fireEvent.click(patch('sural'));
    expect(lit()).toEqual(['sural']);
    expect(findings(/Tibial nerve/)).toBeNull();
    fireEvent.click(screen.getByText('Show all areas'));
    expect(findings(/Tibial nerve/)).toBeTruthy();
    fireEvent.click(point('root-s1'));
    expect(lit()).toEqual(['S1']);
    fireEvent.click(screen.getByRole('button', { name: 'Compare' }));
    fireEvent.click(screen.getByRole('button', { name: 'Sole' }));
    expect(lit()).toEqual(['S1']);
    fireEvent.click(point('tibial-nerve'));
    expect(lit()).toEqual(['S1', 'lat-plantar', 'med-plantar', 'tibial-heel']);
  });

  it('shows the trunk by root only, lights the saddle for cauda equina and names a tapped band', () => {
    render(<Panel region="back-spine" start="spine-brown-sequard" />);
    show('Skin chart');
    expect(lit()).toEqual([]);
    expect(screen.queryByRole('button', { name: 'Quiz' })).toBeNull();
    fireEvent.click(patch('T10'));
    expect(lit()).toEqual(['T10']);
    expect(screen.getByText(/Level of the umbilicus/, { selector: 'p' })).toBeTruthy();
    fireEvent.click(point('spine-cauda-equina'));
    expect(lit()).toEqual(['S2', 'S3', 'S4', 'S4-5', 'S5']);
  });

  it('shows the same chart under the cranial nerves, with the face opening the trigeminal nerve', () => {
    render(<Panel region="head-neck" start="facial-nerve" />);
    show('Skin chart');
    expect(lit()).toEqual([]);
    fireEvent.click(patch('C2'));
    expect(lit()).toEqual(['C2']);
    fireEvent.click(patch('face'));
    expect(lit()).toEqual(['face']);
    expect(findings(/Trigeminal nerve/)).toBeTruthy();
    // A nerve with no area here leaves the whole chart in colour
    fireEvent.click(point('vagus-nerve'));
    expect(lit()).toEqual([]);
    expect(patch('C2').getAttribute('fill-opacity')).toBe('1');
  });

  it('keeps the findings on the trunk when the panel was left on the quiz', () => {
    const props = { unlit: false, onChangeUnlit: () => undefined, onChangeRegion: () => undefined, onSelectLesion: () => undefined, onInspectStructure: () => undefined };
    const { rerender } = render(<NerveMapPanel region="lower-limbs" selectedLesionId="common-fibular-nerve" {...props} />);
    show('Skin chart');
    fireEvent.click(screen.getByRole('button', { name: 'Quiz' }));
    show('Findings');
    rerender(<NerveMapPanel region="thorax" selectedLesionId="intercostal-nerves" {...props} />);
    expect(screen.getByText('Clinical findings')).toBeTruthy();
    expect(lit()).toHaveLength(10);
  });

  it('keeps the place in the quiz while Findings shows, and can leave it from there', () => {
    render(<Panel />);
    show('Skin chart');
    fireEvent.click(screen.getByRole('button', { name: 'Quiz' }));
    const { answer } = ARM_CASES[0];
    fireEvent.click(screen.getByRole('button', { name: `${getRegionalLesionById(answer)!.shortLabel} ${answer.startsWith('root-') ? 'root' : 'nerve'}` }));
    fireEvent.click(screen.getByRole('button', { name: 'Next case' }));
    show('Findings');
    show('Skin chart');
    expect(screen.getByText(/^Case 2 of/)).toBeTruthy();
    show('Findings');
    fireEvent.click(screen.getByRole('button', { name: 'Leave the quiz' }));
    expect(screen.getByText('Clinical findings')).toBeTruthy();
  });

  it('runs the leg quiz with its own cases', () => {
    render(<Panel region="lower-limbs" start="common-fibular-nerve" />);
    show('Skin chart');
    fireEvent.click(screen.getByRole('button', { name: 'Quiz' }));
    for (const f of LEG_CASES[0].findings) expect(screen.getByText(f)).toBeTruthy();
    expect(screen.queryByText('Clinical findings')).toBeNull();
  });
});
