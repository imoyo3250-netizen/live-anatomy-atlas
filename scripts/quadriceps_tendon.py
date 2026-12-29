"""
Separates the quadriceps tendon from the four quadriceps muscles. Used by export_whole_body.py, after
patellar_ligament.trim_quadriceps().

In Z-Anatomy the tendon is the lower end of each muscle mesh, so it disappears with the muscles. This cuts
those ends off and joins them into one tendon per knee. The shape is Z-Anatomy's own. The height and slant
of the cuts are ours: see MODEL_CHANGES.md. Heights are in centimetres; the model itself is in metres.

The two vastus cuts at the sides are level. Rectus femoris and vastus intermedius are cut on a slant, so the
tendon thins out upwards between them: up the back of rectus femoris and up the front of vastus intermedius.
"""

import bmesh
import bpy
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree

NAME = "Quadriceps tendon"
CENTRE = 9.35  # distance of the rectus femoris tendon from the midline
# Muscle -> height of the cut. The patella ends at 46.5.
LEVEL_CUTS = {"Vastus lateralis muscle": 46.4, "Vastus medialis muscle": 45.6}
# Muscle -> (lowest height, rise from the muscle side to the tendon side, drop towards the sides per cm squared,
# whether the tendon runs up the back)
SLANTED_CUTS = {
    "Rectus femoris muscle": (50.77, 4.5, 0.08, True),
    "Vastus intermedius muscle": (48.5, 3.0, 0, False),
}
BLUNT = 0.2  # the first part of the slant is level, so the muscle ends in a clean edge and not a ragged one
CURVE = 1.3  # above 1, the tendon narrows quickly and then runs up as a thin sheet
FLOOR = 40  # below the lowest part of the tendon
THINNEST = 0.3  # muscle edges thinner than this are left out when the slant is fitted, in cm


def _powers(x, z):
    return np.stack([np.ones_like(x), x, x * x, z, x * z, x * x * z, z * z], axis=-1)


def _front_and_back(tree, low, high, x_range):
    """Smooth surfaces through the front and back of the muscle: each gives y from x and z, in cm."""
    points = []
    for x in np.linspace(*x_range, 40):
        for z in np.linspace(low - 1, high + 1, 24):
            front = tree.ray_cast(Vector((x / 100, -1, z / 100)), Vector((0, 1, 0)))[0]
            back = tree.ray_cast(Vector((x / 100, 1, z / 100)), Vector((0, -1, 0)))[0]
            if front and back and (back.y - front.y) * 100 > THINNEST:
                points.append((x, z, front.y * 100, back.y * 100))
    x, z, front, back = np.array(points).T
    middle = x.mean(), z.mean()
    basis = _powers(x - middle[0], z - middle[1])
    fits = [np.linalg.lstsq(basis, y, rcond=None)[0] for y in (front, back)]
    return lambda px, pz: [_powers(px - middle[0], pz - middle[1]) @ fit for fit in fits]


