"""Makes attachment areas for the muscle ends that Z-Anatomy leaves out (attachment_table.py says which).

An area is the part of the bone's surface that lies against the muscle in our own models, with its edge
smoothed. It gives way to the areas Z-Anatomy does have, unless that would leave next to nothing.

For each body: public/<folder>/body-rest/attachments.made.glb and src/data/generated/attachments-made-<body>.json.
Usage: blender -b --factory-startup --python-exit-code 1 --python scripts/make_attachments.py -- male|female
"""
import json
import os
import sys

import bmesh
import bpy
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree

sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from attachment_table import ROWS

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FOLDERS = {"male": "models", "female": "models-female"}
FILES = [
    *(f"upper-limb-left/{n}.glb" for n in ("bones", "muscles", "attachments")),
    *(f"body-rest/{n}.glb" for n in ("bones.outer", "bones.deep", "muscles.outer", "muscles.deep", "attachments")),
    # The cartilages are packed with the ligaments
    "body-rest/ligaments.outer.glb",
    "body-rest/ligaments.deep.glb",
]

LIFT = 0.0005
FINEST = 0.0015
SMALLEST = 6e-6  # square metres; anything smaller is a speck where the two surfaces graze
# How much of a gap to leave to an area that is already there
GAP = 0.0005
CAP = 0.001
AXES = {"U": (2, 1), "D": (2, -1), "F": (1, -1), "B": (1, 1), "L": (0, 1), "M": (0, -1)}


def hyoid_horn(bone, side):
    """Along the upper outer edge of the greater horn, from behind the lesser horn to the tip."""
    points = bone.points
    middle = (points[:, 0].min() + points[:, 0].max()) / 2
    away = (points[:, 0] - middle) * (1 if side == "l" else -1)
    half, away = points[away > 0], away[away > 0]
    front, back = half[:, 1].min(), half[:, 1].max()
    line = []
    for y in np.linspace(front, back, 9)[3:]:
        near = np.abs(half[:, 1] - y) < (back - front) / 12
        if near.any():
            spot = half[near][(away[near] + half[near][:, 2] / 2).argmax()]
            if not line or np.linalg.norm(spot - line[-1]) > FINEST:
                line.append(spot)
    return line


class Surface:
    def __init__(self, points, faces):
        self.points, self.faces = np.array(points), np.array(faces)
        a, b, c = (self.points[self.faces[:, i]] - self.points.mean(0) for i in range(3))
        self.out = 1 if np.einsum("ij,ij->i", a, np.cross(b, c)).sum() >= 0 else -1
        self.tree = BVHTree.FromPolygons([Vector(p) for p in self.points], self.faces.tolist())

    @classmethod
    def of(cls, obj):
        mesh = obj.data
        mesh.calc_loop_triangles()
        return cls([obj.matrix_world @ v.co for v in mesh.vertices], [t.vertices[:] for t in mesh.loop_triangles])


def split(points, faces, tree, margin, finest):
    """Halves every edge longer than `finest`, sharing the new corner between its two faces.

    Faces further than `margin` from the muscle are dropped on the way.
    """
    points, faces = [tuple(p) for p in points], [tuple(f) for f in faces]
    # Corners are shared by place, because the shipped files repeat them along seams
    where, joined, index = {}, [], []
    for p in points:
        key = tuple(round(x * 1e6) for x in p)
        if key not in where:
            where[key] = len(joined)
            joined.append(np.array(p))
        index.append(where[key])
    points, faces = joined, [tuple(index[i] for i in f) for f in faces]
    for _ in range(7):
        middle, new, again = {}, [], False

        def mid(i, j):
            if np.linalg.norm(points[i] - points[j]) <= finest:
                return None
            key = (min(i, j), max(i, j))
            if key not in middle:
                middle[key] = len(points)
                points.append((points[i] + points[j]) / 2)
            return middle[key]

        for a, b, c in faces:
            if len({a, b, c}) < 3:
                continue
            center = (points[a] + points[b] + points[c]) / 3
            around = max(np.linalg.norm(points[i] - center) for i in (a, b, c))
            if tree.find_nearest(Vector(center))[3] > margin + around:
                continue
            ab, bc, ca = mid(a, b), mid(b, c), mid(c, a)
            ring = [x for x in (a, ab, b, bc, c, ca) if x is not None]
            if len(ring) == 3:
                new.append((a, b, c))
                continue
            again = True
            if len(ring) == 6:
                new += [(a, ab, ca), (ab, b, bc), (ca, bc, c), (ab, bc, ca)]
                continue
            # Start the fan at a new corner, so no sliver runs along an old edge
            start = ring.index(next(x for x in (ab, bc, ca) if x is not None))
            ring = ring[start:] + ring[:start]
            new += [(ring[0], ring[i], ring[i + 1]) for i in range(1, len(ring) - 1)]
        faces = new
        if not again:
            break
    return np.array(points), np.array(faces)


