"""Draws the sheets an anatomist ticks or corrects: every bone with its numbered landmarks, for one body.

Usage: blender -b --factory-startup --python-exit-code 1 --python scripts/check_sheets.py -- male|female <folder>
Writes <folder>/bones-<body>.html and its pictures; print that page to PDF from a browser.
"""
import html
import json
import os
import re
import sys

import bpy
import numpy as np
from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import export_landmarks as landmarks

ROOT = landmarks.ROOT
# Where the camera stands, in Blender's coordinates, and which way is up in the picture
VIEWS = {
    "front": ((0, -1, 0), (0, 0, 1)),
    "back": ((0, 1, 0), (0, 0, 1)),
    "left": ((1, 0, 0), (0, 0, 1)),
    "right": ((-1, 0, 0), (0, 0, 1)),
    "above": ((0, 0, 1), (0, -1, 0)),
    "below": ((0, 0, -1), (0, -1, 0)),
}
MOST_VIEWS = 4
MOST_ROWS = 24
STYLE = """
@page { size: A4 landscape; margin: 9mm }
body { margin: 0; font: 11px/1.35 Helvetica, Arial, sans-serif; color: #111 }
section { break-after: page; display: grid; grid-template-columns: 690px 1fr; grid-template-rows: auto 1fr; gap: 14px; height: 710px; overflow: hidden }
h2 { font-size: 17px; margin: 0 0 4px; grid-column: 1 / 3 }
.views { display: flex; flex-wrap: wrap; gap: 4px; align-content: flex-start }
figure { margin: 0; position: relative } figcaption { text-align: center; color: #555 }
svg { display: block } svg text { font: bold 11px Helvetica, Arial; text-anchor: middle; dominant-baseline: central }
table { border-collapse: collapse; width: 100% } td, th { border-bottom: 1px solid #ccc; padding: 2px 3px; text-align: left; vertical-align: top }
.box { width: 11px; height: 11px; border: 1px solid #111; display: inline-block } .note { width: 105px }
"""


def key_names():
    """The names shown at first and asked in the quiz, by bone, as src/data/landmarks.ts lists them."""
    with open(os.path.join(ROOT, "src", "data", "landmarks.ts"), encoding="utf-8") as f:
        text = f.read()
    quoted = lambda s: re.findall(r"'([^']+)'", s)
    quiz, first = {}, {}
    for bone, names in re.findall(r"\{ bone: '([^']+)',[^\n]*names: \[([^\]]*)\]", text):
        quiz.setdefault(bone, set()).update(quoted(names))
    also = text[text.index("const ALSO_KEY") :]
    for bone, names in re.findall(r"^  '?([^':\n]+)'?: \[([^\]]*)\],$", also[: also.index("\n};")], re.M):
        first[bone] = set(quoted(names))
    hidden = set(quoted("\n".join(re.sub(r"//.*", "", x) for x in text[text.index("MISPLACED = ") :].split("]);")[0].split("\n"))))
    return quiz, first, hidden


def sees(bone, point, way):
    """How squarely a point is seen from a side, or 0 when the bone is in front of it."""
    start = point + way * 0.0015
    if bone.tree.ray_cast(start, way)[0] is not None:
        return 0
    return 0.2 + max(0, (bone.tree.find_nearest(point)[1] * bone.outwards).dot(way))


def label_spots(dots, wide, high):
    """Places for the numbers: beside their dots, clear of each other and of the other dots."""
    dots = np.array(dots, float)
    middle = dots.mean(0) + [0.01, 0.013]
    away = dots - middle
    spots = dots + away / (np.linalg.norm(away, axis=1, keepdims=True) + 1e-6) * 17
    for _ in range(300):
        for group, gap in ((spots, 18), (dots, 13)):
            apart = spots[:, None] - group[None]
            far = np.linalg.norm(apart, axis=2)
            if group is spots:
                np.fill_diagonal(far, 1e9)
            push = np.clip(gap - far, 0, None)[..., None] * apart / (far[..., None] + 1e-6)
            spots = spots + push.sum(1) * 0.3
        spots = np.clip(spots, 9, [wide - 9, high - 9])
    return spots


