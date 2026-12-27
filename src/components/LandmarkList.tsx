import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { getLandmarks, isSamePlace, landmarkKey } from '../data/landmarks';
import { getMeshesForBase } from '../lib/anatomyGraph';

export interface LandmarkControls {
  /** Key of the landmark whose name is showing, see landmarkKey. */
  active: string | null;
  showsAll: boolean;
  onPick: (key: string | null) => void;
  onToggleAll: () => void;
}

/** The landmarks of the selected bones, so one that faces away can be found by name. */
export const LandmarkList: React.FC<LandmarkControls & { bases: string[] }> = ({ bases, active, showsAll, onPick, onToggleAll }) => {
  const [isOpen, setIsOpen] = useState(false);
  const bones = bases.flatMap((base) => getMeshesForBase(base).slice(0, 1));
  const all = bones.flatMap((bone) => getLandmarks(bone, true));
  if (all.length === 0) return null;
  const main = bones.flatMap((bone) => getLandmarks(bone));
  const shown = showsAll ? all : main;
  return (
    <div className="rounded-lg border border-atlas-border bg-atlas-panelSoft/80 p-3 text-xs">
      <button
        type="button"
        aria-expanded={isOpen}
        onClick={() => setIsOpen((v) => !v)}
        className="w-full flex items-center justify-between gap-2 font-semibold text-atlas-ink"
      >
        <span>
          {shown.length} {shown.length === 1 ? 'landmark' : 'landmarks'}{' '}
          <span className="font-normal text-atlas-muted">Tap a dot to name it</span>
        </span>
        <ChevronDown className={`w-4 h-4 shrink-0 text-atlas-muted transition-transform ${isOpen ? 'rotate-180' : ''}`} />
      </button>
      {isOpen && (
        <div className="mt-2 flex flex-wrap gap-1.5">
          {shown.map((landmark) => {
            const id = landmarkKey(landmark);
            const isActive = isSamePlace(id, active);
            return (
              <button
                key={id}
                type="button"
                aria-pressed={isActive}
                onClick={() => onPick(isActive ? null : id)}
                className={`rounded-md border px-2 py-1 font-medium transition-colors ${
                  isActive
                    ? 'border-atlas-ochre bg-amber-50 text-atlas-ink'
                    : 'border-atlas-border bg-atlas-panel text-atlas-ink hover:border-atlas-ochre'
                }`}
              >
                {landmark.name}
                {landmark.isVariable && <span className="font-normal text-atlas-muted"> (not always present)</span>}
              </button>
            );
          })}
          {all.length > main.length && (
            <button type="button" onClick={onToggleAll} className="px-1 py-1 font-medium text-atlas-ochreLink hover:text-atlas-ink">
              {showsAll ? 'Show main ones' : `Show all ${all.length}`}
            </button>
          )}
        </div>
      )}
    </div>
  );
};
