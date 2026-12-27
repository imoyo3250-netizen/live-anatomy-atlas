"""Draws the arm skin chart (left arm, front and back) and writes src/data/generated/arm-skin.json.

Our own drawing, made from written descriptions of each skin area (see src/data/armSkin.ts for the
sources). No published picture is traced. Run: uv run --with shapely python scripts/make_arm_skin_chart.py
"""
import json
from pathlib import Path

from shapely.geometry import LineString, Polygon, box
from shapely.ops import unary_union

WIDTH = 216  # the back view is the front view mirrored in this width


def curve(pts, n=12, closed=False):
    """A smooth line through the points (Catmull-Rom)."""
    N = len(pts)
    at = (lambda i: pts[i % N]) if closed else (lambda i: pts[min(max(i, 0), N - 1)])
    out = []
    for i in range(N if closed else N - 1):
        p0, p1, p2, p3 = (at(i + k) for k in (-1, 0, 1, 2))
        for j in range(n):
            t = j / n
            out.append(tuple(
                0.5 * (2 * p1[a] + (p2[a] - p0[a]) * t + (2 * p0[a] - 5 * p1[a] + 4 * p2[a] - p3[a]) * t * t
                       + (3 * p1[a] - p0[a] - 3 * p2[a] + p3[a]) * t ** 3) for a in (0, 1)))
    return out if closed else out + [pts[-1]]


def P(*pts):
    return Polygon(pts).buffer(0)


limb = P(*curve([
    (52, 30), (92, 30), (126, 52), (143, 92), (142, 140), (136, 190), (134, 238), (143, 282), (142, 330),
    (134, 378), (128, 420), (133, 452), (131, 482), (108, 488), (88, 478), (87, 450), (94, 420), (86, 375),
    (74, 320), (70, 275), (75, 235), (69, 180), (62, 120), (52, 80)], 14, True))
digits = [
    LineString([(126, 474), (140, 536)]).buffer(6.6), LineString([(113, 478), (119, 548)]).buffer(6.9),
    LineString([(101, 476), (98, 540)]).buffer(6.5), LineString([(92, 468), (78, 518)]).buffer(5.7),
    LineString([(120, 436), (144, 462), (160, 494)]).buffer(7.6)]
arm = unary_union([limb, *digits]).buffer(2.2).buffer(-4.2).buffer(2)

top = P((0, 0), (200, 0), *curve([(200, 72), (130, 62), (96, 58), (50, 70), (0, 74)]))
thumb = P((122, 428), (200, 420), (200, 512), (149, 512), (140, 470), (134, 458))
axial_front = curve([(98, 40), (100, 120), (103, 200), (106, 262), (109, 340), (108, 425)])
c7_c8_front = curve([(108, 428), (101, 455), (96, 480), (88, 502)])
back_outer = curve([(118, 262), (126, 340), (125, 420), (133, 456), (142, 476)])
back_inner = curve([(118, 262), (114, 350), (108, 430), (97, 478), (88, 502)])
elbow_back = curve([(200, 296), (146, 284), (118, 262)])
t2 = P((0, 60), (98, 60), *curve([(100, 130), (92, 172), (60, 192)]), (0, 196))
ALL = box(0, 0, 300, 600)

ROOTS_FRONT = [
    ('C4', top), ('C6', thumb),
    ('C7', P(*curve([(108, 428), (116, 446), (127, 456), (133, 474), (150, 470)]), (170, 480), (170, 570), (87, 570), *reversed(c7_c8_front))),
    ('C8', P((0, 404), *curve([(84, 404), (99, 398), (108, 428)]), *c7_c8_front, (87, 570), (0, 570))),
    ('T2', t2),
    ('T1', P((0, 60), *axial_front, (108, 428), (0, 428))),
    ('C5', P((90, 40), (200, 40), *curve([(200, 300), (142, 286), (118, 256), (104, 226)]))),
    ('C6', ALL)]