class Line:
    """Stands in for a muscle: a line with no inside."""

    out = 0

    def __init__(self, points):
        self.points = np.array(points)
        self.tree = self

    def find_nearest(self, point, _=None):
        a, step = self.points[:-1], np.diff(self.points, axis=0)
        t = (((np.array(point) - a) * step).sum(1) / (step**2).sum(1)).clip(0, 1)[:, None]
        gaps = np.linalg.norm(a + step * t - np.array(point), axis=1)
        # Pointing nowhere, so that no side of the bone counts as the far one
        return point, Vector(), None, float(gaps.min())


def allowed(points, normals, bone, muscle, only, side):
    """Which points the words of a row leave."""
    keep = np.ones(len(points), bool)
    middle = (bone.points[:, 0].min() + bone.points[:, 0].max()) / 2
    aside = np.abs(points[:, 0] - middle)
    for word in only.split():
        if word == "spine":
            keep &= (aside < 0.008) & (points[:, 1] > np.quantile(bone.points[:, 1], 0.6))
        elif word == "side":
            keep &= aside > 0.01
        elif word in ("up", "down"):
            keep &= normals[:, 2] * (1 if word == "up" else -1) > 0.15
        elif word[0] in AXES:
            axis, way = AXES[word[0]]
            if axis == 0 and side == "r":
                way = -way
            keep &= points[:, axis] * way > (muscle.points[:, axis] * way).max() - float(word[1:]) / 1000
    return keep


def surface_near(bone, other, margin, finest):
    """(points, normals, faces) of the part of `bone` around `other`, cut up finely, or None."""
    corners = bone.points[bone.faces]
    low, high = other.points.min(0) - margin, other.points.max(0) + margin
    near = ((corners.max(1) >= low) & (corners.min(1) <= high)).all(1)
    if not near.any():
        return None
    points, faces = split(bone.points, bone.faces[near], other.tree, margin, finest)
    if not len(faces):
        return None
    used = np.unique(faces)
    points, faces = points[used], np.searchsorted(used, faces)
    normals = np.zeros_like(points)
    flat = np.cross(points[faces[:, 1]] - points[faces[:, 0]], points[faces[:, 2]] - points[faces[:, 0]]) * bone.out
    for i in range(3):
        np.add.at(normals, faces[:, i], flat)
    normals /= np.linalg.norm(normals, axis=1, keepdims=True) + 1e-12
    return points, normals, faces


def redraw(bone, drawn, lift=LIFT):
    """An area drawn over `bone` as a part of the bone's own surface, with a smooth edge."""
    margin = 0.004
    across = np.ptp(drawn.points, axis=0).max()
    # The smoothing would rub out the smallest ones on a coarser mesh
    fine = surface_near(bone, drawn, margin, FINEST * (2 if across > 0.12 else 1 if across > 0.012 else 0.3))
    if not fine:
        return None
    points, normals, faces = fine
    field = np.full(len(points), -CAP)
    for i, p in enumerate(points):
        hit, up, _, gap = drawn.tree.find_nearest(Vector(p), margin)
        # The other side of a thin bone faces the other way
        if hit is None or np.dot(up, normals[i]) < 0.2:
            continue
        toward = np.array(hit) - p
        beside = np.linalg.norm(toward - normals[i] * np.dot(toward, normals[i]))
        field[i] = (0.0007 if across > 0.012 else 0.00045) - beside
    return outline(points, normals, faces, field.clip(-CAP, CAP), bone.out, lift, smallest=1e-6)


