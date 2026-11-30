"""Flatten + simplify paths (RDP) of an extract.py SVG, output integer relative polylines.
usage: simplify.py in.svg out.svg --grid 4 --tol 0.25 [--keep-curves-above N] [--title T]
--grid: output units per input unit (coords rounded to integers on that grid)
--tol : RDP tolerance in input units
Subpaths made only of straight lines are kept exact (just rounded).
"""
import argparse, math, re, sys
sys.path.insert(0, __file__.rsplit('/', 1)[0])
from lxml import etree
from compact import subpaths, fmtn


def flatten(sp, tol):
    pts = []
    cur = None
    for c, a in sp:
        if c == 'M':
            cur = (a[0], a[1]); pts.append(cur)
        elif c == 'L':
            cur = (a[0], a[1]); pts.append(cur)
        elif c == 'C':
            p0 = cur; p1 = (a[0], a[1]); p2 = (a[2], a[3]); p3 = (a[4], a[5])
            # number of steps from control polygon length
            L = math.dist(p0, p1) + math.dist(p1, p2) + math.dist(p2, p3)
            n = max(1, min(64, int(math.ceil(math.sqrt(L / max(tol, 1e-3)) * 1.5))))
            for i in range(1, n + 1):
                t = i / n; mt = 1 - t
                x = mt**3*p0[0] + 3*mt*mt*t*p1[0] + 3*mt*t*t*p2[0] + t**3*p3[0]
                y = mt**3*p0[1] + 3*mt*mt*t*p1[1] + 3*mt*t*t*p2[1] + t**3*p3[1]
                pts.append((x, y))
            cur = p3
    return pts


def rdp(pts, eps):
    if len(pts) < 3:
        return pts
    # iterative RDP
    keep = [False] * len(pts); keep[0] = keep[-1] = True
    stack = [(0, len(pts) - 1)]
    while stack:
        i, j = stack.pop()
        ax, ay = pts[i]; bx, by = pts[j]
        dx, dy = bx - ax, by - ay
        L = math.hypot(dx, dy)
        best = -1; bi = -1
        for k in range(i + 1, j):
            px, py = pts[k]
            if L < 1e-12:
                d = math.hypot(px - ax, py - ay)
            else:
                d = abs(dy * px - dx * py + bx * ay - by * ax) / L
            if d > best:
                best = d; bi = k
        if best > eps:
            keep[bi] = True
            stack += [(i, bi), (bi, j)]
    return [p for p, k in zip(pts, keep) if k]


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('inp'); ap.add_argument('out')
    ap.add_argument('--grid', type=float, default=4)
    ap.add_argument('--tol', type=float, default=0.25)
    ap.add_argument('--title')
    ap.add_argument('--min-area', type=float, default=0, help='drop subpaths with |area| below this (input units^2)')
    a = ap.parse_args()
    r = etree.parse(a.inp).getroot()
    vb = [float(x) for x in r.get('viewBox').split()]
    g = a.grid
    out_paths = []
    npts = 0; dropped = 0
    for p in r.iter('{http://www.w3.org/2000/svg}path'):
        d = []
        px = py = 0
        for sp in subpaths(p.get('d')):
            pts = flatten(sp, a.tol)
            closed = True
            if len(pts) > 2 and math.dist(pts[0], pts[-1]) < 1e-6:
                pts = pts[:-1]
            if a.min_area:
                ar = abs(sum(pts[i][0]*pts[i-1][1]-pts[i-1][0]*pts[i][1] for i in range(len(pts))))/2
                if ar < a.min_area:
                    dropped += 1; continue
            # RDP on closed ring: split at farthest point
            if len(pts) > 3:
                far = max(range(len(pts)), key=lambda i: math.dist(pts[0], pts[i]))
                ring = rdp(pts[:far + 1], a.tol)[:-1] + rdp(pts[far:] + [pts[0]], a.tol)[:-1]
            else:
                ring = pts
            q = []
            for x, y in ring:
                xi, yi = round(x * g), round(y * g)
                if not q or (xi, yi) != q[-1]:
                    q.append((xi, yi))
            if len(q) > 1 and q[0] == q[-1]:
                q.pop()
            if len(q) < 3:
                dropped += 1; continue
            npts += len(q)
            seg = 'M' if not d else 'm'
            x0, y0 = q[0]
            seg += (f'{x0} {y0}' if not d else f'{x0-px} {y0-py}').replace(' -', '-')
            last = None
            cx, cy = x0, y0
            for x, y in q[1:]:
                dx, dy = x - cx, y - cy
                if dy == 0:
                    c, s = 'h', f'{dx}'
                elif dx == 0:
                    c, s = 'v', f'{dy}'
                else:
                    c, s = 'l', f'{dx} {dy}'.replace(' -', '-')
                if c == last:
                    seg += s if s.startswith('-') else ' ' + s
                else:
                    seg += c + s
                last = c
                cx, cy = x, y
            seg += 'z'
            d.append(seg)
            px, py = x0, y0
        if d:
            out_paths.append(''.join(d))
    attrs = ''
    for key in ('fill', 'fill-rule'):
        if r.get(key):
            attrs += f' {key}="{r.get(key)}"'
    title = f'<title>{a.title}</title>' if a.title else ''
    W, H = vb[2] * g, vb[3] * g
    body = ''.join(f'<path d="{d}"/>' for d in out_paths)
    svg = f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {round(W)} {round(H)}"{attrs}>{title}{body}</svg>\n'
    open(a.out, 'w').write(svg)
    print(a.out, len(svg), 'bytes', npts, 'points', 'dropped', dropped)


main()