ROOTS_BACK = [
    ('C4', top), ('C6', thumb),
    ('C5', P((98, 40), (200, 40), *elbow_back, *curve([(108, 240), (102, 150), (98, 40)]))),
    ('C6', P(*back_outer, (200, 540), (200, 250))),
    ('T2', t2),
    ('C7', P(*back_outer, (170, 500), (170, 570), (87, 570), *reversed(back_inner))),
    ('T1', P((0, 60), *curve([(98, 60), (106, 180), (118, 262), (115, 320), (104, 350), (80, 372)]), (0, 376))),
    ('C8', ALL)]

# The ring finger is shared: its midline, carried up into the hand, splits ulnar from median and radial
ring_mid = [(104, 420), (103, 450), (101, 476), (98, 560)]
ulnar_side = P((0, 424), (104, 424), *ring_mid, (0, 560))
badge = P((108, 74), (200, 74), (200, 158), (120, 158), *curve([(120, 158), (110, 118), (108, 74)]))
NERVES_FRONT = [
    ('supraclavicular', top), ('axillary', badge),
    ('radial-arm', P((118, 158), (200, 158), (200, 252), (122, 252))),
    ('medial-arm', P((0, 50), (200, 50), (200, 160), (122, 160), (122, 240), (0, 240))),
    ('medial-forearm', P((0, 240), (106, 240), *curve([(106, 250), (109, 340), (108, 428)]), (0, 428))),
    ('musculocutaneous', P((100, 240), (200, 240), (200, 432), (100, 428))),
    ('ulnar-palm', ulnar_side),
    ('median-digits', P((107, 482), (170, 478), (170, 570), (109, 570)).union(P((138, 462), (200, 440), (200, 520), (149, 512)))),
    ('median-ring', P((60, 480), (107, 480), (109, 570), (60, 570))),
    ('median-palm', ALL)]
tips = P((90, 526), (145, 517), (170, 570), (60, 570))
NERVES_BACK = [
    ('supraclavicular', top), ('axillary', badge),
    ('medial-arm', P((0, 50), (84, 50), (88, 150), (90, 244), (0, 244))),
    ('medial-forearm', P((0, 244), (90, 244), *curve([(92, 260), (104, 340), (107, 426)]), (0, 426))),
    ('musculocutaneous', P(*curve([(130, 262), (128, 340), (120, 428)]), (200, 428), (200, 262))),
    ('ulnar-dorsal', ulnar_side),
    ('median-tips', tips),
    ('radial-hand', P((0, 424), (200, 420), (200, 570), (0, 570))),
    ('radial-arm', ALL)]


def assign(items):
    left, out = arm, {}
    for key, shape in items:
        got, left = left.intersection(shape), left.difference(shape)
        out[key] = out[key].union(got) if key in out else got
    return {k: v.buffer(-0.5).buffer(0.55) for k, v in out.items()}


def path(shape, mirror):
    parts = []
    for poly in getattr(shape, 'geoms', [shape]):
        if poly.area < 6:
            continue
        for ring in [poly.exterior, *poly.interiors]:
            pts = [(WIDTH - x if mirror else x, y) for x, y in ring.simplify(0.15).coords[:-1]]
            parts.append('M' + 'L'.join(f'{x:.1f} {y:.1f}' for x, y in pts) + 'Z')
    return ''.join(parts)


def view(roots, nerves, mirror):
    return {
        'outline': path(arm, mirror),
        'roots': {k: path(v, mirror) for k, v in assign(roots).items()},
        'nerves': {k: path(v, mirror) for k, v in assign(nerves).items()},
    }


out = Path(__file__).resolve().parent.parent / 'src/data/generated/arm-skin.json'
out.write_text(json.dumps({
    'front': view(ROOTS_FRONT, NERVES_FRONT, False),
    'back': view(ROOTS_BACK, NERVES_BACK, True),
}, indent=1) + '\n')
print(out, out.stat().st_size)