def area(bone, muscle, reach, only="", side="l", neighbours=(), lift=LIFT):
    """(points, normals, faces, square metres) of the part of `bone` within `reach` of `muscle`, or None."""
    if isinstance(reach, str):
        reach = min(bone.tree.find_nearest(Vector(p))[3] for p in muscle.points) + float(reach) / 1000
    else:
        reach /= 1000
    margin = reach + 0.004
    fine = surface_near(bone, muscle, margin, FINEST * (2 if np.ptp(muscle.points, axis=0).max() > 0.25 else 1))
    if not fine:
        return None
    points, normals, faces = fine

    field = np.full(len(points), -0.01)
    for i, p in enumerate(points):
        hit, up, _, gap = muscle.tree.find_nearest(Vector(p), margin)
        if hit is None:
            continue
        toward = np.array(hit) - p
        if np.dot(toward, up) * muscle.out > 0:
            gap = max(0, gap - 0.002)  # inside the muscle, or behind a thin sheet of it
        elif gap > 0.0005 and np.dot(toward, normals[i]) < -0.1 * gap:
            gap += 0.004  # the far side of a thin bone
        field[i] = reach - gap

    # Far-off points must not outweigh the near ones when the edge is smoothed
    field = field.clip(-CAP, CAP)
    field[~allowed(points, normals, bone, muscle, only, side)] = -CAP
    free = np.full(len(points), CAP)
    for i in np.flatnonzero(field > -CAP):
        for other in neighbours:
            free[i] = min(free[i], (other.find_nearest(Vector(points[i]), 0.01)[3] or 0.01) - LIFT - GAP)
    whole = outline(points, normals, faces, field, bone.out, lift)
    if not neighbours or whole is None:
        return whole
    beside = outline(points, normals, faces, np.minimum(field, free), bone.out, lift)
    return beside if beside and beside[3] > whole[3] * 0.1 else whole


def outline(points, normals, faces, field, out, lift, smallest=SMALLEST):
    """The part of a surface where `field`, once smoothed, is above zero."""
    edges = np.unique(np.sort(np.vstack([faces[:, [0, 1]], faces[:, [1, 2]], faces[:, [2, 0]]]), axis=1), axis=0)
    count = np.bincount(edges.ravel(), minlength=len(points)).clip(1)
    for _ in range(6):
        total = np.zeros(len(points))
        np.add.at(total, edges[:, 0], field[edges[:, 1]])
        np.add.at(total, edges[:, 1], field[edges[:, 0]])
        field = (field + total / count) / 2

    points, normals, kept, cuts = list(points), list(normals), [], {}

    def cut(i, j):
        key = (min(i, j), max(i, j))
        if key not in cuts:
            t = field[i] / (field[i] - field[j])
            cuts[key] = len(points)
            points.append(points[i] + (points[j] - points[i]) * t)
            normals.append(normals[i] + (normals[j] - normals[i]) * t)
        return cuts[key]

    for face in faces.tolist():
        ring = []
        for i, j in zip(face, face[1:] + face[:1]):
            if field[i] > 0:
                ring.append(i)
            if (field[i] > 0) != (field[j] > 0):
                ring.append(cut(i, j))
        kept += [(ring[0], ring[k], ring[k + 1]) for k in range(1, len(ring) - 1)]
    if not kept:
        return None

    points, normals, kept = np.array(points), np.array(normals), np.array(kept)
    parent = list(range(len(points)))

    def root(i):
        while parent[i] != i:
            parent[i] = parent[parent[i]]
            i = parent[i]
        return i

    for a, b, c in kept.tolist():
        parent[root(a)] = root(b)
        parent[root(b)] = root(c)
    patch = np.array([root(a) for a in kept[:, 0].tolist()])
    size = np.linalg.norm(np.cross(points[kept[:, 1]] - points[kept[:, 0]], points[kept[:, 2]] - points[kept[:, 0]]), axis=1) / 2
    sizes = {p: size[patch == p].sum() for p in np.unique(patch)}
    biggest = max(sizes.values())
    kept = kept[[sizes[p] >= max(smallest, biggest * 0.08) for p in patch]]
    if not len(kept):
        return None
    if out < 0:
        kept = kept[:, ::-1]
    used = np.unique(kept)
    normals = normals[used] / (np.linalg.norm(normals[used], axis=1, keepdims=True) + 1e-12)
    return *simpler(points[used] + normals * lift, np.searchsorted(used, kept)), float(sum(sizes[p] for p in sizes if sizes[p] >= max(smallest, biggest * 0.08)))


def simpler(points, faces):
    """(points, normals, faces) without the corners that a flat stretch does not need."""
    work = bmesh.new()
    corners = [work.verts.new(p) for p in points]
    for face in faces.tolist():
        try:
            work.faces.new([corners[i] for i in face])
        except ValueError:
            pass  # the same three corners twice
    bmesh.ops.remove_doubles(work, verts=work.verts, dist=0.0005)
    bmesh.ops.dissolve_limit(work, angle_limit=0.08, verts=work.verts, edges=work.edges)
    bmesh.ops.triangulate(work, faces=work.faces)
    work.verts.index_update()
    work.normal_update()
    result = (
        np.array([v.co for v in work.verts]),
        np.array([v.normal for v in work.verts]),
        np.array([[v.index for v in f.verts] for f in work.faces]),
    )
    work.free()
    return result


