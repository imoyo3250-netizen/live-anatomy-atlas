import React, { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { ThreeEvent, useFrame, useThree } from '@react-three/fiber';
import {
  CLEAR_SPACES,
  cutColour,
  cutInnerSide,
  cutPart,
  hasOpenEnds,
  holdsClearSpace,
  isAirway,
  isFilledChannel,
  isHeartChamber,
  isHollow,
  JOINED_HOLLOWS,
  LARGE_BOWEL,
  prepareForSlicing,
  readyInnerSide,
  type ClearSpace,
  type PartCut,
  type SliceablePart,
} from '../lib/crossSection';
import { findFatArea, findLumen, findSpaceAround } from '../lib/cutFat';
import { drawEndWalls, type EndWall } from '../lib/endWall';
import { closeInnerLines, fillRings } from '../lib/hollowWall';
import { isMeshInScope } from '../lib/anatomyGraph';
import { SLICE_AXES } from '../lib/sliceAxes';
import type { MriChoice } from '../lib/mriScans';
import type { LayerId, SliceAxis } from '../types/anatomy';

/** The plane as the scene uses it: resolved to a height inside the region being viewed. */
export interface ActiveSlice {
  axis: SliceAxis;
  height: number;
  /** +1 keeps everything above the height on that axis, -1 everything below. */
  keep: 1 | -1;
  /** How much of the kept side to show, in metres, or null for all of it. */
  depth: number | null;
  /** Shown beside a CT scan, with the controls outside the view. */
  ct: boolean;
  /** An MRI was asked for in place of the CT, where the region has one. */
  mri: MriChoice;
}

export interface SliceEntry {
  mesh: THREE.Mesh;
  originalName: string;
  baseName: string;
  layer: LayerId;
  geometry: THREE.BufferGeometry;
  matrixWorld: THREE.Matrix4;
}

interface CrossSectionProps {
  slice: ActiveSlice;
  entries: SliceEntry[];
  /** Colour in the gaps between parts as fat. */
  showsFat: boolean;
  /** Fat also goes round vessels and nerves cut on their own, away from any other part. */
  fatFollowsVessels?: boolean;
  /** Fade the fat, as the other parts fade around a selected one. */
  fadesFat: boolean;
  onCentersChange: (centers: Map<string, THREE.Vector3>) => void;
  onSelectMesh: (originalName: string, baseName: string, additive: boolean) => void;
  onHoverMesh: (originalName: string | null) => void;
  onUnhoverMesh: (originalName: string) => void;
}

const PAPER = new THREE.Color('#F3EEE4');
const AIR = new THREE.Color('#2B2826');
const FAT = new THREE.Color('#F0D68C');
/** How far the fat is faded while something is selected. */
const FADED_FAT = 0.7;
/** How far the inside of a hollow organ is faded from the colour of its wall. */
const LUMEN_FADE = 0.55;
/**
 * An upper limb part no nearer the midline than this, in metres, belongs to the arm hanging beside the
 * trunk. So do its nerves and vessels, which can start at the neck and end in the hand.
 */
const ARM_OFFSET = 0.1;
const LONG_LAYERS = new Set<LayerId>(['nerves', 'arteries', 'veins', 'lymphatics']);
const INK = new THREE.Color('#2A1F1A');

/** Outline segments as triangles with no width, for bone cut so thinly that nothing of it is filled. */
function outlineAsArea(lines: number[]): number[] {
  const out: number[] = [];
  for (let i = 0; i < lines.length; i += 4) out.push(lines[i], lines[i + 1], lines[i + 2], lines[i + 3], lines[i + 2], lines[i + 3]);
  return out;
}

/** Nudges the cut surface towards the camera, so the walls ending at the cut do not speckle through it. */
function drawInFront(material: THREE.Material) {
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace(
      '#include <project_vertex>',
      '#include <project_vertex>\n  gl_Position.z -= 1e-5 * gl_Position.w;'
    );
  };
}

export function isOnKeptSide(slice: ActiveSlice, point: THREE.Vector3): boolean {
  const offset = point.getComponent(SLICE_AXES[slice.axis].normal) - slice.height;
  const behind = offset * slice.keep;
  return behind >= -1e-4 && (slice.depth === null || behind <= slice.depth + 1e-4);
}

