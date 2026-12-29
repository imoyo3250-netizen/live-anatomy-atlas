import React from 'react';
import { RotateCcw, Undo2 } from 'lucide-react';

export interface UndoResetProps {
  hiddenCount: number;
  isolated: boolean;
  canUndo: boolean;
  onUndo: () => void;
  onResetAll: () => void;
}

const button =
  'h-7 inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded border border-atlas-border bg-atlas-panelSoft text-xs font-medium text-atlas-ink transition-colors hover:border-atlas-ochre hover:text-atlas-ochreLink disabled:opacity-40 disabled:pointer-events-none';

/**
 * Undo and Reset over the 3D view. Phones have their own in the bottom panel. `row` puts them side by side, for the
 * view beside a scan, where the Move / Rotate pad they otherwise sit under is hidden.
 */
export const UndoReset: React.FC<UndoResetProps & { row?: boolean }> = ({ hiddenCount, isolated, canUndo, onUndo, onResetAll, row }) => (
  <div
    className={`hidden md:flex gap-1 rounded-lg border border-atlas-border bg-atlas-panel/95 shadow-sm select-none ${
      row ? 'p-1' : 'flex-col w-[92px] p-1.5'
    }`}
  >
    <button type="button" onClick={onUndo} disabled={!canUndo} title="Undo hide (U)" className={`${button} ${row ? 'px-2' : 'px-1'}`}>
      <Undo2 className="w-3.5 h-3.5" />
      Undo
    </button>
    <button type="button" onClick={onResetAll} title="Show everything again and re-centre" className={`${button} ${row ? 'px-2' : 'px-1'}`}>
      <RotateCcw className="w-3.5 h-3.5" />
      Reset{hiddenCount > 0 || isolated ? ' *' : ''}
    </button>
  </div>
);
