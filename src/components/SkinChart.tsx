import { useEffect, useId, useRef, useState } from 'react';
import { SourceList } from './SourceList';
import {
  ARM_SHAPES,
  GRAYS_SOURCE,
  MOORE_SOURCE,
  NERVE_AREAS,
  NERVE_AREA_SOURCES,
  ROOT_AREAS,
  isRootInjury,
  numbSkinFor,
  rootForLesion,
  type ArmView,
  type NumbSkin,
} from '../data/armSkin';
import { getRegionalLesionById } from '../data/regionalNerveMaps';
import { ROOT_INJURY_NODES } from '../data/rootInjuries';
import { ROOT_OR_NERVE_CASES } from '../data/rootOrNerve';

export type SkinChartMode = 'root' | 'nerve' | 'compare' | 'quiz';

const MODES: Array<[SkinChartMode, string]> = [
  ['root', 'By root'],
  ['nerve', 'By nerve'],
  ['compare', 'Compare'],
  ['quiz', 'Quiz'],
];

/** The nerves worth comparing with a root: the ones whose cut makes skin numb. */
const COMPARE_NERVES = ['axillary-nerve', 'musculocutaneous-nerve', 'radial-nerve', 'median-nerve', 'ulnar-nerve'];

interface Area {
  id: string;
  title: string;
  text: string;
  color: string;
  d?: string;
  label?: [number, number];
}

const areasOf = (by: 'root' | 'nerve', view: ArmView): Area[] =>
  by === 'root'
    ? ROOT_AREAS.map((r) => ({ id: r.id, title: `${r.id}: ${r.skin}`, text: r.id, color: r.color, d: ARM_SHAPES[view].roots[r.id], label: r.label[view] }))
    : NERVE_AREAS.map((n) => ({ id: n.id, title: `${n.name}: ${n.skin}`, text: n.short, color: n.color, d: ARM_SHAPES[view].nerves[n.id], label: n.label[view] }));

/** One arm. With nothing lit every area shows its colour; otherwise the rest fade. */
function Arm({
  view,
  by,
  lit,
  heading,
  plain = false,
  onPick,
}: {
  view: ArmView;
  by: 'root' | 'nerve';
  lit: ReadonlyArray<string> | null;
  heading: string;
  /** The comparison's look: quiet skin, amber for a root and red stripes for a nerve. */
  plain?: boolean;
  onPick?: (id: string) => void;
}) {
  // The page holds a phone and a desktop copy of this chart, so each needs its own pattern
  const stripes = `stripes${useId().replace(/:/g, '')}`;
  const fill = (a: Area) => {
    if (!plain) return a.color;
    if (!lit?.includes(a.id)) return '#F1EADC';
    return by === 'root' ? '#E8A33A' : `url(#${stripes})`;
  };
  const areas = areasOf(by, view).filter((a) => a.d);
  return (
    <figure className="min-w-0 flex-1 m-0">
      <figcaption className="text-center text-xs font-medium text-atlas-muted">{heading}</figcaption>
      <svg viewBox="32 24 152 536" className="mx-auto block w-full max-w-[150px] h-auto select-none" role="group" aria-label={`Left arm, ${heading}`}>
        <defs>
          <pattern id={stripes} width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <rect width="6" height="6" fill="#F3C9C4" />
            <rect width="2.2" height="6" fill="#C53644" />
          </pattern>
        </defs>
        {areas.map((a) => {
          const on = lit?.includes(a.id) ?? false;
          return (
            <path
              key={a.id}
              d={a.d}
              data-area={a.id}
              data-lit={on || undefined}
              fill={fill(a)}
              fillOpacity={plain || !lit || on ? 1 : 0.22}
              stroke={plain ? '#B9AE99' : '#FBF9F4'}
              strokeWidth={plain ? 0.8 : 1.4}
              className={onPick ? 'cursor-pointer outline-none hover:brightness-95 focus-visible:stroke-atlas-ink focus-visible:[stroke-width:3]' : undefined}
              {...(onPick && {
                role: 'button',
                tabIndex: 0,
                'aria-label': a.title,
                'aria-pressed': on,
                onClick: () => onPick(a.id),
                onKeyDown: (e: React.KeyboardEvent) => {
                  if (e.key !== 'Enter' && e.key !== ' ') return;
                  e.preventDefault();
                  onPick(a.id);
                },
              })}
            >
              {onPick && <title>{a.title}</title>}
            </path>
          );
        })}
        <g pointerEvents="none">
          {/* One line round everything lit: the fills go over the lines between neighbours */}
          {areas.filter((a) => lit?.includes(a.id)).map((a) => (
            <path key={a.id} d={a.d} fill="none" stroke={plain && by === 'nerve' ? '#7A1621' : '#3D382F'} strokeWidth="3" />
          ))}
          {areas.filter((a) => lit?.includes(a.id)).map((a) => (
            <path key={`${a.id}-fill`} d={a.d} fill={fill(a)} />
          ))}
          <path d={ARM_SHAPES[view].outline} fill="none" stroke="#3D382F" strokeWidth="1.4" strokeLinejoin="round" />
          {areas.map((a) => {
            if (!a.label) return null;
            const strong = !lit || lit.includes(a.id);
            return (
              <text
                key={a.id}
                x={a.label[0]}
                y={a.label[1] + 4}
                textAnchor="middle"
                fontSize={by === 'root' ? 12 : 9}
                fontWeight={strong ? 700 : 500}
                fill={strong ? '#1E1C18' : '#7A7263'}
                {...(by === 'nerve' && { stroke: '#FBF9F4', strokeWidth: 2.4, paintOrder: 'stroke', strokeLinejoin: 'round' as const })}
              >
                {a.text}
              </text>
            );
          })}
        </g>
      </svg>
    </figure>
  );
}

