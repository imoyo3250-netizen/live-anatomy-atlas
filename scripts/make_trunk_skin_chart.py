"""Draws the head, neck and trunk skin chart (front, back and saddle) and writes src/data/generated/trunk-skin.json.

Our own drawing, made from written descriptions and landmarks (see src/data/trunkSkin.ts for the
sources). No published picture is traced. Run: uv run --with shapely python scripts/make_trunk_skin_chart.py
"""
import json
from pathlib import Path

from shapely.affinity import scale
from shapely.geometry import Point, box
from shapely.ops import unary_union

from skin_shapes import P, assign, curve, path

MID = 108
ALL = box(-50, -50, 400, 700)


def soft(shape):
    return shape.buffer(3).buffer(-6).buffer(3)


def body(crotch):
    """One half, mirrored for the other."""
    side = curve([(108, 14), (132, 22), (141, 48), (137, 78), (128, 100), (127, 124), (142, 138), (176, 148), (194, 168),
                  (197, 200), (180, 214), (172, 236), (168, 290), (164, 325), (172, 362), (183, 400), (184, 440), (180, 480)])
    half = P((MID, 14), *side, (112, 480), (109, crotch), (MID, crotch))
    ears = [Point(74, 64).buffer(6), Point(142, 64).buffer(6)]
    return soft(unary_union([soft(half.union(scale(half, -1, 1, origin=(MID, 0)))), *ears]))


def across(y, d):
    """A border across the trunk, d lower at the midline than at the sides (higher if negative)."""
    return curve([(0, y - d), (60, y - d * .55), (MID, y), (156, y - d * .55), (216, y - d)])


def band(y0, y1, d0, d1):
    return P(*across(y0, d0), *reversed(across(y1, d1)))


THORACIC = [f'T{i}' for i in range(2, 13)]
OUTER_SHOULDER = unary_union([
    P((0, 150), *curve([(44, 150), (50, 180), (42, 230)]), (0, 230)),
    P((216, 150), *curve([(172, 150), (166, 180), (174, 230)]), (216, 230))])

F = [172 + 20 * i for i in range(12)]  # puts T4 on the nipples, T6 on the xiphoid and T10 on the umbilicus
FRONT = [
    ('face', P(*curve([(82, 0), (76, 60), (84, 84), (108, 100), (132, 84), (140, 60), (134, 0)]))),
    ('C2', P((0, 0), (216, 0), (216, 84), *curve([(150, 84), (130, 104), (108, 112), (86, 104), (66, 84)]), (0, 84))),
    ('C3', P((0, 60), (216, 60), (216, 126), *curve([(140, 128), (124, 138), (108, 142), (92, 138), (76, 128)]), (0, 126))),
    ('C4', P((0, 100), (216, 100), *reversed(across(F[0], 4)))),
    ('C5', OUTER_SHOULDER),
    ('S3', scale(Point(MID, 440).buffer(15), .8, 1.1)),
    *[(t, band(F[i], F[i + 1], 4, 4)) for i, t in enumerate(THORACIC)],
    ('L1', P((0, 380), (216, 380), (216, 392), *curve([(190, 396), (150, 426), (124, 452), (108, 462), (92, 452), (66, 426), (26, 396)]), (0, 392))),
    ('L2', ALL)]

B = [166 + 16.5 * i for i in range(15)]
BACK = [
    ('C2', P((0, 0), (216, 0), (216, 84), *curve([(150, 86), (128, 94), (108, 96), (88, 94), (66, 86)]), (0, 84))),
    ('C3', P((0, 60), (216, 60), (216, 124), *curve([(142, 128), (124, 130), (108, 130), (92, 130), (74, 128)]), (0, 124))),
    ('C4', P((0, 100), (216, 100), *reversed(across(B[0], -8)))),
    ('C5', OUTER_SHOULDER),
    *[(t, band(B[i], B[i + 1], -8 - i, -9 - i)) for i, t in enumerate([*THORACIC, 'L1', 'L2', 'L3'])],
    ('S4-5', Point(MID, 440).buffer(15)),
    ('S3', scale(Point(MID, 436).buffer(40), 1, .95)),
    ('L2', P((216, 380), *curve([(170, 380), (172, 430), (168, 500)]), (216, 500)).union(
        P((0, 380), *curve([(46, 380), (44, 430), (48, 500)]), (0, 500)))),
    ('S2', ALL)]


def ring(r):
    return scale(Point(MID, 100).buffer(r, 48), 1, .9)


SADDLE = [('S5', ring(17)), ('S4', ring(33)), ('S3', ring(51)), ('S2', ALL)]
# Nipples and umbilicus, as landmarks
MARKS = ('M72.8 220a3.2 3.2 0 1 0 6.4 0a3.2 3.2 0 1 0-6.4 0M136.8 220a3.2 3.2 0 1 0 6.4 0a3.2 3.2 0 1 0-6.4 0'
         'M88 341q3 4 6 0')


def view(shape, roots, **extra):
    return {'outline': path(shape, False), 'roots': {k: path(v, False) for k, v in assign(shape, roots).items()}, 'nerves': {}, **extra}


out = Path(__file__).resolve().parent.parent / 'src/data/generated/trunk-skin.json'
out.write_text(json.dumps({
    'back': view(body(446), BACK),
    'front': view(body(436), FRONT, marks=MARKS),
    'saddle': view(ring(76), SADDLE),
}, indent=1) + '\n')
print(out, out.stat().st_size)
