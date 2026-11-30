#!/usr/bin/env python3
"""Build the merch window's product shots from the official store (tools/merch_store.json).

For each product: download the store's cut-out photo (cached outside the repo), trim it to its visible
pixels, centre it on a square transparent canvas with an even margin, and write
  public/merch/<slug>.webp     up to 1600 px (never upscaled past the source)
  public/merch/<slug>-sm.webp  480 px (the goggles' cycling thumbnails)
and public/merch/manifest.json with the rows the site reads (see src/data.ts).

    python3 tools/merch_import.py            # from wlzr/
"""
import io
import json
import os
import sys
import urllib.request

from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
OUT = os.path.join(ROOT, "public", "merch")
CACHE = os.environ.get("MERCH_CACHE", "/tmp/wlzr-merch-cache")
MARGIN = 0.07  # empty border around the product, as a share of the square


def fetch(url: str, slug: str) -> Image.Image:
    os.makedirs(CACHE, exist_ok=True)
    path = os.path.join(CACHE, slug + ".src")
    if not os.path.exists(path):
        req = urllib.request.Request(url, headers={"User-Agent": "wlzr-merch-import"})
        with urllib.request.urlopen(req, timeout=60) as r, open(path, "wb") as f:
            f.write(r.read())
    with open(path, "rb") as f:
        return Image.open(io.BytesIO(f.read())).convert("RGBA")


def square(im: Image.Image) -> Image.Image:
    # trim to what is actually visible (ignore near-transparent fringe)
    alpha = im.getchannel("A").point(lambda a: 255 if a > 8 else 0)
    box = alpha.getbbox() or (0, 0, im.width, im.height)
    im = im.crop(box)
    side = round(max(im.size) / (1 - 2 * MARGIN))
    canvas = Image.new("RGBA", (side, side), (0, 0, 0, 0))
    canvas.alpha_composite(im, ((side - im.width) // 2, (side - im.height) // 2))
    return canvas


def save(im: Image.Image, path: str, size: int, quality: int):
    if im.width > size:
        im = im.resize((size, size), Image.LANCZOS)
    im.save(path, "WEBP", quality=quality, method=6, exact=False)


def main():
    spec = json.load(open(os.path.join(HERE, "merch_store.json")))
    os.makedirs(OUT, exist_ok=True)
    rows = []
    for p in spec["products"]:
        sq = square(fetch(p["image"], p["slug"]))
        save(sq, os.path.join(OUT, f"{p['slug']}.webp"), 1600, 86)
        save(sq, os.path.join(OUT, f"{p['slug']}-sm.webp"), 480, 82)
        row = {k: p[k] for k in ("slug", "category", "title", "detail", "url", "price")}
        if p.get("sizes"):
            row["sizes"] = p["sizes"]
        rows.append(row)
        print(f"{p['slug']:32s} {sq.width}px -> {min(sq.width, 1600)}px")
    with open(os.path.join(OUT, "manifest.json"), "w") as f:
        json.dump(rows, f, indent=2, ensure_ascii=False)
        f.write("\n")
    print(f"{len(rows)} products -> public/merch/manifest.json")


if __name__ == "__main__":
    sys.exit(main())
