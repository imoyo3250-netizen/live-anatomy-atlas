import { REGION_GROUPS } from '../types/anatomy';

/** The entries of the region menu, under headings. Used by the wide and the phone panel. */
export function RegionOptions() {
  return (
    <>
      {REGION_GROUPS.map(({ heading, options }) => {
        const entries = options.map(({ id, label }) => (
          <option key={id} value={id}>
            {/* Under its own heading the name would stand there twice. A closed menu shows it without the heading */}
            {label === heading ? `Whole ${label.toLowerCase()}` : label}
          </option>
        ));
        return heading ? (
          <optgroup key={heading} label={heading}>
            {entries}
          </optgroup>
        ) : (
          entries
        );
      })}
    </>
  );
}
