#!/usr/bin/env bash
# Rebuild public/brand/*.svg from the client's own files (true vectors, no tracing of rasters):
#   MAJOR LAZER   italic offset-shadow wordmark, logo file MAJOR_LAZER+GLOBES_Updated p1, in deck blue
#   SHOCK         SHOCK + THE SYSTEM from SHOCK_NewType_FinalLockup p4, white for the green footer
#   globe         clean globe from MAJOR_LAZER+GLOBES_Updated p3, with the deck p8 menu bars
#   WLZR.TV       the 200x81 pixel bitmap the deck itself embeds, turned into exact pixel rectangles
#   icons/labels  deck p1 pixel art, rendered at 1200 dpi and sampled back onto its native pixel grid
# Needs: pdftocairo (poppler), python3 with numpy, pillow, lxml.
# Favicon PNGs and the Open Graph image come from a running site: see icons.cjs (needs sharp + playwright).
#
# usage: tools/brand/build.sh [out dir]   (run from wlzr/; default out dir: public/brand)
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
out=${1:-public/brand}
fb=_feedback
deck="$fb/originals/MajorLazer_WLZR_Ver02_2026-10-27.pdf"
pages="$fb/logos/pages"
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
py() { python3 "$here/$@"; }

# vectors
py extract.py "$pages/globes_p1.svg" "$work/ml.svg" --sel 0 --color "#1500ff" --width 1000
py compact.py "$work/ml.svg" "$out/major-lazer.svg" --prec 2 --title "Major Lazer"
py extract.py "$pages/shock_p4.svg" "$work/shock.svg" --region 675,270,1105,450 --fill "0%, 0%, 0%" --color "#fff" --width 1000
py simplify.py "$work/shock.svg" "$out/shock.svg" --grid 2 --tol 0.3 --title "Shock The System"
py extract.py "$pages/globes_p3.svg" "$work/globe.svg" --sel 2 --color "#000" --width 100
py compact.py "$work/globe.svg" "$work/globe_c.svg" --prec 2
py prep.py globe "$work/globe_c.svg" "$out"

# pixel art
pdftocairo -svg -f 1 -l 1 "$deck" "$work/d1.svg"
py prep.py bitmap "$work/d1.svg" "$work/p1_source-10.png"
# deck p1 icon column, 1200 dpi, origin at (1095, 220) pt
pdftocairo -png -r 1200 -f 1 -l 1 -x 18250 -y 3666 -W 1916 -H 8166 -singlefile "$deck" "$work/icons_hr"
while read -r n box; do
  py grid.py "$work/icons_hr.png" "$box" "$work/ic_$n.png" --unit-range 25,90 --white-bg >/dev/null
done <<'EOF'
tour 300,100,1450,1350
video 366,2383,1533,3333
music 350,4533,1516,5483
merch 400,6800,1383,7633
EOF
while read -r n box; do
  py grid.py "$work/icons_hr.png" "$box" "$work/l_$n.png" --unit-range 20,40 --white-bg >/dev/null
done <<'EOF'
tour 416,1416,1366,1666
video 250,3533,1700,3783
music 300,5633,1516,5883
merch 300,7800,1516,8050
EOF
py prep.py snap "$work"
py pixset.py "$work" "$out"
echo "brand SVGs written to $out"