const litFor = (lesionId: string): ReadonlyArray<string> => numbSkinFor(lesionId)?.areas ?? [];

function Unchecked() {
  return (
    <span className="rounded border border-atlas-ochre/60 bg-atlas-panel px-1.5 py-0.5 text-[11px] font-medium text-atlas-ochreLink">
      Not yet checked by a doctor
    </span>
  );
}

function CompareFacts({ rootId, nerveId }: { rootId: string; nerveId: string }) {
  const [r, n] = [getRegionalLesionById(rootId), getRegionalLesionById(nerveId)];
  if (!r || !n) return null;
  const rows = [
    ['Numb skin', r.sensoryDeficit, n.sensoryDeficit],
    ['Weakness', r.motorSummary, n.motorSummary],
    ['On examination', r.clinicalPicture, n.clinicalPicture],
  ];
  return (
    <table className="w-full table-fixed text-xs leading-relaxed">
      <thead>
        <tr className="text-left text-atlas-ink">
          <th className="w-1/2 pr-3 pb-1 font-semibold">{r.label}</th>
          <th className="w-1/2 pb-1 font-semibold">{n.label}</th>
        </tr>
      </thead>
      <tbody>
        {rows.map(([name, a, b]) => (
          <tr key={name} className="align-top border-t border-atlas-border/70 text-atlas-muted">
            <td className="pr-3 py-1.5"><span className="block font-medium text-atlas-ink">{name}</span>{a}</td>
            <td className="py-1.5"><span className="block font-medium text-atlas-ink">{name}</span>{b}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function RootOrNerveQuiz() {
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [right, setRight] = useState(0);
  const done = index >= ROOT_OR_NERVE_CASES.length;
  const restart = () => {
    setIndex(0);
    setPicked(null);
    setRight(0);
  };
  if (done) {
    return (
      <div className="space-y-3 text-sm">
        <p className="text-atlas-ink" role="status">You got {right} of {ROOT_OR_NERVE_CASES.length} right.</p>
        <button type="button" onClick={restart} className="rounded-md bg-atlas-ochre px-3 py-2 text-sm font-medium text-white">Start again</button>
      </div>
    );
  }
  const q = ROOT_OR_NERVE_CASES[index];
  // The right answer beside the wrong one you chose, or beside a choice of the other kind
  const other = picked && picked !== q.answer ? picked : q.options.find((o) => isRootInjury(o) !== isRootInjury(q.answer))!;
  const view: ArmView = q.answer === 'radial-nerve' ? 'back' : 'front';
  return (
    <div className="space-y-3 text-sm">
      <div className="flex justify-between text-xs text-atlas-muted">
        <span>Case {index + 1} of {ROOT_OR_NERVE_CASES.length}</span>
        <span>{right} right</span>
      </div>
      <ul className="list-disc space-y-1 pl-5 text-atlas-ink">
        {q.findings.map((f) => <li key={f}>{f}</li>)}
      </ul>
      <p className="font-medium text-atlas-ink">Root or nerve?</p>
      <div className="grid gap-1.5">
        {q.options.map((id) => {
          const node = getRegionalLesionById(id)!;
          const state = !picked ? '' : id === q.answer ? 'border-atlas-teal bg-emerald-50' : id === picked ? 'border-atlas-artery bg-rose-50' : 'opacity-60';
          return (
            <button
              key={id}
              type="button"
              disabled={!!picked}
              onClick={() => {
                setPicked(id);
                if (id === q.answer) setRight((s) => s + 1);
              }}
              className={`flex min-h-[44px] items-center justify-between rounded-md border border-atlas-border bg-atlas-panel px-3 py-2 text-left text-atlas-ink enabled:hover:border-atlas-ochre ${state}`}
            >
              <span>{node.shortLabel}{isRootInjury(id) ? ' root' : ' nerve'}</span>
              {picked && id === q.answer && <span className="text-xs font-medium text-atlas-teal">Correct</span>}
              {picked === id && id !== q.answer && <span className="text-xs font-medium text-atlas-artery">Your answer</span>}
            </button>
          );
        })}
      </div>
      {picked && (
        <div className="space-y-3" role="status">
          <p className="leading-relaxed text-atlas-ink">{q.why}</p>
          <div className="flex gap-3">
            {[q.answer, other].map((id) => {
              const numb = numbSkinFor(id);
              const name = `${getRegionalLesionById(id)!.shortLabel}${isRootInjury(id) ? ' root' : ' nerve'}`;
              return <Arm key={id} view={view} by={numb?.by ?? 'nerve'} plain lit={numb?.areas ?? []} heading={numb?.areas.length ? `${name}, ${view}` : `${name}, no numb skin`} />;
            })}
          </div>
          <button
            type="button"
            onClick={() => {
              setPicked(null);
              setIndex((i) => i + 1);
            }}
            className="rounded-md bg-atlas-ochre px-3 py-2 text-sm font-medium text-white"
          >
            {index + 1 < ROOT_OR_NERVE_CASES.length ? 'Next case' : 'See your score'}
          </button>
        </div>
      )}
    </div>
  );
}

const naturalMode = (skin: NumbSkin | null): 'root' | 'nerve' => skin?.by ?? 'nerve';

/** The arm's skin chart under the brachial plexus: what a cut makes numb, and which cut numbs a patch. */
export function SkinChart({
  lesionId,
  defaultLesionId,
  picks,
  mode,
  onChangeMode,
  onSelectLesion,
}: {
  lesionId: string;
  defaultLesionId: string;
  /** Goes up each time an injury is chosen in the panel, even the one already chosen. */
  picks: number;
  mode: SkinChartMode;
  onChangeMode: (mode: SkinChartMode) => void;
  onSelectLesion: (lesionId: string) => void;
}) {
  // An area outside the plexus (C4, T2, supraclavicular) is lit here only; null lights the injury's skin
  const [extra, setExtra] = useState<string | null>(null);
  // Until something is chosen the whole map shows in colour
  const [showAll, setShowAll] = useState(lesionId === defaultLesionId);
  const [compareView, setCompareView] = useState<ArmView>('front');
  const [pair, setPair] = useState({ root: 'root-c6', nerve: 'median-nerve' });
  // What the chart last answered to, so a repeated effect changes nothing
  const seen = useRef<string | null>(null);
  const modeRef = useRef(mode);
  modeRef.current = mode;

  useEffect(() => {
    const now = `${lesionId} ${picks}`;
    const before = seen.current;
    seen.current = now;
    if (before === now) return;
    if (before === null) {
      if (lesionId !== defaultLesionId) onChangeMode(naturalMode(numbSkinFor(lesionId)));
      return;
    }
    setExtra(null);
    setShowAll(false);
    if (modeRef.current === 'quiz') return;
    const isRoot = !!rootForLesion(lesionId);
    if (modeRef.current === 'compare') {
      if (isRoot) return setPair((p) => ({ ...p, root: lesionId }));
      if (COMPARE_NERVES.includes(lesionId)) return setPair((p) => ({ ...p, nerve: lesionId }));
    }
    onChangeMode(naturalMode(numbSkinFor(lesionId)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lesionId, picks]);

  const skin = numbSkinFor(lesionId);
  const node = getRegionalLesionById(lesionId);
  const by = mode === 'nerve' ? 'nerve' : 'root';
  // The other tab shows its whole map: the chosen injury has no areas on it
  const lit = showAll ? null : extra ? [extra] : skin && skin.by === by ? skin.areas : null;

  const pick = (id: string) => {
    const target = (by === 'root' ? ROOT_AREAS : NERVE_AREAS).find((a) => a.id === id)?.lesionId;
    if (target) return onSelectLesion(target);
    setShowAll(false);
    setExtra(id);
  };

  const extraArea = extra ? ROOT_AREAS.find((r) => r.id === extra) ?? NERVE_AREAS.find((n) => n.id === extra) : null;

  return (
    <section aria-label="Skin chart" className="rounded-lg border border-atlas-border bg-atlas-panel p-3.5 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-base font-serif font-semibold text-atlas-ink">Skin chart, left arm</h3>
        <Unchecked />
      </div>
      <div className="flex rounded-md border border-atlas-border bg-atlas-panelSoft p-0.5" role="group" aria-label="Skin chart view">
        {MODES.map(([id, name]) => (
          <button
            key={id}
            type="button"
            aria-pressed={mode === id}
            onClick={() => onChangeMode(id)}
            className={`flex-1 rounded px-2 py-1.5 text-xs font-medium transition-colors ${mode === id ? 'bg-atlas-panel text-atlas-ink shadow-sm' : 'text-atlas-muted hover:text-atlas-ink'}`}
          >
            {name}
          </button>
        ))}
      </div>

      {(mode === 'root' || mode === 'nerve') && (
        <>
          <div className="flex gap-3">
            <Arm view="back" by={by} lit={lit} heading="Back" onPick={pick} />
            <Arm view="front" by={by} lit={lit} heading="Front" onPick={pick} />
          </div>
          <div className="space-y-1.5 text-xs leading-relaxed text-atlas-muted" aria-live="polite">
            {!lit ? (
              <p>Tap a patch of skin to see its {by}, or cut a nerve in the diagram above to see what goes numb.</p>
            ) : (
              <>
                {extraArea ? (
                  <p>
                    <strong className="text-atlas-ink">{'name' in extraArea ? extraArea.name : `${extraArea.id} root`}:</strong> {extraArea.skin} Not part of the brachial plexus, so it has no entry on the map above.
                  </p>
                ) : (
                  <p>
                    <strong className="text-atlas-ink">{node?.label}:</strong>{' '}
                    {lit.length === 0 ? 'no skin to colour. ' : ''}
                    {node?.sensoryDeficit}
                  </p>
                )}
                {!extra && skin?.note && <p>{skin.note}</p>}
                <button type="button" onClick={() => { setShowAll(true); setExtra(null); }} className="font-medium text-atlas-ochreLink underline underline-offset-2">
                  Show all areas
                </button>
              </>
            )}
          </div>
        </>
      )}

      {mode === 'compare' && (
        <>
          <div className="grid grid-cols-2 gap-3 text-xs">
            <label className="space-y-1 text-atlas-muted">
              <span>Root</span>
              <select value={pair.root} onChange={(e) => onSelectLesion(e.target.value)} className="w-full rounded-md border border-atlas-border bg-atlas-panel px-2 py-1.5 text-atlas-ink">
                {ROOT_INJURY_NODES.map((n) => <option key={n.id} value={n.id}>{n.label}</option>)}
              </select>
            </label>
            <label className="space-y-1 text-atlas-muted">
              <span>Nerve</span>
              <select value={pair.nerve} onChange={(e) => onSelectLesion(e.target.value)} className="w-full rounded-md border border-atlas-border bg-atlas-panel px-2 py-1.5 text-atlas-ink">
                {COMPARE_NERVES.map((id) => <option key={id} value={id}>{getRegionalLesionById(id)!.shortLabel}</option>)}
              </select>
            </label>
          </div>
          <div className="flex justify-center gap-1.5" role="group" aria-label="Side of the arm">
            {(['front', 'back'] as const).map((v) => (
              <button key={v} type="button" aria-pressed={compareView === v} onClick={() => setCompareView(v)} className={`rounded-md border px-3 py-1 text-xs font-medium ${compareView === v ? 'border-atlas-ochre bg-atlas-panelSoft text-atlas-ink' : 'border-atlas-border text-atlas-muted'}`}>
                {v === 'front' ? 'Front' : 'Back'}
              </button>
            ))}
          </div>
          <div className="flex gap-3">
            <Arm
              view={compareView}
              by="root"
              plain
              lit={litFor(pair.root)}
              heading={getRegionalLesionById(pair.root)!.label}
              onPick={(id) => { const l = ROOT_AREAS.find((r) => r.id === id)?.lesionId; if (l) onSelectLesion(l); }}
            />
            <Arm
              view={compareView}
              by="nerve"
              plain
              lit={litFor(pair.nerve)}
              heading={`${getRegionalLesionById(pair.nerve)!.shortLabel} nerve`}
              onPick={(id) => { const l = NERVE_AREAS.find((n) => n.id === id)?.lesionId; if (l && COMPARE_NERVES.includes(l)) onSelectLesion(l); }}
            />
          </div>
          <CompareFacts rootId={pair.root} nerveId={pair.nerve} />
        </>
      )}

      {mode === 'quiz' && <RootOrNerveQuiz />}

      <details className="text-xs text-atlas-muted">
        <summary className="cursor-pointer font-medium">Where the areas come from</summary>
        <div className="mt-1.5 space-y-1.5">
          <p>Root areas follow Moore, with the index and ring fingers as Gray’s Anatomy for Students shows them. Skin areas overlap and vary between people, so the borders are approximate.</p>
          <SourceList sources={[`${MOORE_SOURCE}; ${GRAYS_SOURCE}; ${NERVE_AREA_SOURCES}`]} />
        </div>
      </details>
    </section>
  );
}