def main():
    body, out = sys.argv[-2:]
    os.makedirs(out, exist_ok=True)
    quiz, first, hidden = key_names()
    with open(landmarks.OUT, encoding="utf-8") as f:
        rows = [r for r in json.load(f)["items"] if body in r and not r["bone"].endswith(".r")]
    rows = [r for r in rows if f"{landmarks.bare(r['bone'])}|{r['name']}" not in hidden]
    by_bone = {}
    for r in rows:
        by_bone.setdefault(r["bone"], []).append(r)

    bpy.ops.wm.read_factory_settings(use_empty=True)
    bones = landmarks.shipped_bones(landmarks.BODIES[body])
    objects = {o["originalName"]: o for o in bpy.data.objects if o.type == "MESH" and o.get("originalName")}
    for o in bpy.data.objects:
        o.hide_render = True
    scene = bpy.context.scene
    scene.render.engine = "BLENDER_WORKBENCH"
    scene.view_settings.view_transform = "Standard"
    scene.render.image_settings.file_format, scene.render.image_settings.quality = "JPEG", 88
    shading = scene.display.shading
    shading.color_type, shading.single_color = "SINGLE", (0.86, 0.82, 0.73)
    shading.background_type, shading.background_color = "VIEWPORT", (1, 1, 1)
    shading.show_cavity, shading.cavity_type = True, "BOTH"
    camera = bpy.data.objects.new("camera", bpy.data.cameras.new("camera"))
    camera.data.type, camera.data.clip_end = "ORTHO", 10
    scene.collection.objects.link(camera)
    scene.camera = camera

    order = lambda b: (landmarks.bare(b) not in quiz, landmarks.bare(b) not in first, landmarks.bare(b))
    pages, picture, sheets = [], 0, []
    for bone_name in sorted(by_bone, key=order):
        plain = landmarks.bare(bone_name)
        asked, shown = quiz.get(plain, set()), first.get(plain, set())
        rank = lambda r: (r["name"] not in asked, r["name"] not in shown, r["name"])
        ranked = sorted(by_bone[bone_name], key=rank)
        parts = -(-len(ranked) // MOST_ROWS)
        size = -(-len(ranked) // parts)
        sheets += [(bone_name, plain, asked, ranked[i * size : (i + 1) * size], i * size, f", part {i + 1} of {parts}" if parts > 1 else "") for i in range(parts)]
    for bone_name, plain, asked, items, before, part in sheets:
        bone = bones[bone_name]
        points = [Vector((x, -z, y)) for x, y, z in (r[body] for r in items)]
        seen = {v: [sees(bone, p, Vector(way)) for p in points] for v, (way, _) in VIEWS.items()}
        views = []
        while len(views) < MOST_VIEWS:
            best = lambda i: max([seen[v][i] for v in views], default=0)
            gain = {v: sum(max(0, s[i] - best(i)) for i in range(len(items))) for v, s in seen.items() if v not in views}
            top = max(gain, key=gain.get)
            if views and gain[top] < 0.3:
                break
            views.append(top)
        views.sort(key=list(VIEWS).index)
        home = [max(views, key=lambda v: seen[v][i]) for i in range(len(items))]

        objects[bone_name].hide_render = False
        low, high = bone.points.min(0), bone.points.max(0)
        tall = (high - low)[2] > 2 * max((high - low)[:2])
        wide_px, high_px = (168, 640) if tall else (340, 316)
        scene.render.resolution_x, scene.render.resolution_y = wide_px * 2, high_px * 2
        figures = []
        spread = lambda axis: float(np.ptp(bone.points @ np.array(axis)))
        flat_axes = [(Vector(VIEWS[v][1]).cross(Vector(VIEWS[v][0])), Vector(VIEWS[v][1])) for v in views]
        metre = min(min((wide_px - 40) / spread(r), (high_px - 40) / spread(u)) for r, u in flat_axes)
        for view in views:
            way, up = (Vector(v) for v in VIEWS[view])
            right = up.cross(way)
            middle = Vector((low + high) / 2)
            camera.data.ortho_scale = max(wide_px, high_px) / metre
            camera.matrix_world = landmarks_matrix(right, up, way, middle + way * 3)
            file = f"{body}-{picture}.jpg"
            picture += 1
            scene.render.filepath = os.path.join(out, file)
            bpy.ops.render.render(write_still=True)
            mine = [i for i in range(len(items)) if home[i] == view]
            marks = ""
            if mine:
                flat = lambda p: (wide_px / 2 + (p - middle).dot(right) * metre, high_px / 2 - (p - middle).dot(up) * metre)
                dots = [flat(points[i]) for i in mine]
                spots = label_spots(dots, wide_px, high_px)
                for i, (x, y), (u, v) in zip(mine, dots, spots):
                    fill = "#c8102e" if seen[view][i] else "#fff"
                    marks += f'<line x1="{x:.1f}" y1="{y:.1f}" x2="{u:.1f}" y2="{v:.1f}" stroke="#111"/>'
                    marks += f'<circle cx="{x:.1f}" cy="{y:.1f}" r="3.2" fill="{fill}" stroke="#c8102e"/>'
                for i, (u, v) in zip(mine, spots):
                    marks += f'<circle cx="{u:.1f}" cy="{v:.1f}" r="8.5" fill="#fff" stroke="#111"/><text x="{u:.1f}" y="{v:.1f}">{before + i + 1}</text>'
            caption = {"above": "from above", "below": "from below"}.get(view, f"{view}" if view in ("front", "back") else f"from the body's {view}")
            figures.append(
                f'<figure><svg width="{wide_px}" height="{high_px}"><image href="{file}" width="{wide_px}" height="{high_px}"/>{marks}</svg>'
                f"<figcaption>{caption}</figcaption></figure>"
            )
        objects[bone_name].hide_render = True

        lines = "".join(
            f"<tr><td>{before + i + 1}</td><td>{html.escape(r['name'])}{' <b>Q</b>' if r['name'] in asked else ''}</td>"
            '<td><span class="box"></span></td><td><span class="box"></span></td><td class="note"></td></tr>'
            for i, r in enumerate(items)
        )
        side = " (left)" if bone_name.endswith(".l") else ""
        pages.append(
            f'<section><h2>{html.escape(plain)}{side}, {body} body{part}</h2><div class="views">{"".join(figures)}</div>'
            f"<div><table><tr><th></th><th>Name</th><th>Right</th><th>Wrong</th><th>Where it should be</th></tr>{lines}</table></div></section>"
        )
    with open(os.path.join(out, f"bones-{body}.html"), "w", encoding="utf-8") as f:
        f.write(f'<!doctype html><meta charset="utf-8"><title>Bones to check, {body} body</title><style>{STYLE}</style>{"".join(pages)}')
    print(f"SHEETS {body}: {len(by_bone)} bones, {len(rows)} landmarks, {len(pages)} pages")


def landmarks_matrix(right, up, way, place):
    """Where the camera is and how it is turned."""
    from mathutils import Matrix

    turn = Matrix((right, up, way)).transposed().to_4x4()
    return Matrix.Translation(place) @ turn


if __name__ == "__main__":
    main()
