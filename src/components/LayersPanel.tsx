import { BodySwitch } from './BodySwitch';
import React, { useMemo, useState } from 'react';
import { ChevronDown, Eye, EyeOff, MapPin, Scissors } from 'lucide-react';
import { getLayerCountsForScope } from '../lib/anatomyGraph';
import { LAYER_COLORS } from '../data/layerColors';
import { getLimbView, keepSide } from '../lib/limbViews';
import { LIMB_SIDES, REGION_OPTIONS, type LayerId, type ViewScope } from '../types/anatomy';

export interface LayersPanelProps {
  scope: ViewScope;
  visibleLayers: Record<LayerId, boolean>;
  layerOpacity: Record<LayerId, number>;
  showAttachments: boolean;
  sliceOn: boolean;
  /** Cross-sections would give away quiz answers' positions, so they are off there */
  sliceAvailable: boolean;
  onChangeScope: (scope: ViewScope) => void;
  onToggleLayer: (layer: LayerId) => void;
  /** Turns every layer on, or every layer off */
  onShowAllLayers: (on: boolean) => void;
  onChangeOpacity: (layer: LayerId, value: number) => void;
  onToggleAttachments: () => void;
  onToggleSlice: () => void;
  onSwitchBody: () => void;
}

export const LAYER_META: Array<{ id: LayerId; label: string }> = [
  { id: 'bones', label: 'Bones' },
  { id: 'ligaments', label: 'Ligaments & joints' },
  { id: 'cartilage', label: 'Cartilage' },
  { id: 'muscles', label: 'Muscles' },
  { id: 'arteries', label: 'Arteries' },
  { id: 'veins', label: 'Veins' },
  { id: 'nerves', label: 'Nerves' },
  { id: 'lymphatics', label: 'Lymphatics' },
  { id: 'organs', label: 'Organs' },
];

/** Names short enough to share a line with their slider. */
const SHORT_LABELS: Partial<Record<LayerId, string>> = { ligaments: 'Joints' };

const SHORTCUTS: Array<[string, string[]]> = [
  ['Rotate 3D', ['←↑↓→']],
  ['Move around', ['WASD']],
  ['Zoom in / out', ['Q / E']],
  ['Select several', ['Shift+click']],
  ['Hide · Undo', ['H', 'U']],
  ['Views · Clear', ['1–4', 'Esc']],
];

const toggle = (on: boolean) =>
  `flex items-center gap-1.5 rounded-md border px-2.5 py-2 text-xs font-medium text-atlas-ink transition-colors ${
    on ? 'border-atlas-ochre bg-amber-50' : 'border-atlas-border bg-atlas-panel hover:border-atlas-ochre'
  }`;

