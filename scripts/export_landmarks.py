"""Writes src/data/generated/landmarks.json: named points on the bones, for both bodies.

Z-Anatomy labels the right-hand bones and the midline ones. Each label (`.t`) has a pointer line (`.j`)
whose end touches the place it names. That end becomes the landmark, then:
  - it is checked against, and moved onto, the bone the site ships (simplified, and sometimes corrected);
  - left-hand bones get the mirror image, moved onto the shipped left bone;
  - the female body has different bones, so each male bone is fitted to hers and carries its points along.
Points that end up too far from a bone are left out and listed, not shown in the wrong place.

Usage: blender -b --factory-startup <Startup.blend> --python-exit-code 1 --python scripts/export_landmarks.py
"""
import json
import os
import re

import bpy
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from mathutils.kdtree import KDTree

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "src", "data", "generated", "landmarks.json")
BODIES = {"male": "models", "female": "models-female"}
BONE_FILES = ["upper-limb-left/bones.glb", "body-rest/bones.outer.glb", "body-rest/bones.deep.glb"]
# How far a point may sit from the shipped bone before it is left out, in metres
MAX_GAP = 0.004
# Openings and hollows are named at their middle, away from any surface
OPENING = re.compile(r"foram(en|ina)|canal|hiatus|notch|opening", re.I)
# Teeth are not taught as bony landmarks, and the ossicles we ship come from another source
SKIPPED_BONES = re.compile(r"tooth|^(Malleus|Incus|Stapes)|^Sinus of ")


def bare(name):
    return re.sub(r"\.(l|r)$", "", name)


def line_end(label, bone_tree, depsgraph):
    """The end of a label's pointer line that marks the place, or None."""
    line = bpy.data.objects.get(label.name[:-2] + ".j")
    if not line:
        return None
    # Some lines only reach their place once their modifiers are applied
    ends = [line.matrix_world @ v.co for v in line.evaluated_get(depsgraph).to_mesh().vertices]
    if not ends:
        return None
    if OPENING.search(label.name):
        text = label.matrix_world.translation
        return max(ends, key=lambda v: (v - text).length)
    return min(ends, key=lambda v: bone_tree.find_nearest(v)[3])


# Labels the source puts in the wrong place: (bone, name) -> where it goes on the male body, in the page's
# coordinates (x to the body's left, y up, z to the front), left side for paired bones. The line says how it was found.
PLACED = {
    # The two were swapped
    ("Femur", "Medial supracondylar line"): (0.05588, 0.493, -0.02686),
    ("Femur", "Lateral supracondylar line"): (0.10249, 0.49147, -0.02889),
    # Between the upper and lower mental spines
    ("Mandible", "Genion"): (0.0, 1.506, 0.0702),
    # On the midline, at the height the source has it
    ("Mandible", "Mental protuberance"): (0.0, 1.49976, 0.0815),
    # Where the source has the protuberance, to the side of the midline
    ("Mandible", "Mental tubercle"): (-0.00871, 1.49976, 0.07752),
    # Between the tuberosity and the lateral condyle, where the tract ends
    ("Tibia", "Tubercle of iliotibial tract"): (0.103, 0.412, -0.009),
    # Between the two sacral horns
    ("Sacrum", "Sacral hiatus"): (0.0, 0.8765, -0.0905),
    # On the back of the lateral malleolus
    ("Fibula", "Malleolar groove of fibula"): (0.1035, 0.076, -0.062),
    # The same opening on the other side, so that it stands apart from the foramen ovale
    ("Sphenoid bone", "Foramen spinosum"): (-0.0292, 1.57789, 0.00824),
}


def placed(name, bone, point):
    spot = PLACED.get((bare(bone), name))
    if not spot:
        return point
    x, y, z = spot
    return Vector((-x if bone.endswith(".r") else x, -z, y))


def source_landmarks():
    """[(name, bone object name, point)] from the source file."""
    depsgraph = bpy.context.evaluated_depsgraph_get()
    skeletal = {o.name for c in bpy.data.collections if c.name.startswith("1: Skeletal") for o in c.all_objects}
    trees, found, without_line = {}, [], []
    for label in bpy.data.objects:
        if not label.name.endswith(".t"):
            continue
        bone = label.parent
        while bone and bone.type != "MESH":
            bone = bone.parent
        if not bone or bone.name not in skeletal or SKIPPED_BONES.search(bone.name):
            continue
        name = label.name[:-2]
        if name.strip("()") == bare(bone.name) or name in WHOLE_BONES:
            continue
        if bone.name not in trees:
            mesh = bone.evaluated_get(depsgraph).to_mesh()
            points = [bone.matrix_world @ v.co for v in mesh.vertices]
            trees[bone.name] = BVHTree.FromPolygons(points, [list(p.vertices) for p in mesh.polygons])
        point = line_end(label, trees[bone.name], depsgraph)
        if point is None:
            without_line.append(name)
            continue
        found.append((name, bone.name, placed(name, bone.name, point.copy())))
    return found, without_line


# Labels that only repeat what the bone is
WHOLE_BONES = {"Rib", "Vertebra", "Cervical vertebra", "Thoracic vertebra", "Sternum"}


