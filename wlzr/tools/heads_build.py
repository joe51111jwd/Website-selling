"""Build the four player heads for the site: public/heads/<id>-<width>.webp + public/heads/heads.json.

Source art: the client's crew-head cut-outs in _feedback/heads/*_full.png (flattened PSD exports). The faces,
devices and bezels are kept exactly. The only change is that each live screen's glass is punched out
(polygons from tools/heads_holes.json, see tools/heads_measure.py) so the site's HTML screen shows through
from underneath, framed by the real bezel. On the music dome the glass reflections are kept as a
translucent layer over the hole.

All geometry below is in source pixels; heads.json gets it normalised to 0..1 of the image.

    python3 tools/heads_build.py          (numpy + pillow)
"""
import hashlib, json, os
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(HERE, "..", "_feedback", "heads")
OUT = os.path.join(HERE, "..", "public", "heads")
HOLES = json.load(open(os.path.join(HERE, "heads_holes.json")))

# Map: site id -> member art. (The file names on Drive are swapped for Ape/Walshy: ape_full.png is the red
# goggles = Walshy = MERCH, walshy_full.png is the orange visor = Ape = TOUR.)
HEADS = {
    "music": {
        "src": "america_full.png",
        "member": "America Foster",
        "widths": [800, 1200, 1600, 2400],
        "glare": True,
        # screens: name -> box (x0, y0, x1, y1). Holes are punched; "over" boxes sit on top of the art.
        "screens": {"lcd": {"hole": "lcd"}},
        "hot": [
            ("playlist", "Playlist", (450, 1570, 715, 1675)),
            ("equalizer", "Equalizer", (460, 1680, 740, 1788)),
            ("visuals", "Visuals", (475, 1792, 740, 1898)),
            ("options", "Options", (490, 1902, 760, 2012)),
            ("sound", "Visuals: sound beyond the self", (2240, 1560, 2540, 2040)),
        ],
        "leds": {"playlist": (500, 1610), "equalizer": (512, 1720), "visuals": (528, 1830), "options": (548, 1940)},
        # mobile: the control band that stays on screen (y0, y1) and the x range worth keeping (x0, x1)
        "band": (150, 1030),
        "keepx": (900, 2100),
    },
    "video": {
        "src": "diplo_full.png",
        "member": "Diplo",
        "widths": [800, 1200, 1600, 2264],
        "screens": {"visor": {"hole": "visor"}},
        "hot": [
            ("files", "Files: video list", (360, 330, 565, 497)),
            ("view", "View: preview", (375, 500, 555, 642)),
            ("opt", "Options", (345, 646, 575, 815)),
            ("up", "Previous in list", (1955, 318, 2110, 442)),
            ("left", "Seek back or previous video", (1858, 442, 1966, 596)),
            ("play", "Play in the video player", (1966, 442, 2116, 596)),
            ("right", "Seek forward or next video", (2116, 442, 2222, 600)),
            ("down", "Next in list", (1962, 596, 2122, 720)),
        ],
        "band": (60, 975),
        "keepx": (240, 2264),
    },
    "merch": {
        "src": "ape_full.png",
        "member": "Walshy Fire",
        "widths": [600, 929],
        "screens": {
            "lensL": {"over": [(86, 574), (401, 574), (426, 599), (426, 792), (409, 809), (104, 809), (86, 791)]},
            "lensR": {"over": [(553, 612), (580, 584), (826, 584), (852, 612), (852, 823), (828, 849), (579, 849), (553, 823)]},
        },
        "hot": [("cart", "Open the product", (30, 628, 96, 700))],
        "band": (522, 892),
        "keepx": (0, 929),
    },
    "tour": {
        "src": "walshy_full.png",
        "member": "Ape Drums",
        "widths": [600, 960],
        "screens": {"visor": {"hole": "visor"}},
        "hot": [
            ("prev", "Previous date", (70, 410, 132, 505)),
            ("next", "Next date", (826, 405, 890, 500)),
            ("top", "Open the tour window", (420, 0, 530, 44)),
        ],
        "band": (0, 505),
        "keepx": (0, 960),
    },
}

SS = 4  # supersampling for antialiased polygon edges


def poly_mask(size, poly, feather=1.2):
    w, h = size
    big = Image.new("L", (w * SS, h * SS), 0)
    ImageDraw.Draw(big).polygon([(x * SS, y * SS) for x, y in poly], fill=255)
    m = big.resize((w, h), Image.BOX)
    if feather:
        m = m.filter(ImageFilter.GaussianBlur(feather))
    return np.asarray(m).astype(np.float32) / 255


def smooth(e0, e1, x):
    t = np.clip((x - e0) / (e1 - e0), 0, 1)
    return t * t * (3 - 2 * t)