def _block(rows):
    """A closed block from outlines of equal length, one after another along x."""
    bm = bmesh.new()
    rings = [[bm.verts.new(Vector(p) / 100) for p in row] for row in rows]
    for one, two in zip(rings, rings[1:]):
        for i in range(len(one)):
            j = (i + 1) % len(one)
            bm.faces.new((one[i], two[i], two[j]))
            bm.faces.new((one[i], two[j], one[j]))
    bm.faces.new(rings[0])
    bm.faces.new(rings[-1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new("cut")
    bm.to_mesh(mesh)
    bm.free()
    return mesh


def _slanted_block(tree, cut, x_range):
    """A closed block around everything below the slanted cut."""
    low, rise, drop, up_the_back = cut
    front_and_back = _front_and_back(tree, low, low + rise, x_range)
    across = np.linspace(0, 1, 16)  # muscle side to tendon side
    far = 20 if up_the_back else -20
    rows = []
    for x in np.linspace(x_range[0] - 0.5, x_range[1] + 0.5, 25):
        climb = np.maximum(across - BLUNT, 0) / (1 - BLUNT)
        height = low + rise * climb**CURVE - drop * (abs(x) - CENTRE) ** 2
        front, back = front_and_back(np.full_like(height, x), height)
        depth = np.maximum(back - front, THINNEST)
        y = front + depth * (across if up_the_back else 1 - across)
        outline = [(-far, height[0] - 0.1), *zip(y, height), (far, height[-1] + 0.1), (far, FLOOR), (-far, FLOOR)]
        rows.append([(x, b, c) for b, c in outline])
    return _block(rows)


def _combine(mesh, block, operation):
    """The part of a mesh inside (INTERSECT) or outside (DIFFERENCE) the block."""
    a, b = bpy.data.objects.new("part", mesh), bpy.data.objects.new("block", block)
    for obj in (a, b):
        bpy.context.scene.collection.objects.link(obj)
    modifier = a.modifiers.new("cut", "BOOLEAN")
    modifier.object, modifier.operation, modifier.solver = b, operation, "EXACT"
    bpy.context.view_layer.update()
    graph = bpy.context.evaluated_depsgraph_get()
    result = bpy.data.meshes.new_from_object(a.evaluated_get(graph), depsgraph=graph)
    for obj in (a, b):
        bpy.data.objects.remove(obj)
    for slot in reversed(range(len(result.materials))):
        if result.materials[slot] is None:  # the block has no material, so the cut faces take the muscle's
            for face in result.polygons:
                if face.material_index == slot:
                    face.material_index = 0
            result.materials.pop(index=slot)
    return result


def _world_mesh(obj):
    """A closed copy of the muscle in world space, with its faces pointing outwards."""
    mesh = obj.data.copy()
    bm = bmesh.new()
    bm.from_mesh(mesh)
    bmesh.ops.remove_doubles(bm, verts=bm.verts[:], dist=1e-7)
    bmesh.ops.holes_fill(bm, edges=[e for e in bm.edges if e.is_boundary], sides=0)
    bm.to_mesh(mesh)
    bm.free()
    mesh.transform(obj.matrix_world)
    if obj.matrix_world.determinant() < 0:
        mesh.flip_normals()
    return mesh


def _put_back(obj, mesh):
    if obj.matrix_world.determinant() < 0:
        mesh.flip_normals()
    mesh.transform(obj.matrix_world.inverted())
    obj.data = mesh


def _check(mesh):
    bm = bmesh.new()
    bm.from_mesh(mesh)
    is_open = not bm.faces or any(e.is_boundary for e in bm.edges)
    bm.free()
    if is_open:
        raise RuntimeError("Cutting the quadriceps tendon left an open or empty mesh")


def _level_part(obj, height, upper):
    """The part of the muscle above or below a level cut, in world space, closed again."""
    bm = bmesh.new()
    bm.from_mesh(obj.data)
    bm.transform(obj.matrix_world)
    bmesh.ops.bisect_plane(
        bm,
        geom=bm.verts[:] + bm.edges[:] + bm.faces[:],
        plane_co=(0, 0, height / 100),
        plane_no=(0, 0, 1),
        clear_inner=upper,
        clear_outer=not upper,
    )
    bmesh.ops.holes_fill(bm, edges=[e for e in bm.edges if e.is_boundary], sides=0)
    if upper:
        bm.transform(obj.matrix_world.inverted())
    else:
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = obj.data.copy()
    bm.to_mesh(mesh)
    bm.free()
    _check(mesh)
    return mesh


def _cut_level(obj, height):
    """Shorten the muscle and return the piece cut off, in world space."""
    piece, obj.data = _level_part(obj, height, False), _level_part(obj, height, True)
    return piece


def _cut_slanted(obj, cut):
    """Shorten the muscle and return the piece cut off, in world space."""
    whole = _world_mesh(obj)
    tree = BVHTree.FromPolygons([v.co for v in whole.vertices], [p.vertices for p in whole.polygons])
    xs = [v.co.x * 100 for v in whole.vertices if v.co.z * 100 < cut[0] + cut[1] + 1]
    block = _slanted_block(tree, cut, (min(xs), max(xs)))
    muscle, piece = (_combine(whole, block, how) for how in ("DIFFERENCE", "INTERSECT"))
    for mesh in (muscle, piece):
        _check(mesh)
    _put_back(obj, muscle)
    return piece


def separate_tendons():
    """Shorten the muscles and return the left and right tendon objects, linked to the scene."""
    result = []
    for side in (".l", ".r"):
        tendon = bmesh.new()
        for base, cut in SLANTED_CUTS.items():
            tendon.from_mesh(_cut_slanted(bpy.data.objects[base + side], cut))
        for base, height in LEVEL_CUTS.items():
            tendon.from_mesh(_cut_level(bpy.data.objects[base + side], height))
        for face in tendon.faces:
            face.smooth = True
            face.material_index = 0
        mesh = bpy.data.meshes.new(NAME + side)
        tendon.to_mesh(mesh)
        tendon.free()
        obj = bpy.data.objects.new(NAME + side, mesh)
        bpy.context.scene.collection.objects.link(obj)
        result.append(obj)
    return result