class Bone:
    def __init__(self, obj):
        mesh = obj.data
        mesh.calc_loop_triangles()
        self.points = np.array([obj.matrix_world @ v.co for v in mesh.vertices])
        self.faces = np.array([t.vertices[:] for t in mesh.loop_triangles])
        self.tree = BVHTree.FromPolygons([Vector(p) for p in self.points], [list(p.vertices) for p in mesh.polygons])
        # Mirrored bones have their faces wound the other way, so their normals point inwards
        corners = self.points[[t.vertices[:] for t in mesh.loop_triangles]] - self.points.mean(0)
        volume = np.einsum("ij,ij->i", corners[:, 0], np.cross(corners[:, 1], corners[:, 2])).sum()
        self.outwards = 1 if volume >= 0 else -1

    def snap(self, point):
        hit, _, _, gap = self.tree.find_nearest(Vector(point))
        return hit, gap


def shipped_bones(folder):
    bones = {}
    for file in BONE_FILES:
        before = set(bpy.data.objects)
        bpy.ops.import_scene.gltf(filepath=os.path.join(ROOT, "public", folder, file))
        bpy.context.view_layer.update()
        new = [o for o in bpy.data.objects if o not in before]
        for obj in new:
            if obj.type == "MESH" and obj.get("originalName"):
                bones[obj["originalName"]] = Bone(obj)
    return bones


def thin(points, most):
    return points[:: max(1, len(points) // most)]


def pairs(moved, target, sample):
    """Closest points both ways: [indices of `moved`], [where each should go]."""
    there = np.array([target.tree.find_nearest(Vector(p))[0] for p in moved])
    tree = KDTree(len(moved))
    for i, p in enumerate(moved):
        tree.insert(p, i)
    tree.balance()
    back = np.array([tree.find(p)[1] for p in sample])
    return np.concatenate([np.arange(len(moved)), back]), np.vstack([there, sample])


def bend(points, at, shift, width):
    """Moves `points` by the average of the shifts around them, nearer ones counting more."""
    near = np.exp(-((points[:, None, :] - at[None, :, :]) ** 2).sum(2) / (2 * width * width)) + 1e-12
    return points + (near @ shift) / near.sum(1, keepdims=True)


def fit(source, target):
    """A function laying points of bone `source` on bone `target`, and the median gap it leaves.

    First a stretch of the whole bone, then gentler and gentler bends, so a point keeps its
    place among its neighbours instead of jumping to whatever surface is closest.
    """
    a, sample = thin(source.points, 1500), thin(target.points, 1500)
    m = np.diag(np.ptp(target.points, axis=0) / np.maximum(np.ptp(a, axis=0), 1e-6))
    t = (target.points.max(0) + target.points.min(0)) / 2 - m @ ((a.max(0) + a.min(0)) / 2)
    for _ in range(60):
        index, goal = pairs(a @ m.T + t, target, sample)
        solved, *_ = np.linalg.lstsq(np.hstack([a[index], np.ones((len(index), 1))]), goal, rcond=None)
        m, t = solved[:3].T, solved[3]
    size = float(np.linalg.norm(np.ptp(target.points, axis=0)))
    moved, steps = a @ m.T + t, []
    for share in np.geomspace(0.15, 0.025, 25):
        index, goal = pairs(moved, target, sample)
        steps.append((moved[index], goal - moved[index], share * size))
        moved = bend(moved, *steps[-1])

    def carry(point):
        p = (m @ np.array(point) + t)[None, :]
        for step in steps:
            p = bend(p, *step)
        return Vector(p[0])

    return carry, float(np.median([target.tree.find_nearest(Vector(p))[3] for p in moved]))


def to_gltf(p):
    return [round(float(p[0]), 5), round(float(p[2]), 5), round(float(-p[1]), 5)]


def main():
    source, without_line = source_landmarks()
    male, female = (shipped_bones(folder) for folder in BODIES.values())
    items, left_out, fits = [], [], {}

    def place(body, bones, name, bone_name, point):
        bone = bones.get(bone_name)
        if not bone:
            left_out.append([body, name, bone_name, "no such bone"])
            return None
        spot, gap = bone.snap(point)
        opening = bool(OPENING.search(name))
        if gap > MAX_GAP and not opening:
            left_out.append([body, name, bone_name, f"{gap * 1000:.1f} mm away"])
            return None
        return point if opening else spot

    for name, bone_name, point in sorted(source, key=lambda s: (s[1], s[0])):
        sides = [(bone_name, point)]
        if bone_name.endswith(".r"):
            sides.append((bone_name[:-2] + ".l", Vector((-point.x, point.y, point.z))))
        for target_name, spot in sides:
            on_male = place("male", male, name, target_name, spot)
            if on_male is None:
                continue
            item = {"name": name.strip("()"), "bone": target_name, "male": to_gltf(on_male)}
            if name.startswith("("):
                item["variable"] = True
            if target_name in female:
                if target_name not in fits:
                    fits[target_name] = fit(male[target_name], female[target_name])
                on_female = place("female", female, name, target_name, fits[target_name][0](on_male))
                if on_female is not None:
                    item["female"] = to_gltf(on_female)
            else:
                left_out.append(["female", name, target_name, "no such bone"])
            items.append(item)

    with open(OUT, "w", encoding="utf-8") as f:
        json.dump({"items": items}, f, separators=(",", ":"), ensure_ascii=False)
    print(f"LANDMARKS {len(items)} on {len({i['bone'] for i in items})} bones, {sum('female' in i for i in items)} also on the female body")
    print("NO LINE", without_line)
    for row in left_out:
        print("LEFT OUT", *row, sep=" | ")
    for bone, (_, gap) in sorted(fits.items(), key=lambda f: -f[1][1]):
        print(f"FIT {gap * 1000:.2f} mm {bone}")


if __name__ == "__main__":
    main()
