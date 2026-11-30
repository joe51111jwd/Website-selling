"""Extract vector paths from a pdftocairo SVG into a clean, trimmed SVG.

usage: extract.py src.svg out.svg --sel "idx,idx,..." | --region x0,y0,x1,y1 [--fill rgb-substr]
       [--color #hex] [--width 1000] [--pad 0] [--min-area 0]
Every selected path is transformed into a viewBox that starts at 0,0 and is
`width` units wide, joined into ONE path (nonzero), filled with --color.
"""
import argparse, math, re, sys
sys.path.insert(0, __file__.rsplit('/', 1)[0])
from svgscan import scan, app

tok = re.compile(r'[MLCZHVQmlczhvq]|-?\d*\.?\d+(?:e-?\d+)?')


def parse(d):
    t = tok.findall(d)
    out = []; i = 0; cmd = None
    while i < len(t):
        if t[i].isalpha():
            cmd = t[i]; i += 1
            if cmd in 'Zz':
                out.append(('Z', [])); continue
        n = {'M': 2, 'L': 2, 'C': 6, 'Q': 4}[cmd]
        out.append((cmd, [float(x) for x in t[i:i+n]])); i += n
        if cmd == 'M':
            cmd = 'L'
    return out


def cubic_ext(p0, p1, p2, p3):
    # extrema in [0,1] of a 1D cubic bezier
    a = -p0 + 3*p1 - 3*p2 + p3
    b = 2*(p0 - 2*p1 + p2)
    c = p1 - p0
    ts = []
    if abs(a) < 1e-12:
        if abs(b) > 1e-12:
            ts.append(-c/b)
    else:
        disc = b*b - 4*a*c
        if disc >= 0:
            s = math.sqrt(disc)
            ts += [(-b+s)/(2*a), (-b-s)/(2*a)]
    vals = [p0, p3]
    for t in ts:
        if 0 < t < 1:
            vals.append((1-t)**3*p0 + 3*(1-t)**2*t*p1 + 3*(1-t)*t*t*p2 + t**3*p3)
    return min(vals), max(vals)


def segs_bbox(cmds):
    xs = []; ys = []; cur = (0, 0); start = (0, 0)
    for c, a in cmds:
        if c == 'M':
            cur = start = (a[0], a[1]); xs.append(a[0]); ys.append(a[1])
        elif c == 'L':
            cur = (a[0], a[1]); xs.append(a[0]); ys.append(a[1])
        elif c == 'C':
            x0, x1 = cubic_ext(cur[0], a[0], a[2], a[4]); y0, y1 = cubic_ext(cur[1], a[1], a[3], a[5])
            xs += [x0, x1]; ys += [y0, y1]; cur = (a[4], a[5])
        elif c == 'Z':
            cur = start
    return min(xs), min(ys), max(xs), max(ys)


def shoelace(cmds):
    # rough polygon area of path (using endpoints only)
    area = 0; pts = []; tot = 0
    for c, a in cmds:
        if c == 'M':
            if len(pts) > 2:
                tot += abs(sum(pts[i][0]*pts[i-1][1]-pts[i-1][0]*pts[i][1] for i in range(len(pts))))/2
            pts = [(a[0], a[1])]
        elif c in 'LC':
            pts.append((a[-2], a[-1]))
    if len(pts) > 2:
        tot += abs(sum(pts[i][0]*pts[i-1][1]-pts[i-1][0]*pts[i][1] for i in range(len(pts))))/2
    return tot


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('src'); ap.add_argument('out')
    ap.add_argument('--sel'); ap.add_argument('--region'); ap.add_argument('--fill')
    ap.add_argument('--color', default='#000')
    ap.add_argument('--width', type=float, default=1000)
    ap.add_argument('--pad', type=float, default=0)
    ap.add_argument('--prec', type=int, default=2)
    ap.add_argument('--evenodd', action='store_true')
    args = ap.parse_args()
    r, out = scan(args.src)
    sel = set(int(x) for x in args.sel.split(',')) if args.sel else None
    reg = [float(x) for x in args.region.split(',')] if args.region else None
    paths = []
    for bb, f, s, p, el, m in out:
        if el.tag.split('}')[-1] != 'path' or not el.get('d'):
            continue
        if sel is not None and p[0] not in sel:
            continue
        if reg and not (bb[0] >= reg[0] and bb[1] >= reg[1] and bb[2] <= reg[2] and bb[3] <= reg[3]):
            continue
        if args.fill and args.fill not in str(f):
            continue
        cmds = parse(el.get('d'))
        # drop dangling movetos (M not followed by a drawing command)
        clean = []
        for i, (c, a) in enumerate(cmds):
            if c == 'M' and (i + 1 == len(cmds) or cmds[i + 1][0] in 'MZ'):
                continue
            clean.append((c, a))
        cmds = clean
        tc = []
        for c, a in cmds:
            pts = []
            for i in range(0, len(a), 2):
                x, y = app(m, a[i], a[i+1]); pts += [x, y]
            tc.append((c, pts))
        paths.append(tc)
    allc = [c for p in paths for c in p]
    x0, y0, x1, y1 = segs_bbox(allc)
    x0 -= args.pad; y0 -= args.pad; x1 += args.pad; y1 += args.pad
    k = args.width / (x1 - x0)
    W = args.width; H = (y1 - y0) * k
    fmt = lambda v: ('%.*f' % (args.prec, v)).rstrip('0').rstrip('.') if '.' in ('%.*f' % (args.prec, v)) else '%.*f' % (args.prec, v)
    fr = ' fill-rule="evenodd"' if args.evenodd else ''
    body = []
    for p in paths:
        d = []
        for c, a in p:
            if c == 'Z':
                d.append('Z'); continue
            pts = [fmt((a[i]-x0)*k) + ' ' + fmt((a[i+1]-y0)*k) for i in range(0, len(a), 2)]
            d.append(c + ' ' + ' '.join(pts))
        body.append(f'<path d="{" ".join(d)}"/>')
    svg = f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {fmt(W)} {fmt(H)}" fill="{args.color}"{fr}>' + ''.join(body) + '</svg>\n'
    open(args.out, 'w').write(svg)
    print(args.out, len(paths), 'paths', f'viewBox 0 0 {W:.2f} {H:.2f}', 'src bbox', [round(v, 3) for v in (x0, y0, x1, y1)], 'scale', round(k, 5), len(svg), 'bytes')


main()