/** The layer controls beside the 3D view on computers and tablets, small enough to show without scrolling. */
export const LayersPanel: React.FC<LayersPanelProps & { onOpenCredits: () => void }> = ({
  scope,
  visibleLayers,
  layerOpacity,
  showAttachments,
  sliceOn,
  sliceAvailable,
  onChangeScope,
  onToggleLayer,
  onShowAllLayers,
  onChangeOpacity,
  onToggleAttachments,
  onToggleSlice,
  onSwitchBody,
  onOpenCredits,
}) => {
  /** The layer being faded, which shows its percentage in place of its eye */
  const [fading, setFading] = useState<LayerId | null>(null);
  const layerCounts = useMemo(() => getLayerCountsForScope(scope), [scope]);
  const limbView = getLimbView(scope);
  const menuValue = limbView ? limbView.limb.scopes[limbView.limb.defaultSide] : scope;
  const getLayerCount = (id: LayerId) => layerCounts[id] ?? 0;

  const anyOn = LAYER_META.some(({ id }) => getLayerCount(id) > 0 && visibleLayers[id]);

  const totalParts = useMemo(
    () => Object.values(layerCounts).reduce((acc, n) => acc + n, 0),
    [layerCounts]
  );

  return (
    <div className="space-y-2.5">
      <BodySwitch disabled={!sliceAvailable} onSwitch={onSwitchBody} />

      {/* Region View Dropdown */}
      <div className="space-y-1.5">
        <div className="relative">
          <select
            aria-label="Region view"
            value={menuValue}
            onChange={(e) => onChangeScope(keepSide(e.target.value as ViewScope, scope))}
            style={{ WebkitAppearance: 'none', appearance: 'none' }}
            className="w-full appearance-none rounded-md border border-atlas-border bg-atlas-panel pl-2.5 pr-8 py-1.5 text-xs font-medium text-atlas-ink hover:border-atlas-ochre cursor-pointer transition-colors"
          >
            {REGION_OPTIONS.map((opt) => (
              <option key={opt.id} value={opt.id}>
                {opt.label}
              </option>
            ))}
          </select>
          <ChevronDown className="w-3.5 h-3.5 text-atlas-muted pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2" />
        </div>
        {limbView && (
          <div
            role="group"
            aria-label={`${limbView.limb.label} side`}
            className="grid grid-cols-3 gap-0.5 rounded-md border border-atlas-border bg-atlas-panel p-0.5"
          >
            {LIMB_SIDES.map((side) => {
              const active = side === limbView.side;
              return (
                <button
                  key={side}
                  type="button"
                  onClick={() => onChangeScope(limbView.limb.scopes[side])}
                  aria-pressed={active}
                  className={`rounded px-2 py-1.5 text-xs font-medium capitalize transition-colors ${
                    active
                      ? 'bg-atlas-ink text-atlas-panel'
                      : 'text-atlas-muted hover:text-atlas-ink'
                  }`}
                >
                  {side}
                </button>
              );
            })}
          </div>
        )}
      </div>

      <div className="flex gap-2">
        <button type="button" onClick={onToggleAttachments} aria-pressed={showAttachments} title="Bone attachments" className={`flex-1 ${toggle(showAttachments)}`}>
          <MapPin className="w-3.5 h-3.5 text-atlas-ochre shrink-0" />
          Attachments
        </button>
        {sliceAvailable && (
          <button type="button" onClick={onToggleSlice} aria-pressed={sliceOn} title="Cross-section" className={`flex-1 ${toggle(sliceOn)}`}>
            <Scissors className="w-3.5 h-3.5 text-atlas-ochre shrink-0" />
            Slice
          </button>
        )}
      </div>

      {/* Anatomical Layers & Opacity */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
          <span className="text-xs uppercase tracking-wider font-medium text-atlas-muted">
            Layers
          </span>
          {/* The padding and border width line this eye up with the ones below */}
          <span className="flex items-center gap-2 pr-[11px] text-xs font-mono text-atlas-muted">
            {totalParts.toLocaleString()} parts
            <button
              type="button"
              onClick={() => onShowAllLayers(!anyOn)}
              aria-label={anyOn ? 'Hide all layers' : 'Show all layers'}
              title={anyOn ? 'Hide all layers' : 'Show all layers'}
              className="hover:text-atlas-ink p-0.5 shrink-0"
            >
              {anyOn ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
            </button>
          </span>
        </div>

        <div className="rounded-md border border-atlas-border/80 bg-atlas-panel divide-y divide-atlas-border/50">
          {LAYER_META.map(({ id, label }) => {
            const count = getLayerCount(id);
            if (count === 0) return null;
            const on = visibleLayers[id];
            const percent = Math.round(layerOpacity[id] * 100);

            return (
              <div key={id} className="flex h-8 items-center gap-2 px-2.5">
                <button
                  type="button"
                  onClick={() => onToggleLayer(id)}
                  aria-pressed={on}
                  title={`${label}: ${count.toLocaleString()} parts`}
                  className="flex h-full w-[84px] shrink-0 items-center gap-2 text-xs font-medium text-atlas-ink hover:text-atlas-ochreLink"
                >
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0 border border-black/10"
                    style={{ backgroundColor: LAYER_COLORS[id], opacity: on ? 1 : 0.3 }}
                  />
                  <span className={on ? '' : 'line-through text-atlas-muted'}>{SHORT_LABELS[id] ?? label}</span>
                </button>
                {on && (
                  <input
                    type="range"
                    aria-label={`${label} opacity`}
                    title={`${percent}%`}
                    min={15}
                    max={100}
                    value={percent}
                    onChange={(e) => {
                      setFading(id);
                      onChangeOpacity(id, Number(e.target.value) / 100);
                    }}
                    onPointerUp={() => setFading(null)}
                    onKeyUp={() => setFading(null)}
                    onBlur={() => setFading(null)}
                    className="min-w-0 flex-1 h-1.5 accent-atlas-ochre cursor-pointer"
                  />
                )}
                {on && fading === id ? (
                  <span className="w-[30px] shrink-0 text-right text-xs font-mono text-atlas-muted">{percent}%</span>
                ) : (
                  <button
                    type="button"
                    onClick={() => onToggleLayer(id)}
                    aria-label={`${on ? 'Hide' : 'Show'} ${label}`}
                    className="ml-auto flex h-full w-[30px] shrink-0 items-center justify-end p-0.5 text-atlas-muted hover:text-atlas-ink"
                  >
                    {on ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>

      <div className="relative text-xs text-atlas-muted">
        <details onToggle={(e) => e.currentTarget.open && e.currentTarget.scrollIntoView({ block: 'nearest' })}>
          <summary className="w-fit cursor-pointer py-1 hover:text-atlas-ink">Shortcuts</summary>
          <div className="mt-1 space-y-1 rounded-md border border-atlas-border/80 bg-atlas-panel p-2.5">
            {SHORTCUTS.map(([action, keys]) => (
              <div key={action} className="flex items-center justify-between gap-1.5">
                <span>{action}</span>
                <span className="inline-flex items-center gap-1">
                  {keys.map((key) => (
                    <kbd key={key} className="rounded border border-atlas-border bg-atlas-panelSoft px-1.5 py-0.5 font-mono text-[11px] text-atlas-ink">
                      {key}
                    </kbd>
                  ))}
                </span>
              </div>
            ))}
          </div>
        </details>
        <button type="button" onClick={onOpenCredits} className="absolute right-0 top-0 py-1 underline underline-offset-2 hover:text-atlas-ink">
          Model credits
        </button>
      </div>
    </div>
  );
};
