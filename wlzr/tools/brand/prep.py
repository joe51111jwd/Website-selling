"""Helpers for build.sh.

  prep.py bitmap <deck_p1.svg> <out.png>         the 200x81 WLZR.TV mask embedded in deck p1
  prep.py snap <work dir>                       snap recovered icon colours to the deck palette
  prep.py globe <globe_compact.svg> <out dir>   globe.svg (globe + menu bars, deck p8) and favicon.svg
"""
import base64, re, sys
import numpy as np
from PIL import Image

cmd = sys.argv[1]

if cmd == 'bitmap':
    s = open(sys.argv[2]).read()
    for m in re.finditer(r'<image id="[^"]+" x="0" y="0" width="200" height="81"[^>]*href="data:image/png;base64,([^"]+)"', s):
        open(sys.argv[3], 'wb').write(base64.b64decode(m.group(1)))
        break
    else:
        sys.exit('WLZR.TV bitmap not found')

elif cmd == 'snap':
    w = sys.argv[2]
    pal = {'tour': ['#000000', '#bccddd'], 'video': ['#000000', '#00c3f8', '#bccddd'],
           'music': ['#000000', '#00ae74'], 'merch': ['#171428', '#ff6b00', '#ffe73e']}
    hx = lambda h: np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)])
    for n, cols in pal.items():
        im = np.array(Image.open(f'{w}/ic_{n}.png').convert('RGBA')).astype(int)
        P = np.array([hx(c) for c in cols])
        d = ((im[..., None, :3] - P[None, None]) ** 2).sum(-1)
        out = np.zeros_like(im)
        out[..., :3] = P[d.argmin(-1)]
        out[..., 3] = np.where(im[..., 3] > 0, 255, 0)
        o = Image.fromarray(out.astype(np.uint8), 'RGBA')
        if n == 'video':  # drawn at 2x in the deck: back to the shared 32 px grid
            o = o.resize((o.width * 2, o.height * 2), Image.NEAREST)
        o.save(f'{w}/icn_{n}.png')

elif cmd == 'globe':
    d = re.search(r'<path d="([^"]+)"', open(sys.argv[2]).read()).group(1)
    out = sys.argv[3]
    # deck p8: the globe sits on two rounded bars (a menu glyph); proportions measured from the deck
    bars = 'M5.3 104.5h89.4a2.65 2.65 0 0 1 0 5.3H5.3a2.65 2.65 0 0 1 0-5.3zm0 11.5h89.4a2.65 2.65 0 0 1 0 5.3H5.3a2.65 2.65 0 0 1 0-5.3z'
    open(f'{out}/globe.svg', 'w').write(
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 121.3"><title>Major Lazer globe</title>'
        f'<path d="{d}"/><path d="{bars}"/></svg>\n')
    open(f'{out}/favicon.svg', 'w').write(
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="-4 -4 108 108"><style>path{fill:#000}'
        '@media (prefers-color-scheme:dark){path{fill:#fff}}</style>'
        f'<path d="{d}"/></svg>\n')
