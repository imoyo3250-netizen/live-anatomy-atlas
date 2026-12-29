import { forwardRef } from 'react';
import { ChevronsLeft, ChevronsRight } from 'lucide-react';

interface CollapseButtonProps {
  /** The edge of the page the panel sits against: its arrows point there to close, and away to open */
  side: 'left' | 'right';
  open: boolean;
  /** As in "Hide layers panel" */
  panel: string;
  onToggle: () => void;
  className?: string;
}

/** Closes a side panel to a slim strip, and opens it again. */
export const CollapseButton = forwardRef<HTMLButtonElement, CollapseButtonProps>(
  ({ side, open, panel, onToggle, className = '' }, ref) => {
    const Arrows = (side === 'right') === open ? ChevronsRight : ChevronsLeft;
    const label = `${open ? 'Hide' : 'Show'} ${panel} panel`;
    return (
      <button
        ref={ref}
        type="button"
        onClick={onToggle}
        title={label}
        aria-label={label}
        className={`inline-flex shrink-0 items-center justify-center p-1.5 rounded border border-atlas-border text-atlas-muted hover:text-atlas-ink hover:border-atlas-ochre ${className}`}
      >
        <Arrows className="w-4 h-4" />
      </button>
    );
  }
);
CollapseButton.displayName = 'CollapseButton';
