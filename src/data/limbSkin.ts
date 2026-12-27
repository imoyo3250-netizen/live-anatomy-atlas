import type { RootOrNerveCase } from './rootOrNerve';

/** What a limb's skin chart needs: its drawing, its areas and which injury makes which area numb. */
export type LimbView = 'front' | 'back' | 'sole';

export interface ViewShapes {
  outline: string;
  roots: Partial<Record<string, string>>;
  nerves: Partial<Record<string, string>>;
}

export interface SkinArea {
  id: string;
  /** "C6 root", or the nerve's name. */
  name: string;
  /** Printed on the drawing. */
  short: string;
  skin: string;
  color: string;
  /** The injury a tap opens: one that makes this patch numb. None if the nerve map has no such injury. */
  lesionId?: string;
  label: Partial<Record<LimbView, [number, number]>>;
}

/** The skin an injury makes numb, as the nerve map's own text gives it. */
export interface NumbSkin {
  by: 'root' | 'nerve';
  areas: ReadonlyArray<string>;
  note?: string;
}

export interface LimbSkin {
  limb: 'arm' | 'leg';
  /** Left to right, each with the part of the drawing it shows. */
  views: ReadonlyArray<{ id: LimbView; name: string; viewBox: string }>;
  shapes: Partial<Record<LimbView, ViewShapes>>;
  roots: SkinArea[];
  nerves: SkinArea[];
  numb: Record<string, NumbSkin>;
  /** Said of an area with no injury to open. */
  outside: string;
  /** Nerves worth comparing with a root: the ones whose cut makes skin numb. */
  compareNerves: string[];
  firstPair: { root: string; nerve: string };
  cases: RootOrNerveCase[];
  about: string;
  sources: string;
  /** False until a doctor has checked everything on the chart. */
  checked: boolean;
}
