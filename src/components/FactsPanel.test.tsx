// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { getForwardRelations, getReverseRelations, STRUCTURE_RECORDS } from '../lib/anatomyGraph';
import type { SelectedItem } from '../types/anatomy';
import { FactsPanel } from './FactsPanel';

afterEach(cleanup);

const noop = () => undefined;
const others = [
  'onToggleSelectSeveral', 'onActivateSelected', 'onRemoveSelected', 'onSelectStructure', 'onToggleIsolate',
  'onShowMuscleAttachments', 'onHideCurrent', 'onClearSelection', 'onStartQuiz', 'onPrint',
] as const;
const handlers = Object.fromEntries(others.map((k) => [k, noop])) as Record<(typeof others)[number], () => void>;

const show = (id: string | null, selection: SelectedItem[] = id ? [{ kind: 'structure', id }] : []) =>
  render(
    <FactsPanel
      scope="whole-body"
      selectedStructureId={id}
      selectedRawMeshName={null}
      selection={selection}
      selectSeveral={false}
      isolated={false}
      showAttachments={false}
      landmarks={{ active: null, showsAll: false, onPick: noop, onToggleAll: noop }}
      {...handlers}
    />
  );
/** Links in the facts are written [[id|words]], [words] or not at all; compare the plain letters only. */
const letters = (t: string) => t.replace(/[^\p{L}\p{N}]/gu, '');

describe('structure page', () => {
  it('shows every fact and link of every structure once laid out', () => {
    for (const rec of STRUCTURE_RECORDS) {
      const { container, unmount } = show(rec.id);
      const values = [...container.querySelectorAll('dd')].map((d) => letters(d.textContent!)).join(' ');
      for (const d of rec.details) {
        const plain = letters(d.text.replace(/\[\[[^\]|]*\|([^\]]*)\]\]/g, '$1'));
        expect(values.includes(plain), `${rec.id}: ${d.field}`).toBe(true);
      }
      const all = container.textContent!;
      const linked = [
        ...(['innervated_by', 'supplied_by', 'drains_to', 'continuation_of'] as const).flatMap((k) => getForwardRelations(rec.id, k).map((r) => r.targetRecord.name)),
        ...(rec.type === 'nerve' ? [...getReverseRelations(rec.id, 'innervated_by').map((r) => r.sourceRecord.name), ...getForwardRelations(rec.id, 'at_risk_in_fracture_of').map((r) => r.targetRecord.name)] : []),
        ...(rec.type === 'bone' ? getReverseRelations(rec.id, 'at_risk_in_fracture_of').map((r) => r.sourceRecord.name) : []),
        ...(rec.type === 'artery' ? (['supplied_by', 'continuation_of'] as const).flatMap((k) => getReverseRelations(rec.id, k).map((r) => r.sourceRecord.name)) : []),
        ...(rec.type === 'vein' || rec.type === 'lymph' ? getReverseRelations(rec.id, 'drains_to').map((r) => r.sourceRecord.name) : []),
      ];
      for (const name of linked) expect(all.includes(name), `${rec.id}: ${name}`).toBe(true);
      unmount();
    }
  }, 60000);

  it('puts surgery before the anatomy, and what an injury does where there is no surgical note', () => {
    show('biceps-brachii');
    const labels = [...document.querySelectorAll('dt')].map((d) => d.textContent);
    expect(labels).toEqual(['Nerve supply', 'Blood supply', 'In surgery', 'Action', 'Origin', 'Insertion', 'Variants', 'Same nerve']);
    cleanup();
    const rec = STRUCTURE_RECORDS.find((r) => r.type === 'nerve' && r.details.some((d) => d.field === 'injury_deficit') && !r.details.some((d) => d.field === 'surgical_notes' || d.field === 'roots'))!;
    show(rec.id);
    expect(document.querySelector('dt')!.textContent).toBe('Injury & deficit');
  });

  it('has all five buttons beside the name of one structure, and moves two to the bar for a group', () => {
    show('biceps-brachii');
    for (const name of ['Select several', 'Export for 3D printing', 'Isolate Biceps brachii', 'Hide Biceps brachii', 'Clear selection'])
      expect(screen.getAllByRole('button', { name })).toHaveLength(1);
    cleanup();
    show('biceps-brachii', [{ kind: 'structure', id: 'humerus' }, { kind: 'structure', id: 'biceps-brachii' }]);
    expect(screen.getByText('2 selected')).toBeTruthy();
    expect(screen.getAllByRole('button', { name: 'Select several' })).toHaveLength(1);
    expect(screen.getByRole('button', { name: 'Hide 2 structures' })).toBeTruthy();
  });

  it('opens the model parts and the sources when asked', () => {
    show('biceps-brachii');
    expect(screen.queryByText('Long head of biceps brachii')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Model parts (2)' }));
    expect(screen.getByText('Long head of biceps brachii')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /^Sources/ }));
    expect(screen.getByRole('button', { name: /^Sources/ }).getAttribute('aria-expanded')).toBe('true');
  });
});

it('starts the quiz from the start page, and has no such button once a structure is chosen', () => {
  let started = 0;
  const quiz = handlers.onStartQuiz;
  handlers.onStartQuiz = () => void started++;
  show(null);
  fireEvent.click(screen.getByRole('button', { name: 'Start MRCS quiz' }));
  handlers.onStartQuiz = quiz;
  expect(started).toBe(1);
  cleanup();
  show('biceps-brachii');
  expect(screen.queryByRole('button', { name: 'Start MRCS quiz' })).toBeNull();
});
