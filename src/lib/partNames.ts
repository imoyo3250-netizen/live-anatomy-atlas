/**
 * Names shown for parts that Z-Anatomy names wrongly. Only what people read changes: the model files,
 * links and lists keep the old name, because every body, scan and saved link finds the part by it.
 */
const CORRECTED: Record<string, string> = {
  // It lies on the outer surface, over the insula
  'Insula (Subcentral gyrus and ant. and post. sulci*)': 'Subcentral gyrus (with anterior and posterior subcentral sulci)',
  // It lies on the outer side of the frontal lobe, not beside the paracentral lobule
  'Paracentral sulcus': 'Middle frontal sulcus',
};

/** The name to show for a part, keeping `.l` or `.r` if it has one. */
export function correctName(name: string): string {
  const side = /\.[lr]$/.exec(name)?.[0] ?? '';
  const base = side ? name.slice(0, -side.length) : name;
  return base in CORRECTED ? CORRECTED[base] + side : name;
}
