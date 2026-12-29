import { useEffect, useMemo, useState } from 'react';
import type { ViewScope } from '../types/anatomy';
import type { MriChoice } from './mriScans';
import { getCtNames } from './ctNames';
import { findCtLabels, getCtSource, getCtView, loadCtOutlines, loadCtScan, loadSoftScan, widenCtView, type CtScan } from './ctScan';

export interface RegionScan {
  source: string;
  /** Cut to the region, or null until it has loaded. A big MRI is its small copy at first (`scan.soft`). */
  scan: CtScan | null;
  failed: boolean;
  retry: () => void;
  /** Outlines worth naming, the most important first. */
  names: string[];
}

/** Loads the CT or the MRI of a region once it is wanted, or only what is outlined on it, and cuts it to the region. */
export function useRegionScan(scope: ViewScope, wantsMri: MriChoice, isWanted: boolean, selectedMeshes: Set<string>, outlinesOnly = false): RegionScan {
  const source = getCtSource(scope, wantsMri);
  const [scans, setScans] = useState<Partial<Record<string, CtScan>>>({});
  const [failedSource, setFailedSource] = useState<string | null>(null);
  const key = outlinesOnly ? `${source} outlines` : source;
  const sharp = scans[key] ?? null;
  const failed = failedSource === key;
  const [soft, setSoft] = useState<{ key: string; scan: CtScan } | null>(null);
  const whole = sharp ?? (soft?.key === key && !failed ? soft.scan : null);

  useEffect(() => {
    if (!isWanted || sharp || failed) return;
    let wanted = true;
    (outlinesOnly ? loadCtOutlines : loadCtScan)(source).then(
      (scan) => {
        if (!wanted) return;
        setScans((prev) => ({ ...prev, [key]: scan }));
        setSoft(null);
      },
      () => wanted && setFailedSource(key)
    );
    if (!outlinesOnly) void loadSoftScan(source).then((scan) => wanted && scan && setSoft({ key, scan }));
    return () => {
      wanted = false;
    };
  }, [isWanted, sharp, source, key, outlinesOnly, failed]);

  const scan = useMemo(() => {
    const view = whole && getCtView(whole, scope);
    return view && widenCtView(view, findCtLabels(view, selectedMeshes));
  }, [whole, scope, selectedMeshes]);
  const names = useMemo(() => getCtNames(scope, wantsMri), [scope, wantsMri]);
  return { source, scan, failed, retry: () => setFailedSource(null), names };
}