/** Cuts the model with a plane and fills in the cut surfaces. */
export const CrossSection: React.FC<CrossSectionProps> = ({
  slice,
  entries,
  showsFat,
  fatFollowsVessels = false,
  fadesFat,
  onCentersChange,
  onSelectMesh,
  onHoverMesh,
  onUnhoverMesh,
}) => {
  const { gl, setEvents } = useThree();
  const pointerDownPos = useRef<{ x: number; y: number } | null>(null);
  const hoveredName = useRef<string | null>(null);

  const plane = useMemo(() => new THREE.Plane(), []);
  const backPlane = useMemo(() => new THREE.Plane(), []);
  const hasBack = slice.depth !== null;
  const raycaster = useMemo(() => new THREE.Raycaster(), []);
  const sliceRef = useRef(slice);
  sliceRef.current = slice;

  const showsFatRef = useRef(showsFat);
  showsFatRef.current = showsFat;
  const fadesFatRef = useRef(fadesFat);
  fadesFatRef.current = fadesFat;

  const { fill, depth, outline, fat } = useMemo(() => {
    const fillMaterial = new THREE.MeshBasicMaterial({
      vertexColors: true,
      side: THREE.DoubleSide,
      toneMapped: false,
      // Painted in order, so a vessel inside a muscle lands on top. The depth pass below then hides
      // what is behind the cut.
      depthWrite: false,
    });
    drawInFront(fillMaterial);
    const depthMaterial = fillMaterial.clone();
    drawInFront(depthMaterial);
    depthMaterial.colorWrite = false;
    depthMaterial.depthWrite = true;
    const fillMesh = new THREE.Mesh(new THREE.BufferGeometry(), fillMaterial);
    const depthMesh = new THREE.Mesh(fillMesh.geometry, depthMaterial);
    const lineMaterial = new THREE.LineBasicMaterial({ vertexColors: true, toneMapped: false, depthWrite: false });
    drawInFront(lineMaterial);
    const lineMesh = new THREE.LineSegments(new THREE.BufferGeometry(), lineMaterial);
    // Painted first and never picked: it is not part of the model
    const fatMesh = new THREE.Mesh(new THREE.BufferGeometry(), fillMaterial);
    fatMesh.name = 'cross-section-fat';
    fatMesh.renderOrder = 19;
    fatMesh.raycast = () => {};
    fillMesh.name = 'cross-section-fill';
    fillMesh.renderOrder = 20;
    lineMesh.renderOrder = 21;
    depthMesh.renderOrder = 22;
    depthMesh.raycast = () => {};
    lineMesh.raycast = () => {};
    for (const object of [fatMesh, fillMesh, depthMesh, lineMesh]) object.frustumCulled = false;
    return { fill: fillMesh, depth: depthMesh, outline: lineMesh, fat: fatMesh };
  }, []);

  useEffect(
    () => () => {
      fill.geometry.dispose();
      outline.geometry.dispose();
      fat.geometry.dispose();
      for (const m of [fill.material, depth.material, outline.material]) (m as THREE.Material).dispose();
    },
    [fill, depth, outline, fat]
  );

  useEffect(() => {
    gl.clippingPlanes = hasBack ? [plane, backPlane] : [plane];
    // Clicks must not land on the half that has been cut away
    setEvents({
      filter: (hits) =>
        hits.filter((hit) => hit.object === fill || isOnKeptSide(sliceRef.current, hit.point)),
    });
    return () => {
      gl.clippingPlanes = [];
      setEvents({ filter: undefined });
      if (hoveredName.current) onUnhoverMesh(hoveredName.current);
      document.body.style.cursor = 'auto';
    };
  }, [gl, plane, backPlane, hasBack, fill, setEvents, onUnhoverMesh]);

  // With no depth to it a slice is only its cut surface, so the bodies of the parts are not drawn at all
  const isThin = slice.depth === 0;
  useEffect(() => {
    if (!isThin) return;
    for (const { mesh } of entries) mesh.layers.disable(0);
    return () => {
      for (const { mesh } of entries) mesh.layers.enable(0);
    };
  }, [entries, isThin]);

  const boxes = useMemo(() => {
    const out = new Float32Array(entries.length * 6);
    const box = new THREE.Box3();
    entries.forEach((entry, i) => {
      if (!entry.geometry.boundingBox) entry.geometry.computeBoundingBox();
      box.copy(entry.geometry.boundingBox!).applyMatrix4(entry.matrixWorld);
      out.set([...box.min.toArray(), ...box.max.toArray()], i * 6);
    });
    return out;
  }, [entries]);

  const armMeshes = useMemo(
    () =>
      new Set(
        entries
          .filter(
            (entry, i) =>
              (LONG_LAYERS.has(entry.layer) || Math.max(boxes[i * 6], -boxes[i * 6 + 3]) > ARM_OFFSET) &&
              isMeshInScope(entry.originalName, 'both-upper-limbs')
          )
          .map((entry) => entry.mesh)
      ),
    [entries, boxes]
  );
  const prepared = useRef(new WeakMap<THREE.Mesh, SliceablePart>());
  const cuts = useRef<{ key: string; byMesh: Map<THREE.Mesh, PartCut | null> }>({ key: '', byMesh: new Map() });
  const midlineCuts = useRef(new Map<ClearSpace, { entries: SliceEntry[]; middle: number; fills: number[][] | null }>());
  const lastLook = useRef<unknown[]>([]);
  const lastCenters = useRef('');
  const facePart = useRef<{ ends: number[]; entries: SliceEntry[] }>({ ends: [], entries: [] });

  const getPart = (entry: SliceEntry) => {
    let part = prepared.current.get(entry.mesh);
    if (!part) {
      part = prepareForSlicing(entry.geometry, entry.matrixWorld, entry.layer, entry.baseName);
      prepared.current.set(entry.mesh, part);
    }
    return part;
  };

  // One hollow organ at a time while nothing else is going on, so the slider never waits for them
  useEffect(() => {
    if (!showsFat) return;
    const left = entries.filter((entry) => hasOpenEnds(entry.baseName));
    let timer = 0;
    const next = () => {
      const entry = left.pop();
      if (!entry) return;
      readyInnerSide(getPart(entry));
      timer = window.setTimeout(next, 60);
    };
    timer = window.setTimeout(next, 300);
    return () => window.clearTimeout(timer);
  }, [entries, showsFat]);

  // Runs before drawing. Follows each part's live visibility and colour, so layers, highlights,
  // hiding and isolating all apply to the cut surface too.
  useFrame(() => {
    const { axis, height, keep, depth: shown } = sliceRef.current;
    const { normal, u, v } = SLICE_AXES[axis];
    plane.normal.set(0, 0, 0).setComponent(normal, keep);
    plane.constant = -keep * height;
    // Never less than the gap the cut surface is drawn at, or it would be clipped away too
    backPlane.normal.copy(plane.normal).negate();
    backPlane.constant = keep * height + Math.max(shown ?? 0, 5e-5);

    const hasFat = showsFatRef.current;
    const key = `${axis}:${height}:${hasFat}`;
    if (cuts.current.key !== key) cuts.current = { key, byMesh: new Map() };

    const crossing: SliceEntry[] = [];
    const look: unknown[] = [key, keep, fadesFatRef.current];
    for (let i = 0; i < entries.length; i++) {
      if (boxes[i * 6 + normal] > height || boxes[i * 6 + 3 + normal] < height) continue;
      const { mesh } = entries[i];
      if (!mesh.visible && !mesh.userData.cutWhenHidden) continue;
      crossing.push(entries[i]);
      look.push(mesh, mesh.material);
    }
    const previous = lastLook.current;
    if (look.length === previous.length && look.every((x, i) => x === previous[i])) return;
    lastLook.current = look;

    const colourOf = (entry: SliceEntry) => {
      const material = entry.mesh.material as THREE.MeshStandardMaterial;
      const own = material.userData.plainColour ? cutColour(entry.baseName) : null;
      return {
        color: isAirway(entry.baseName) ? AIR : own ? new THREE.Color(own) : material.color,
        strength: material.transparent ? material.opacity : 1,
      };
    };
    const parts: Array<{ entry: SliceEntry; cut: PartCut }> = [];
    for (const entry of crossing) {
      let cut = cuts.current.byMesh.get(entry.mesh);
      if (cut === undefined) {
        cut = cutPart(getPart(entry), axis, height);
        if (cut && hasFat && cut.fill.length > 0) {
          if (hasOpenEnds(entry.baseName)) {
            cut.innerLines = cutInnerSide(getPart(entry), axis, height);
            for (const value of fillRings(closeInnerLines(cut.innerLines))) cut.cavities.push(value);
          } else if (isHeartChamber(entry.baseName) && cut.cavities.length === 0) cut.cavities = findLumen(cut.fill);
        }
        cuts.current.byMesh.set(entry.mesh, cut);
      }
      if (cut) parts.push({ entry, cut });
    }
    const lumenOf = ({ entry, cut }: { entry: SliceEntry; cut: PartCut }) =>
      hasFat && (isHollow(entry.baseName) || isFilledChannel(entry.baseName, entry.layer)) ? cut.cavities : [];
    const sizeOf = (p: { entry: SliceEntry; cut: PartCut }) => p.cut.area + (lumenOf(p).length > 0 ? p.cut.cavityArea : 0);
    // Largest first: whatever lies inside a bigger part is painted over it
    parts.sort((a, b) => sizeOf(b) - sizeOf(a));

    // The model has no wall where the large bowel is cut through an open end, so one is drawn in
    const endWalls = new Map<PartCut, EndWall>();
    if (hasFat) {
      const bowel = parts.filter((p) => LARGE_BOWEL.test(p.entry.baseName));
      const walls = drawEndWalls(
        bowel.map((p) => ({ cut: p.cut, opensOut: p.entry.baseName === 'Anal canal' })),
        parts.filter((p) => !bowel.includes(p)).map((p) => p.cut.fill)
      );
      walls.forEach((wall, i) => wall && endWalls.set(bowel[i].cut, wall));
    }
    const faceOf = (p: { entry: SliceEntry; cut: PartCut }) => {
      const added = endWalls.get(p.cut);
      const lumen = lumenOf(p);
      if (!added) return { lumen, fill: p.cut.fill, lines: p.cut.lines };
      return {
        lumen: lumen.concat(added.space),
        fill: p.cut.fill.concat(added.wall),
        lines: p.cut.lines.concat(added.lines),
      };
    };
    const faces = parts.map(faceOf);

    const fillCount = faces.reduce((n, face) => n + (face.fill.length + face.lumen.length) / 2, 0);
    const lineCount = faces.reduce((n, face) => n + face.lines.length / 2, 0);
    const positions = new Float32Array(fillCount * 3);
    const colors = new Float32Array(fillCount * 3);
    const linePositions = new Float32Array(lineCount * 3);
    const lineColors = new Float32Array(lineCount * 3);
    const level = height + keep * 2e-5;
    const color = new THREE.Color();
    const tendonColor = new THREE.Color();
    const lumenColor = new THREE.Color();
    const ends: number[] = [];
    const owners: SliceEntry[] = [];
    const centers = new Map<string, THREE.Vector3>();
    let f = 0;
    let l = 0;

    for (const [part, { entry, cut }] of parts.entries()) {
      const material = entry.mesh.material as THREE.MeshStandardMaterial;
      const { color: plain, strength } = colourOf(entry);
      color.copy(plain).lerp(PAPER, 1 - strength);
      tendonColor.copy(material.userData.tendonColor ?? material.color).lerp(PAPER, 1 - strength);
      const { lumen, fill: solid, lines } = faces[part];
      lumenColor.copy(color).lerp(PAPER, isHollow(entry.baseName) ? LUMEN_FADE : 0);
      for (let i = 0; i < lumen.length; i += 2, f++) {
        positions[f * 3 + normal] = level;
        positions[f * 3 + u] = lumen[i];
        positions[f * 3 + v] = lumen[i + 1];
        lumenColor.toArray(colors, f * 3);
      }
      for (let i = 0; i < solid.length; i += 2, f++) {
        positions[f * 3 + normal] = level;
        positions[f * 3 + u] = solid[i];
        positions[f * 3 + v] = solid[i + 1];
        (cut.fillIsTendon[Math.floor(i / 6)] ? tendonColor : color).toArray(colors, f * 3);
      }
      if (solid.length + lumen.length > 0) {
        ends.push(f / 3);
        owners.push(entry);
        color.lerp(INK, 0.55 * strength);
        tendonColor.lerp(INK, 0.55 * strength);
      }
      for (let i = 0; i < lines.length; i += 2, l++) {
        linePositions[l * 3 + normal] = level;
        linePositions[l * 3 + u] = lines[i];
        linePositions[l * 3 + v] = lines[i + 1];
        (cut.lineIsTendon[Math.floor(i / 4)] ? tendonColor : color).toArray(lineColors, l * 3);
      }
      const center = new THREE.Vector3().setComponent(normal, level);
      center.setComponent(u, cut.center[0]).setComponent(v, cut.center[1]);
      centers.set(entry.originalName, center);
    }
    facePart.current = { ends, entries: owners };

    const fillGeometry = new THREE.BufferGeometry();
    fillGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    fillGeometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    const lineGeometry = new THREE.BufferGeometry();
    lineGeometry.setAttribute('position', new THREE.BufferAttribute(linePositions, 3));
    lineGeometry.setAttribute('color', new THREE.BufferAttribute(lineColors, 3));
    fill.geometry.dispose();
    outline.geometry.dispose();
    fill.geometry = fillGeometry;
    depth.geometry = fillGeometry;
    outline.geometry = lineGeometry;
    fill.userData.parts = parts;

    // The arms get their own fat, or it would join them to the trunk they hang beside
    const isArm = (p: { entry: SliceEntry }) => armMeshes.has(p.entry.mesh);
    const fatArea = hasFat
      ? [parts.filter((p) => !isArm(p)), parts.filter(isArm)].flatMap((group) =>
          findFatArea(
            group.map((p) => p.cut.fill),
            group.filter((p) => fatFollowsVessels || !LONG_LAYERS.has(p.entry.layer)).map((p) => p.cut.fill)
          )
        )
      : [];
    const clear: number[] = [];
    if (fatArea.length > 0) {
      const walls = parts.filter((p) => p.entry.layer === 'bones' || p.entry.layer === 'cartilage').flatMap((p) => [
        p.cut.fill,
        outlineAsArea(p.cut.lines),
      ]);
      for (const clearSpace of CLEAR_SPACES) {
        const { holds, bridge, margin, midline } = clearSpace;
        const isHolder = (entry: SliceEntry) =>
          holds(entry.baseName, entry.layer, isMeshInScope(entry.originalName, 'brain'));
        // A lining or an open passage is only an outline, so what it wraps round counts instead
        const shapesOf = (entry: SliceEntry, cut: PartCut) => [
          cut.fill,
          ...(holdsClearSpace(entry.baseName) ? [cut.cavities] : []),
          ...(isAirway(entry.baseName) ? [outlineAsArea(cut.lines)] : []),
        ];
        const holders = parts.filter((p) => isHolder(p.entry)).flatMap((p) => shapesOf(p.entry, p.cut));
        if (midline && axis === 'sagittal') {
          let found = midlineCuts.current.get(clearSpace);
          if (found?.entries !== entries) {
            let from = Infinity;
            let to = -Infinity;
            entries.forEach((entry, i) => {
              if (!isHolder(entry)) return;
              from = Math.min(from, boxes[i * 6]);
              to = Math.max(to, boxes[i * 6 + 3]);
            });
            found = { entries, middle: (from + to) / 2, fills: null };
            midlineCuts.current.set(clearSpace, found);
          }
          if (Math.abs(height - found.middle) < midline.within) {
            const { middle } = found;
            found.fills ??= entries.filter(isHolder).flatMap((entry) =>
              midline.at.flatMap((at) => {
                const cut = cutPart(getPart(entry), axis, middle + at);
                return cut ? shapesOf(entry, cut) : [];
              })
            );
            holders.push(...found.fills);
          }
        }
        const space = findSpaceAround(holders, margin > 0 ? walls : [], bridge, margin);
        for (const value of space) clear.push(value);
      }
      for (const { entry, cut } of parts) if (holdsClearSpace(entry.baseName)) for (const value of cut.cavities) clear.push(value);
    }
    const joined: Array<{ area: number[]; color: THREE.Color }> = [];
    if (fatArea.length > 0) {
      for (const organ of JOINED_HOLLOWS) {
        const lengths = parts.filter((p) => organ.test(p.entry.baseName) && p.cut.innerLines?.length);
        if (lengths.length < 2) continue;
        const { color: tint, strength } = colourOf(lengths[0].entry);
        joined.push({
          area: fillRings(closeInnerLines(lengths.flatMap((p) => p.cut.innerLines!))),
          color: tint.clone().lerp(PAPER, 1 - strength).lerp(PAPER, LUMEN_FADE),
        });
      }
    }
    const fatColor = FAT.clone().lerp(PAPER, fadesFatRef.current ? FADED_FAT : 0);
    const areas = [{ area: fatArea, color: fatColor }, { area: clear, color: PAPER }, ...joined];
    const behind = areas.flatMap(({ area }) => area);
    const fatPositions = new Float32Array((behind.length / 2) * 3);
    const fatColors = new Float32Array(fatPositions.length);
    for (let i = 0; i < behind.length / 2; i++) {
      fatPositions[i * 3 + normal] = level;
      fatPositions[i * 3 + u] = behind[i * 2];
      fatPositions[i * 3 + v] = behind[i * 2 + 1];
    }
    let painted = 0;
    for (const { area, color: tint } of areas) {
      for (let i = 0; i < area.length; i += 2) tint.toArray(fatColors, painted++ * 3);
    }
    fat.geometry.dispose();
    fat.geometry = new THREE.BufferGeometry();
    fat.geometry.setAttribute('position', new THREE.BufferAttribute(fatPositions, 3));
    fat.geometry.setAttribute('color', new THREE.BufferAttribute(fatColors, 3));

    const centersKey = `${key}|${parts.map((p) => p.entry.originalName).join()}`;
    if (centersKey !== lastCenters.current) {
      lastCenters.current = centersKey;
      onCentersChange(centers);
    }
  }, -1);

  const partAt = (e: ThreeEvent<PointerEvent>): SliceEntry | null => {
    const { ends, entries: owners } = facePart.current;
    // Parts overlap where one lies inside another: the last one painted is the one on show.
    // The event itself only carries the first face it hit, so look up all of them.
    raycaster.set(e.ray.origin, e.ray.direction);
    const faces = raycaster.intersectObject(fill, false).map((hit) => hit.faceIndex ?? 0);
    if (faces.length === 0) return null;
    const face = Math.max(...faces);
    return owners[ends.findIndex((end) => face < end)] ?? null;
  };

  return (
    <>
      <primitive
        object={fill}
        onPointerDown={(e: ThreeEvent<PointerEvent>) => {
          e.stopPropagation();
          pointerDownPos.current = { x: e.clientX, y: e.clientY };
        }}
        onPointerUp={(e: ThreeEvent<PointerEvent>) => {
          e.stopPropagation();
          const down = pointerDownPos.current;
          pointerDownPos.current = null;
          if (!down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 7) return;
          const part = partAt(e);
          if (part) onSelectMesh(part.originalName, part.baseName, e.nativeEvent.shiftKey);
        }}
        onPointerMove={(e: ThreeEvent<PointerEvent>) => {
          if (e.nativeEvent.buttons) return;
          e.stopPropagation();
          const name = partAt(e)?.originalName ?? null;
          if (!name || name === hoveredName.current) return;
          hoveredName.current = name;
          onHoverMesh(name);
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={() => {
          if (!hoveredName.current) return;
          onUnhoverMesh(hoveredName.current);
          hoveredName.current = null;
          document.body.style.cursor = 'auto';
        }}
      />
      <primitive object={fat} />
      <primitive object={outline} />
      <primitive object={depth} />
    </>
  );
};
