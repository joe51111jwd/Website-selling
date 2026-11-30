#!/usr/bin/env bash
# Encode a rendered PNG sequence into the site's loop format and export a poster.
# usage: encode_video.sh <frames_dir> <slug> <poster_frame_number> [crf]
set -euo pipefail
FR="$1"; SLUG="$2"; POSTER="$3"; CRF="${4:-20}"
OUT="$(cd "$(dirname "$0")/../.." && pwd)/public/video"
mkdir -p "$OUT"
# light temporal film grain, H.264 yuv420p, web fast start
/usr/bin/ffmpeg -y -loglevel error -framerate 24 -i "$FR/f%04d.png" \
  -vf "scale=1280:720:flags=lanczos,noise=c0s=6:c0f=t+u:c1s=2:c1f=t+u:c2s=2:c2f=t+u,format=yuv420p" \
  -c:v libx264 -preset slow -crf "$CRF" -profile:v high -pix_fmt yuv420p \
  -movflags +faststart -an "$OUT/$SLUG.mp4"
# VP9 WebM alongside (same grain/scale), as the site offers both sources
/usr/bin/ffmpeg -y -loglevel error -framerate 24 -i "$FR/f%04d.png" \
  -vf "scale=1280:720:flags=lanczos,noise=c0s=6:c0f=t+u:c1s=2:c1f=t+u:c2s=2:c2f=t+u,format=yuv420p" \
  -c:v libvpx-vp9 -b:v 0 -crf 33 -row-mt 1 -an "$OUT/$SLUG.webm"
/usr/bin/ffmpeg -y -loglevel error -i "$FR/f$(printf %04d "$POSTER").png" -vf "scale=1280:720:flags=lanczos" -c:v libwebp -quality 86 "$OUT/$SLUG.webp"
ls -la "$OUT/$SLUG.mp4" "$OUT/$SLUG.webm" "$OUT/$SLUG.webp"
