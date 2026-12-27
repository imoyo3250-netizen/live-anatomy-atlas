import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree, type ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';

export interface LandmarkDot {
  id: string;
  point: THREE.Vector3;
  /** The bone it sits on, which hides it from behind. */
  bone: THREE.Mesh;
  /** What it says on hover. Left out where that would give away an answer. */
  name?: string;
  /** Shown in the dot, for the quiz. */
  number?: number;
  tone: 'plain' | 'active' | 'right' | 'wrong';
}

const COLOURS: Record<LandmarkDot['tone'], string> = {
  plain: '#8B3FA8',
  active: '#C8841A',
  right: '#0F766E',
  wrong: '#C53644',
};
/** Pixels across: the part that can be tapped, a plain dot, and a numbered pin. */
const TAP_SIZE = 34;
const DOT_SIZE = 13;
const PIN_SIZE = 16;
/** Plain dots closer together than this wait until the reader zooms in, or none of them could be tapped. */
const MIN_GAP = 14;
/** How deep a dot may sit behind the surface and still show, in metres. */
const SKIN = 0.004;
/** A pin on the far side stays, faintly, so that every number in the question can be found. */
const FAR_PIN = 0.35;

const between = new THREE.Vector3();
/** Whether the bone leaves a place on it in plain view from where the eye is. */
export function isInView(point: THREE.Vector3, bone: THREE.Mesh, eye: THREE.Vector3, ray: THREE.Raycaster): boolean {
  between.subVectors(point, eye);
  const distance = between.length();
  ray.set(eye, between.normalize());
  ray.near = 0;
  ray.far = distance;
  const hit = ray.intersectObject(bone, false)[0];
  return !hit || hit.distance > distance - SKIN;
}

const textures = new Map<string, THREE.CanvasTexture>();
function getTexture(tone: LandmarkDot['tone'], number?: number): THREE.CanvasTexture {
  const key = `${tone}-${number ?? ''}`;
  const made = textures.get(key);
  if (made) return made;
  const scale = 3;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = TAP_SIZE * scale;
  const pen = canvas.getContext('2d')!;
  const middle = canvas.width / 2;
  const size = number !== undefined ? PIN_SIZE : tone === 'active' ? DOT_SIZE + 5 : DOT_SIZE;
  pen.beginPath();
  pen.arc(middle, middle, (size * scale) / 2 - (number !== undefined ? 0.6 : 1) * scale, 0, Math.PI * 2);
  pen.fillStyle = COLOURS[tone];
  pen.fill();
  pen.lineWidth = (number !== undefined ? 1.2 : 2) * scale;
  pen.strokeStyle = '#FFFFFF';
  pen.stroke();
  if (number !== undefined) {
    pen.fillStyle = '#FFFFFF';
    pen.font = `700 ${8 * scale}px system-ui, sans-serif`;
    pen.textAlign = 'center';
    pen.textBaseline = 'middle';
    pen.fillText(String(number), middle, middle + scale / 2);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  textures.set(key, texture);
  return texture;
}

/**
 * A dot wins over the bone it sits on, and where the tap areas of several overlap, the one whose middle is nearest the tap.
 * Hidden dots cannot be tapped.
 */
function raycastFirst(this: THREE.Sprite, raycaster: THREE.Raycaster, hits: THREE.Intersection[]) {
  if (!this.visible) return;
  const found: THREE.Intersection[] = [];
  THREE.Sprite.prototype.raycast.call(this, raycaster, found);
  for (const hit of found) hits.push({ ...hit, distance: Math.hypot(hit.uv!.x - 0.5, hit.uv!.y - 0.5) * 0.001 });
}

/** Dots on the bones that keep their size on screen and hide when their side of the bone turns away. */
export const LandmarkDots: React.FC<{
  dots: LandmarkDot[];
  onPick: (id: string) => void;
  onHover: (name: string | null) => void;
}> = ({ dots, onPick, onHover }) => {
  const { camera, size } = useThree();
  const sprites = useRef(new Map<string, THREE.Sprite>());
  const pressed = useRef<{ x: number; y: number } | null>(null);
  const lastView = useRef('');
  const ray = useMemo(() => new THREE.Raycaster(), []);

  useEffect(() => {
    lastView.current = '';
  }, [dots, size]);
  useEffect(
    () => () => {
      onHover(null);
      document.body.style.cursor = 'auto';
    },
    [onHover]
  );

  useFrame(() => {
    const isBoneShown = dots.map((dot) => (dot.bone.visible ? 1 : 0)).join('');
    const view = [...camera.position.toArray(), ...camera.quaternion.toArray()].map((n) => n.toFixed(4)).join() + isBoneShown;
    if (view === lastView.current) return;
    lastView.current = view;
    const kept: THREE.Vector2[] = [];
    // The chosen one first, so that it keeps its place
    for (const dot of [...dots].sort((a, b) => Number(b.tone === 'active') - Number(a.tone === 'active'))) {
      const sprite = sprites.current.get(dot.id);
      if (!sprite) continue;
      const isNear = isInView(dot.point, dot.bone, camera.position, ray);
      // The chosen one stays, so its name never points at nothing
      sprite.visible = dot.bone.visible && (isNear || dot.tone === 'active' || dot.number !== undefined);
      if (sprite.visible && dot.number === undefined) {
        between.copy(dot.point).project(camera);
        const at = new THREE.Vector2((between.x * size.width) / 2, (between.y * size.height) / 2);
        if (dot.tone !== 'active' && kept.some((other) => other.distanceTo(at) < MIN_GAP)) sprite.visible = false;
        else kept.push(at);
      }
      sprite.material.opacity = isNear || dot.tone === 'active' ? 1 : FAR_PIN;
      sprite.renderOrder = (dot.tone === 'plain' ? 40 : 42) + (isNear ? 1 : 0);
    }
  });

  // A sprite that keeps its size is measured against the view at one unit away
  const fov = (camera as THREE.PerspectiveCamera).fov ?? 36;
  const scale = (TAP_SIZE / Math.max(1, size.height)) * 2 * Math.tan(THREE.MathUtils.degToRad(fov / 2));

  return (
    <>
      {dots.map((dot) => (
        <sprite
          key={dot.id}
          ref={(s) => {
            if (s) sprites.current.set(dot.id, s);
            else sprites.current.delete(dot.id);
          }}
          position={dot.point}
          scale={[scale, scale, 1]}
          raycast={raycastFirst}
          onPointerDown={(e: ThreeEvent<PointerEvent>) => {
            e.stopPropagation();
            pressed.current = { x: e.clientX, y: e.clientY };
          }}
          onPointerUp={(e: ThreeEvent<PointerEvent>) => {
            e.stopPropagation();
            const from = pressed.current;
            pressed.current = null;
            if (from && Math.hypot(e.clientX - from.x, e.clientY - from.y) <= 7) onPick(dot.id);
          }}
          onPointerMove={(e: ThreeEvent<PointerEvent>) => {
            if (e.nativeEvent.buttons) return;
            e.stopPropagation();
            document.body.style.cursor = 'pointer';
            onHover(dot.name ?? null);
          }}
          onPointerOut={() => {
            document.body.style.cursor = 'auto';
            onHover(null);
          }}
        >
          <spriteMaterial map={getTexture(dot.tone, dot.number)} sizeAttenuation={false} depthTest={false} depthWrite={false} transparent toneMapped={false} />
        </sprite>
      ))}
    </>
  );
};
