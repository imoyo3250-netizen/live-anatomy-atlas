"""Drawing helpers shared by the arm and leg skin charts."""
from shapely.geometry import Polygon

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


def assign(shape, items):
    """Hands the skin out in order: each area takes what is left inside its shape."""
    left, out = shape, {}
    for key, area in items:
        got, left = left.intersection(area), left.difference(area)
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
