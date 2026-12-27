import FACT_SOURCES from '../data/factSources.json';

const LINKS = FACT_SOURCES as Record<string, string>;

/** Each source once. A fact checked against several lists them with semicolons between. */
export function splitSources(sources: string[]): string[] {
  return [...new Set(sources.flatMap((s) => s.split('; ')))];
}

/** The pages the facts were checked against, linked where the page is known. */
export function SourceList({ sources }: { sources: string[] }) {
  return (
    <ul className="space-y-1 list-disc pl-4 min-w-0">
      {splitSources(sources).map((name) => (
        <li key={name} className="break-words">
          {LINKS[name] ? (
            <a
              href={LINKS[name]}
              target="_blank"
              rel="noopener noreferrer"
              className="underline decoration-atlas-ochre/70 underline-offset-2 hover:text-atlas-ink"
            >
              {name}
            </a>
          ) : (
            name
          )}
        </li>
      ))}
    </ul>
  );
}
