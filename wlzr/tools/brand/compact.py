"""Compact an SVG made by extract.py: absolute M/L/C/Z -> rounded relative commands.
usage: compact.py in.svg out.svg [--prec 1] [--min 0] [--title T] [--scale k]
--min drops subpaths whose bbox is smaller than this (in viewBox units) on both axes.
"""
import argparse, re
from lxml import etree

tok = re.compile(r'[MLCZ]|-?\d*\.?\d+(?:e-?\d+)?')


def fmtn(v, prec):
    s = ('%.*f' % (prec, v))
    if '.' in s:
        s = s.rstrip('0').rstrip('.')
    if s in ('-0', ''):
        s = '0'
    if s.startswith('0.'):
        s = s[1:]
    elif s.startswith('-0.'):
        s = '-' + s[2:]
    return s


def join(nums):
    out = ''
    prev = None
    for n in nums:
        if prev is None or n.startswith('-') or (n.startswith('.') and '.' in prev):
            out += n
        else:
            out += ' ' + n
        prev = n
    return out


def subpaths(d):
    t = tok.findall(d)
    i = 0; cmd = None; subs = []; cur = None
    while i < len(t):
        if t[i].isalpha():
            cmd = t[i]; i += 1
            if cmd == 'Z':
                if cur:
                    cur.append(('Z', []))
                continue
        n = {'M': 2, 'L': 2, 'C': 6}[cmd]
        a = [float(x) for x in t[i:i + n]]; i += n
        if cmd == 'M':
            cur = [('M', a)]; subs.append(cur); cmd = 'L'
        else:
            cur.append((cmd, a))
    return subs


def encode(subs, prec, k):
    out = []
    px = py = 0.0
    q = 10 ** prec
    R = lambda v: round(v * k * q) / q
    for sp in subs:
        sx = sy = None
        last = None
        for c, a in sp:
            if c == 'Z':
                out.append('z'); px, py = sx, sy; last = 'z'; continue
            pts = [R(v) for v in a]
            if c == 'M':
                rel = [pts[0] - px, pts[1] - py]
                out.append(('m' if out else 'M') + join([fmtn(v, prec) for v in (rel if out else pts)]))
                px, py = pts[0], pts[1]; sx, sy = px, py; last = 'm'
                continue
            rel = []
            for j in range(0, len(pts), 2):
                rel += [pts[j] - px, pts[j + 1] - py]
            ex, ey = pts[-2], pts[-1]
            if c == 'L':
                if abs(rel[0]) < 1e-9 and abs(rel[1]) < 1e-9:
                    continue
                if abs(rel[1]) < 1e-9:
                    cc, nums = 'h', [rel[0]]
                elif abs(rel[0]) < 1e-9:
                    cc, nums = 'v', [rel[1]]
                else:
                    cc, nums = 'l', rel
            else:
                cc, nums = 'c', rel
            s = join([fmtn(v, prec) for v in nums])
            if last == cc and not s.startswith('-'):
                out.append(' ' + s)
            elif last == cc:
                out.append(s)
            else:
                out.append(cc + s)
            last = cc
            px, py = ex, ey
    return ''.join(out)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('inp'); ap.add_argument('out')
    ap.add_argument('--prec', type=int, default=1)
    ap.add_argument('--min', type=float, default=0)
    ap.add_argument('--title')
    ap.add_argument('--scale', type=float, default=1)
    ap.add_argument('--merge', action='store_true', help='merge all paths into one d (only if no overlaps)')
    a = ap.parse_args()
    r = etree.parse(a.inp).getroot()
    vb = [float(x) for x in r.get('viewBox').split()]
    k = a.scale
    W, H = vb[2] * k, vb[3] * k
    ds = []
    dropped = 0
    for p in r.iter('{http://www.w3.org/2000/svg}path'):
        subs = subpaths(p.get('d'))
        keep = []
        for sp in subs:
            xs = [v for c, aa in sp for v in aa[0::2]]; ys = [v for c, aa in sp for v in aa[1::2]]
            if xs and (max(xs) - min(xs)) * k < a.min and (max(ys) - min(ys)) * k < a.min:
                dropped += 1; continue
            keep.append(sp)
        if keep:
            ds.append(keep)
    attrs = ''
    for key in ('fill', 'fill-rule'):
        if r.get(key):
            attrs += f' {key}="{r.get(key)}"'
    title = f'<title>{a.title}</title>' if a.title else ''
    if a.merge:
        body = f'<path d="{encode([s for d in ds for s in d], a.prec, k)}"/>'
    else:
        body = ''.join(f'<path d="{encode(d, a.prec, k)}"/>' for d in ds)
    svg = f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {fmtn(W, 2)} {fmtn(H, 2)}"{attrs}>{title}{body}</svg>\n'
    open(a.out, 'w').write(svg)
    print(a.out, len(svg), 'bytes', 'dropped', dropped)


if __name__ == "__main__":
    main()