def make(surfaces, neighbours, rows=ROWS):
    """Yields (muscle, kind, bone, area or None) for both sides.

    `surfaces` gives the Surface of a mesh name or None, `neighbours` the trees of the areas already on a bone.
    """
    layers = {}
    for base, parts in rows.items():
        for side in "lr":
            # A few left meshes have no side in their name
            muscle = f"{base}.{side}" if surfaces(f"{base}.{side}") else base if side == "l" else None
            if not muscle or not surfaces(muscle):
                continue
            for kind, bone, reach, only in parts:
                bone = bone if surfaces(bone) else f"{bone}.{side}"
                if not surfaces(bone):
                    yield muscle, kind, bone, None
                    continue
                target = Line(hyoid_horn(surfaces(bone), side)) if only == "horn" else surfaces(muscle)
                # New areas may cross each other, so each lies a little above the last
                layer = layers[bone] = layers.get(bone, -1) + 1
                made = area(surfaces(bone), target, reach, "" if only == "horn" else only, side, neighbours(bone), LIFT + layer % 6 * 0.00012)
                yield muscle, kind, bone, made


def load(folder):
    """(surfaces, neighbours) of the files the site ships, as make() wants them."""
    meshes, areas = {}, {}
    for file in FILES:
        before = set(bpy.data.objects)
        bpy.ops.import_scene.gltf(filepath=os.path.join(ROOT, "public", folder, file))
        for obj in set(bpy.data.objects) - before:
            if obj.type == "MESH" and obj.get("attachmentKind"):
                # One that is made again does not stand in its own way
                if obj["boneParent"].removesuffix(".l").removesuffix(".r") in {row[1] for row in ROWS.get(obj["muscleBase"], [])}:
                    continue
                areas.setdefault(obj["boneParent"], []).append(obj)
            elif obj.type == "MESH" and obj.get("originalName"):
                meshes[obj["originalName"]] = obj
    bpy.context.view_layer.update()
    made, trees = {}, {}

    def surfaces(name):
        if name not in made:
            made[name] = Surface.of(meshes[name]) if name in meshes else None
        return made[name]

    def neighbours(bone):
        if bone not in trees:
            trees[bone] = [Surface.of(obj).tree for obj in areas.get(bone, [])]
        return trees[bone]

    return surfaces, neighbours


def main():
    import export_whole_body as whole_body

    body = sys.argv[-1]
    folder = FOLDERS[body]
    bpy.ops.wm.read_factory_settings(use_empty=True)
    items, exported = [], []
    for muscle, kind, bone, made in make(*load(folder)):
        if not made:
            print("NOTHING", muscle, kind, bone, sep=" | ")
            continue
        points, normals, faces, size = made
        kind = {"O": "origin", "I": "insertion"}[kind]
        base = muscle[:-2] if muscle.endswith((".l", ".r")) else muscle
        name = f"{muscle} {kind} on {bone}"
        while any(i["originalName"] == name for i in items):
            name += " (2)"
        mesh = bpy.data.meshes.new(name)
        mesh.from_pydata([Vector(p) for p in points], [], faces.tolist())
        mesh.validate()
        mesh.polygons.foreach_set("use_smooth", [True] * len(mesh.polygons))
        obj = bpy.data.objects.new(f"made {name}", mesh)
        bpy.context.scene.collection.objects.link(obj)
        item = {"originalName": name, "muscleBase": base, "kind": kind, "boneParent": bone}
        obj["originalName"], obj["muscleBase"], obj["attachmentKind"], obj["boneParent"] = item.values()
        exported.append(obj)
        items.append(item)
        print("AREA", muscle, kind, bone, round(size * 1e6), len(faces), sep=" | ")
    out = os.path.join(ROOT, "public", folder, "body-rest", "attachments.made.glb")
    size = whole_body.export_group_to_glb(exported, out, pos_quant=14)
    with open(os.path.join(ROOT, "src", "data", "generated", f"attachments-made-{body}.json"), "w", encoding="utf-8") as f:
        json.dump({"file": f"/{folder}/body-rest/attachments.made.glb", "bytes": size, "items": items}, f, separators=(",", ":"))
    print(f"MADE {body}: {len(items)} areas, {size / 1024:.0f} KB")


if __name__ == "__main__":
    main()
