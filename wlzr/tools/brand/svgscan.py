import re, sys
from lxml import etree
NS = '{http://www.w3.org/2000/svg}'
num = re.compile(r'-?\d*\.?\d+(?:e-?\d+)?')


def pbbox(d):
    nums = [float(t) for t in num.findall(d)]
    xs = nums[0::2]; ys = nums[1::2]
    if not xs:
        return None
    return [min(xs), min(ys), max(xs), max(ys)]


def mat(tr):
    m = [1, 0, 0, 1, 0, 0]
    if not tr:
        return m
    for name, args in re.findall(r'(\w+)\s*\(([^)]*)\)', tr):
        a = [float(x) for x in num.findall(args)]
        if name == 'matrix':
            n = a
        elif name == 'translate':
            n = [1, 0, 0, 1, a[0], a[1] if len(a) > 1 else 0]
        elif name == 'scale':
            n = [a[0], 0, 0, a[1] if len(a) > 1 else a[0], 0, 0]
        else:
            raise Exception(name)
        m = mul(m, n)
    return m


def mul(m, n):
    a, b, c, d, e, f = m; A, B, C, D, E, F = n
    return [a*A+c*B, b*A+d*B, a*C+c*D, b*C+d*D, a*E+c*F+e, b*E+d*F+f]


def app(m, x, y):
    return (m[0]*x+m[2]*y+m[4], m[1]*x+m[3]*y+m[5])


def tb(m, bb):
    pts = [app(m, bb[0], bb[1]), app(m, bb[2], bb[1]), app(m, bb[0], bb[3]), app(m, bb[2], bb[3])]
    return [min(p[0] for p in pts), min(p[1] for p in pts), max(p[0] for p in pts), max(p[1] for p in pts)]


def walk(el, m, fill, out, path):
    tag = el.tag.replace(NS, '') if isinstance(el.tag, str) else ''
    if tag in ('defs', 'clipPath', 'mask', 'filter', 'symbol'):
        return
    m = mul(m, mat(el.get('transform')))
    fill = el.get('fill', fill)
    if tag == 'path':
        bb = pbbox(el.get('d', ''))
        if bb:
            out.append((tb(m, bb), fill, el.get('stroke'), path, el, m))
    elif tag == 'rect':
        x = float(el.get('x', 0)); y = float(el.get('y', 0)); w = float(el.get('width')); h = float(el.get('height'))
        out.append((tb(m, [x, y, x+w, y+h]), fill, None, path, el, m))
    elif tag == 'image':
        x = float(el.get('x', 0)); y = float(el.get('y', 0)); w = float(el.get('width')); h = float(el.get('height'))
        out.append((tb(m, [x, y, x+w, y+h]), 'IMAGE', None, path, el, m))
    elif tag == 'use':
        p = app(m, float(el.get('x', 0)), float(el.get('y', 0)))
        out.append(([p[0], p[1], p[0], p[1]], 'USE ' + (fill or ''), None, path, el, m))
    for i, ch in enumerate(el):
        walk(ch, m, fill, out, path+[i])


def scan(fn):
    r = etree.parse(fn).getroot()
    out = []
    for i, ch in enumerate(r):
        walk(ch, [1, 0, 0, 1, 0, 0], None, out, [i])
    return r, out


if __name__ == '__main__':
    r, out = scan(sys.argv[1])
    region = [float(x) for x in sys.argv[2].split(',')] if len(sys.argv) > 2 else None
    from collections import defaultdict
    g = defaultdict(list)
    for bb, f, s, p, el, m in out:
        if region and not (bb[0] >= region[0] and bb[1] >= region[1] and bb[2] <= region[2] and bb[3] <= region[3]):
            continue
        g[(f, s)].append(bb)
    for f, l in sorted(g.items(), key=lambda kv: -len(kv[1])):
        print(len(l), f, [round(min(b[0] for b in l)), round(min(b[1] for b in l)), round(max(b[2] for b in l)), round(max(b[3] for b in l))])