def scrub_below(rgb, hole, depth=30):
    """The music dome's painted seek bar and red haze spill a few px onto the forehead below the glass.
    Column by column, replace red pixels just under the hole with the first clean (green) pixel below."""
    H, W = hole.shape
    inside = hole > 0.5
    for x in range(W):
        col = np.nonzero(inside[:, x])[0]
        if not len(col):
            continue
        y0 = col.max() + 1
        y1 = min(H, y0 + depth)
        r, g = rgb[y0:y1, x, 0], rgb[y0:y1, x, 1]
        red = r > g * 0.92 + 6
        if not red.any():
            continue
        clean = np.nonzero(~red)[0]
        last = clean[clean > np.nonzero(red)[0].max()] if len(clean) else []
        src = y0 + (last[0] if len(last) else depth - 1)
        src = min(H - 1, src)
        for k in np.nonzero(red)[0]:
            rgb[y0 + k, x] = rgb[min(H - 1, src + (k % 3)), x]
    return rgb


def build(hid, spec):
    im = Image.open(os.path.join(SRC, spec["src"])).convert("RGBA")
    W, H = im.size
    a = np.asarray(im).astype(np.float32)
    rgb, alpha = a[..., :3], a[..., 3] / 255
    screens = {}
    for name, s in spec["screens"].items():
        if "hole" in s:
            poly = HOLES[hid][s["hole"]]
            hole = poly_mask((W, H), poly)
            keep = np.zeros_like(alpha)
            if spec.get("glare"):
                rgb = scrub_below(rgb.copy(), hole)
                mx, mn = rgb.max(-1), rgb.min(-1)
                sat = (mx - mn) / np.maximum(mx, 1)
                # specular streaks on the glass: bright and colourless (the LCD graphics are saturated red)
                keep = smooth(70, 190, mn) * (1 - smooth(0.16, 0.34, sat)) * 0.9
            alpha = alpha * (1 - hole) + keep * hole
            under = True
        else:
            poly = s["over"]
            under = False
        xs = [p[0] for p in poly]; ys = [p[1] for p in poly]
        x0, y0, x1, y1 = min(xs), min(ys), max(xs), max(ys)
        screens[name] = {
            "x": round(x0 / W, 5), "y": round(y0 / H, 5), "w": round((x1 - x0) / W, 5), "h": round((y1 - y0) / H, 5),
            "under": under,
            # polygon relative to the box, for clip-path and the debug outline
            "clip": [[round((x - x0) / (x1 - x0), 4), round((y - y0) / (y1 - y0), 4)] for x, y in poly],
        }
    out = np.dstack([rgb, np.clip(alpha * 255, 0, 255)]).round().astype(np.uint8)
    full = Image.fromarray(out, "RGBA")
    files = []
    for w in spec["widths"]:
        h = round(H * w / W)
        img = full if w == W else full.resize((w, h), Image.LANCZOS)
        name = f"{hid}-{w}.webp"
        img.save(os.path.join(OUT, name), "WEBP", quality=86 if w <= 1200 else 82, method=6, alpha_quality=90)
        blob = open(os.path.join(OUT, name), "rb").read()
        files.append({"w": w, "file": name, "v": hashlib.md5(blob).hexdigest()[:8], "kb": round(len(blob) / 1024)})
    # 48 px wide alpha mask for drag hit-testing (screens count as solid)
    mw = 64
    mh = round(H * mw / W)
    solid = np.asarray(im.split()[3]).astype(np.float32) / 255
    mask = Image.fromarray((solid * 255).astype(np.uint8)).resize((mw, mh), Image.BOX)
    hit = "".join("1" if v > 40 else "0" for v in np.asarray(mask).ravel())
    return {
        "member": spec["member"],
        "w": W, "h": H, "aspect": round(W / H, 5),
        "files": files,
        "screens": screens,
        "hot": [
            {"id": i, "label": l, "x": round(b[0] / W, 5), "y": round(b[1] / H, 5), "w": round((b[2] - b[0]) / W, 5), "h": round((b[3] - b[1]) / H, 5)}
            for i, l, b in spec["hot"]
        ],
        "leds": {k: [round(v[0] / W, 5), round(v[1] / H, 5)] for k, v in spec.get("leds", {}).items()},
        "band": [round(spec["band"][0] / H, 5), round(spec["band"][1] / H, 5)],
        "keepx": [round(spec["keepx"][0] / W, 5), round(spec["keepx"][1] / W, 5)],
        "hit": {"w": mw, "h": mh, "bits": hit},
    }


if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True)
    for f in os.listdir(OUT):
        if f.endswith(".webp"):
            os.remove(os.path.join(OUT, f))
    data = {hid: build(hid, spec) for hid, spec in HEADS.items()}
    with open(os.path.join(OUT, "heads.json"), "w") as f:
        json.dump(data, f, separators=(",", ":"))
    for hid, d in data.items():
        print(hid, d["w"], "x", d["h"], [(x["w"], x["kb"]) for x in d["files"]])
