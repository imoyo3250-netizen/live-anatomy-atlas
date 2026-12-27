"""Draws the leg skin chart (left leg: front, back and sole) and writes src/data/generated/leg-skin.json.

Our own drawing, made from written descriptions of each skin area (see src/data/legSkin.ts for the
sources). No published picture is traced. Run: uv run --with shapely python scripts/make_leg_skin_chart.py
"""
import json
from pathlib import Path

from shapely.geometry import LineString, Point, box
from shapely.ops import unary_union

from skin_shapes import P, assign, curve, path

ALL = box(-50, -50, 400, 700)


def soft(shape):
    return shape.buffer(2.2).buffer(-4.2).buffer(2)


# front: medial on the left, lateral on the right
lat = [(154, 26), (163, 64), (164, 120), (157, 185), (148, 245), (146, 285), (151, 330), (147, 380), (136, 435), (131, 472)]
med = [(100, 472), (101, 440), (88, 385), (82, 335), (86, 290), (85, 255), (74, 200), (63, 135), (60, 84)]
foot = P(*curve([(100, 466), (131, 466), (140, 495), (149, 522), (140, 534), (110, 540), (92, 534), (93, 505)], 12, True))
toes = [LineString([(100, 528), (97, 550)]).buffer(8.2), LineString([(114, 530), (114, 552)]).buffer(5.4), LineString(
    [(125, 528), (127, 548)]).buffer(5), LineString([(135, 524), (138, 542)]).buffer(4.6), LineString([(143, 518), (148, 533)]).buffer(4.3)]
front = soft(unary_union([P(*curve([(60, 84), (104, 60), *lat]), *curve(med)), foot, *toes]))
back = soft(unary_union([P(*curve([(50, 24), (100, 8), (150, 22), (166, 64), (166, 120), *lat[3:], (133, 492),
            (126, 508), (106, 508), (98, 492), *med[:-2], (62, 140), (52, 122), (50, 70)], 12, True))]))
# sole of the left foot: big toe on the left
sole = soft(unary_union([P(*curve([(70, 150), (104, 140), (134, 158), (142, 190), (134, 240), (128, 290), (108, 312), (86, 300), (82, 262), (82, 225), (66, 185)], 12, True)),
                         LineString([(77, 160), (74, 128)]).buffer(11), LineString([(95, 152), (95, 124)]).buffer(7), LineString([(109, 152), (111, 128)]).buffer(6.6), LineString([(121, 158), (125, 137)]).buffer(6.2), LineString([(131, 168), (138, 151)]).buffer(6)]))
ROOTS_FRONT = [('L1', P((0, 0), (200, 0), (200, 26), *curve([(156, 34), (110, 82), (58, 112)]), (0, 130))),
               ('L2', P((0, 0), (200, 0), (200, 262), *curve([(150, 246), (110, 188), (60, 146)]), (0, 140))),
               ('L3', P((0, 100), (200, 100), (200, 312), *curve([(152, 312), (116, 322), (82, 312)]), (0, 312))),
               ('S1', P(*curve([(128, 440), (126, 475), (136, 505), (139, 520), (142, 560)]), (220, 560), (220, 440))),
               ('L4', P((0, 300), (118, 300), *curve([(118, 320), (114, 390), (110, 450), (100, 490), (88, 520)]), (0, 520))), ('L5', ALL)]
ROOTS_BACK = [('S3', P((0, 0), (0, 140), *curve([(50, 140), (96, 146), (134, 122), (140, 78), (112, 44), (50, 36)]))),
              ('L2', P((220, 0), (150, 0), *curve([(152, 20), (155, 80), (150, 160), (146, 240)]), (220, 240))),
              ('L3', P((220, 240), (144, 240), (143, 300), (220, 300))),
              ('L3', P((0, 140), (66, 140), *curve([(68, 150), (88, 220), (97, 300)]), (0, 312))),
              ('S1', P((0, 478), *curve([(80, 484), (116, 470), (150, 480)]), (220, 478), (220, 600), (0, 600))),
              ('L4', P((0, 300), (97, 300), *curve([(97, 300), (104, 390), (112, 476)]), (0, 486))),
              ('L5', P((220, 296), *curve([(142, 296), (135, 380), (122, 476)]), (220, 486))), ('S2', ALL)]
