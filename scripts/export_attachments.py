"""Writes the muscle attachment areas for everything but the left arm, which export_whole_body.py covers.

For each body: public/<folder>/body-rest/attachments.glb and src/data/generated/attachments-<body>.json.
The source names a few areas for the wrong side or the wrong side's bone, so the side comes from where
an area sits. Every corner is laid on the bone the site ships, which is simpler than the source's; on the
female body it is first carried across with the same fit as the landmarks. The area is then drawn again as
a part of that bone's own surface, which leaves out what spans a gap and gives it a smooth edge.

Usage: blender -b --factory-startup <Startup.blend> --python-exit-code 1 --python scripts/export_attachments.py -- male|female
"""
import json
import os
import sys

import bmesh
import bpy
import numpy as np
from mathutils import Vector

sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import export_landmarks as landmarks
import make_attachments as shapes
import export_whole_body as whole_body

ROOT = landmarks.ROOT
# How far above the bone an area floats, and how far its corners may be from a bone to follow it, in metres
LIFT = 0.0005
REACH = 0.004
# Longer edges are split first, so an area can follow the curves of the bone
LONGEST_EDGE = 0.005


def areas():
    """[(source name, muscle, origin or insertion, bone, corner points, faces)], without the left arm's."""
    with open(whole_body.OUT_MANIFEST, encoding="utf-8") as f:
        done = {item["originalName"] for item in json.load(f)["attachments"]["items"]}
    systems = whole_body.build_collection_map()
    found = []
    for obj in sorted(bpy.data.objects, key=lambda o: o.name):
        if obj.type != "MESH" or obj.name in done:
            continue
        if not whole_body.get_system_collection(systems.get(obj.name, [])).startswith("2: Muscular insertions"):
            continue
        parsed = whole_body.parse_attachment_suffix(obj.name)
        if not parsed or not obj.parent:
            continue
        points = [obj.matrix_world @ v.co for v in obj.data.vertices]
        if not points or not obj.data.polygons:
            continue
        middle = sum(p.x for p in points) / len(points)
        bone = obj.parent.name
        if bone.endswith((".l", ".r")):
            bone = bone[:-2] + (".l" if middle > 0 else ".r")
        found.append((obj.name, parsed[0], parsed[1], bone, points, [list(p.vertices) for p in obj.data.polygons]))
    return found


def finer(points, faces):
    mesh = bpy.data.meshes.new("area")
    mesh.from_pydata(points, [], faces)
    work = bmesh.new()
    work.from_mesh(mesh)
    bmesh.ops.triangulate(work, faces=work.faces)
    for _ in range(4):
        long = [e for e in work.edges if e.calc_length() > LONGEST_EDGE]
        if not long:
            break
        bmesh.ops.subdivide_edges(work, edges=long, cuts=1)
        bmesh.ops.triangulate(work, faces=work.faces)
    work.verts.index_update()
    result = [v.co.copy() for v in work.verts], [[v.index for v in f.verts] for f in work.faces]
    work.free()
    bpy.data.meshes.remove(mesh)
    return result


def facing(points, normals, faces):
    """The faces, each turned to face the same way as the bone under it."""
    turned = []
    for a, b, c in faces:
        up = (points[b] - points[a]).cross(points[c] - points[a])
        turned.append((a, b, c) if up.dot(normals[a] + normals[b] + normals[c]) >= 0 else (a, c, b))
    return turned


def main():
    body = sys.argv[-1]
    folder = landmarks.BODIES[body]
    male = landmarks.shipped_bones(landmarks.BODIES["male"])
    ship = male if body == "male" else landmarks.shipped_bones(folder)
    boxes = {n: (b.points.min(0) - REACH, b.points.max(0) + REACH) for n, b in male.items()}
    carries = {}

    def lay(point, bone):
        """Where a corner goes on this body's bones, which way is out there, and the bone it found, if any."""
        gap, name = min(
            (male[n].tree.find_nearest(point)[3] - (0.0005 if n == bone else 0), n)
            for n, (low, high) in boxes.items()
            if n == bone or all(low[i] <= point[i] <= high[i] for i in range(3))
        )
        if gap > REACH and name != bone:
            name = bone
        spot = point
        if body == "female":
            if name not in ship:
                return point, Vector(), None
            if name not in carries:
                a, b = male[name].points, ship[name].points
                same = a.shape == b.shape and np.abs(a - b).max() < 1e-4
                carries[name] = (lambda p: p) if same else landmarks.fit(male[name], ship[name])[0]
            spot = carries[name](point)
        hit, normal, _, away = ship[name].tree.find_nearest(spot)
        out = normal * ship[name].outwards
        if gap > REACH or away > 2 * REACH:
            return spot, out, None
        return hit + out * LIFT, out, name

    surfaces = {}

    def surface(name):
        if name not in surfaces:
            surfaces[name] = shapes.Surface(ship[name].points, ship[name].faces)
        return surfaces[name]

    exported, items, loose = [], [], []
    for source, muscle, kind, bone, points, faces in areas():
        if bone not in male:
            loose.append((source, bone, "no such bone"))
            continue
        points, faces = finer(points, faces)
        points, normals, held = zip(*(lay(p, bone) for p in points))
        off = held.count(None) / len(held)
        if off > 0.2:
            loose.append((source, bone, f"{off:.0%} of it is off the bone"))
        drawn = shapes.Surface(points, facing(points, normals, faces))
        # A few areas reach over onto the next bone
        parts = [
            shapes.redraw(surface(name), drawn)
            for name in sorted(set(held) - {None})
            if name == bone or held.count(name) > 0.1 * len(held)
        ]
        parts = [p for p in parts if p]
        if not parts:
            loose.append((source, bone, "nothing left of it"))
            continue
        corners, triangles = [], []
        for p in parts:
            triangles += (p[2] + len(corners)).tolist()
            corners += [Vector(c) for c in p[0]]
        mesh = bpy.data.meshes.new(source)
        mesh.from_pydata(corners, [], triangles)
        mesh.validate()
        mesh.polygons.foreach_set("use_smooth", [True] * len(mesh.polygons))
        obj = bpy.data.objects.new(f"area {source}", mesh)
        bpy.context.scene.collection.objects.link(obj)
        item = {"originalName": source, "muscleBase": muscle, "kind": kind, "boneParent": bone}
        obj["originalName"], obj["muscleBase"], obj["attachmentKind"], obj["boneParent"] = item.values()
        exported.append(obj)
        items.append(item)

    out = os.path.join(ROOT, "public", folder, "body-rest", "attachments.glb")
    size = whole_body.export_group_to_glb(exported, out, pos_quant=14)
    with open(os.path.join(ROOT, "src", "data", "generated", f"attachments-{body}.json"), "w", encoding="utf-8") as f:
        json.dump({"file": f"/{folder}/body-rest/attachments.glb", "bytes": size, "items": items}, f, separators=(",", ":"))
    print(f"ATTACHMENTS {body}: {len(items)} areas, {size / 1024:.0f} KB")
    for row in loose:
        print("LOOSE", *row, sep=" | ")


if __name__ == "__main__":
    main()