ROOTS_SOLE = [('S1', P((123, 100), (220, 100), (220, 160), (124, 166))), ('L5', P((0, 0), (131, 0),
                                                                                  (127, 150), *curve([(124, 164), (108, 190), (84, 196), (40, 206)]), (0, 210))), ('S1', ALL)]
NERVES_FRONT = [('inguinal', P((0, 0), (118, 0), *curve([(122, 54), (108, 104), (56, 118)]), (0, 130))),
                ('lfcn', P((118, 0), (220, 0), (220, 256), *curve([(146, 256), (138, 180), (126, 100), (120, 40)]))),
                ('obturator', P((0, 170), (76, 170), *curve([(76, 170), (92, 205), (94, 250)]), (0, 250))),
                ('femoral', P((0, 60), (200, 60), (200, 300), *curve([(150, 292), (112, 302), (80, 296)]), (0, 290))),
                ('deep-fib', P(*[(106, 520), (112, 524), (114.4, 570), (107, 570)]).union(Point(109, 524).buffer(6))),
                ('sural', P((132, 470), *curve([(132, 470), (137, 500), (143, 520), (146, 560)]), (220, 560), (220, 470))),
                ('saphenous', P((0, 280), (112, 280), *curve([(112, 300), (112, 380), (108, 450), (100, 500), (95, 524)]), (0, 526))),
                ('lat-sural', P((100, 280), (220, 280), (220, 384), (100, 384))),
                ('sup-fib', ALL)]
NERVES_BACK = [('cluneal', P((0, 0), (220, 0), (220, 70), *curve([(168, 74), (140, 100), (96, 116), (50, 112)]), (0, 112))),
               # Starts above the edge of cluneal, which is handed out first, so no sliver is left between them
               ('lfcn', P((220, 40), (146, 80), *curve([(144, 100), (142, 180), (140, 256)]), (220, 256))),
               ('obturator', P((0, 170), (74, 170), *curve([(74, 170), (90, 205), (96, 250)]), (0, 250))),
               ('pcn', P((0, 100), (220, 100), (220, 262), *curve([(150, 262), (138, 300), (116, 346), (98, 300), (80, 262)]), (0, 262))),
               ('tibial', P((0, 482), *curve([(80, 486), (110, 478), (130, 486)]), (130, 600), (0, 600))),
               ('saphenous', P((0, 250), *curve([(100, 250), (112, 340), (112, 484)]), (0, 488))),
               ('lat-sural', P((116, 250), (220, 250), (220, 384), (116, 384))), ('sural', ALL)]
NERVES_SOLE = [('saphenous', P((0, 205), *curve([(74, 200), (87, 232), (86, 268)]), (0, 270))),
               ('sural', P((220, 176), *curve([(138, 178), (132, 214), (126, 262)]), (220, 270))),
               ('tibial-heel', P((0, 258), *curve([(70, 262), (104, 252), (140, 262)]), (220, 330), (0, 330))),
               ('med-plantar', P((0, 0), (124, 0), (124.5, 150), *curve([(119, 165), (110, 210), (106, 254)]), (0, 270))),
               ('lat-plantar', ALL)]


def view(shape, roots, nerves, mirror=False):
    return {
        'outline': path(shape, mirror),
        'roots': {k: path(v, mirror) for k, v in assign(shape, roots).items()},
        'nerves': {k: path(v, mirror) for k, v in assign(shape, nerves).items()},
    }


out = Path(__file__).resolve().parent.parent / 'src/data/generated/leg-skin.json'
out.write_text(json.dumps({
    'front': view(front, ROOTS_FRONT, NERVES_FRONT),
    'back': view(back, ROOTS_BACK, NERVES_BACK, True),
    'sole': view(sole, ROOTS_SOLE, NERVES_SOLE),
}, indent=1) + '\n')
print(out, out.stat().st_size)
