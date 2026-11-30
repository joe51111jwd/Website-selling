# WLZR.TV Blender tools

Run everything with the bpy 5.3 venv: `/tmp/claude-0/bpyenv/bin/python`. Renders use Cycles CPU with `threads_mode=FIXED`, `threads=2`.

## Apparel (soft goods): `apparel_art.py` + `apparel.py`

Ghost-mannequin product shots of the shirts/hoodie, rendered with Cycles CPU (2 threads, OIDN).

Re-render (from the repo root):

```sh
PYTHONDONTWRITEBYTECODE=1 /tmp/claude-0/bpyenv/bin/python wlzr/tools/blender/apparel_art.py   # prints + camo -> /tmp/claude-0/blender-cache/apparel/
PYTHONDONTWRITEBYTECODE=1 /tmp/claude-0/bpyenv/bin/python wlzr/tools/blender/apparel.py camo-globe-longsleeve          # final 1600px + webp export
PYTHONDONTWRITEBYTECODE=1 /tmp/claude-0/bpyenv/bin/python wlzr/tools/blender/apparel.py shock-tee-black --preview      # 560px look-dev render only
```

Slugs: `camo-globe-longsleeve`, `shock-tee-black`, `wlzr-tee-white`, `shock-hoodie` (hood resting behind the neck,
kangaroo pocket, rib cuffs/waistband, flat drawcords with metal aglets; rendered without the Subdivision modifier on a
denser base mesh because OpenSubdiv runs out of memory on the hood-mound topology). Output:
`wlzr/public/merch/<slug>.webp` (1600x1600, alpha) and `<slug>-sm.webp` (480x480). The manifest
fragment is `wlzr/public/merch/manifest.soft.json` (edited by hand).

How it works: each garment is a 2D front-view pattern (seam edges vs. open hem/cuff/neck edges),
triangulated with `mathutils.geometry.delaunay_2d_cdt`, then inflated by solving a Poisson equation
on the mesh (cotangent Laplacian, h=0 on seams, free on openings) and mapping sqrt(h) to depth. Front
and back panels share the seam vertices; the front neckline is cut away so the inside back neck shows,
as in real ghost-mannequin photography. Drape folds, the camo short-sleeve layer step, the kangaroo
pocket and hood roll are geometric; rib knit, stitching, armhole seams and screen-print ink (UVs in
pattern space, so prints follow the folds) are in the shader.

Art sources: the prints come from the client's logo files only (`_feedback/logos/elements/globe_1_left_white.png`
turned into a solid red disc with the linework knocked out, as on deck p6; `shock_p-09_1_white.png`;
`_feedback/mockup_extracts/wlzr_tv_logo_red.png`). The leafy "hardwoods" camo (vertical bark trunks, oak and maple leaves,
depth-darkened gaps) is generated procedurally in `apparel_art.py` (no third-party imagery). CC0 download: Poly Haven `studio_small_09` HDRI
(reflections only, cached in `/tmp/claude-0/blender-cache/ph/`). Nothing downloaded is committed.

## Hard goods + video loops: `hardgoods.py`, `embroidery_maps.py`, `video.py`, `encode_video.sh`

Shared helpers live in `common.py` (scene reset with Cycles CPU / 2 fixed threads / OIDN, studio lights,
auto-framing, a small shader-node builder, WebP export).

Hard goods (transparent 1600px PNG, then WebP via PIL; same floating-product studio look as the apparel set):

```sh
H=/tmp/claude-0/blender-cache/hg   # intermediates (globe mask, embroidery maps, PNG renders); run from the repo root
pdftocairo -png -r 450 -f 3 -l 3 -gray "wlzr/_feedback/originals/LOGOS/Copy of MAJOR_LAZER+GLOBES_Updated.pdf" $H/globes3
#   crop the clean (left) globe to a square white-on-black mask -> $H/globe_clean_mask.png
/tmp/claude-0/bpyenv/bin/python wlzr/tools/blender/embroidery_maps.py $H/globe_clean_mask.png $H/emb 2048
/tmp/claude-0/bpyenv/bin/python wlzr/tools/blender/hardgoods.py hat 1600 128 $H/hat.png        # globe-dad-hat
/tmp/claude-0/bpyenv/bin/python wlzr/tools/blender/hardgoods.py vinyl 1600 110 $H/vinyl.png    # shock-vinyl
/tmp/claude-0/bpyenv/bin/python wlzr/tools/blender/hardgoods.py cassette 1600 96 $H/cas.png    # wlzr-cassette
#   then WebP export (q88, alpha) to wlzr/public/merch/<slug>.webp + <slug>-sm.webp (480px): common.save_webp
```

- Hat: the six-panel crown is a parametric surface (superellipse dome, centre-back drift, collapsed
  unstructured front, panel puff between seams, seam grooves, soft dents/folds); stitch rows, twill,
  washed-black mottling and seam/edge fading are shader attributes (`seamd`, `along`, `edist`, ...).
  The brim is a grid swept off the crown base, curved asymmetrically, solidified with a thicker
  wrapped edge. Embroidery: `embroidery_maps.py` turns the client's clean globe into a satin-stitch
  set (distance-field puff height, stitch axis from a smoothed structure tensor, thread streaks by
  line-integral convolution of noise along that axis); the hat applies it as a displaced 3D-puff patch
  wrapped onto the front panels by arc length, with an anisotropic thread shader.
- Vinyl: two-card sleeve open on the right (art = `shock_p-04_1_white.png` on deck green #33E900),
  record with radial-anisotropic grooves, track gaps, label from the client's lockup + wordmark.
- Cassette: one-piece smoke shell (transmission, `film_transparent_glass`), label with the red WLZR.TV
  mark and a cut window, hubs, tape packs, rollers, pressure pad, screws.
- CC0 download: Poly Haven `studio_small_09` (cached in `/tmp/claude-0/blender-cache/`). scipy for the
  map script is installed outside the repo in `/tmp/claude-0/blender-cache/pylib`.

Video loops (1280x720, 24 fps, every motion periodic in the loop length so the MP4 loops seamlessly):

```sh
/tmp/claude-0/bpyenv/bin/python wlzr/tools/blender/video.py wlzr-ident still 45 16 test.png 50   # look-dev frame
SCALE=75 /tmp/claude-0/bpyenv/bin/python wlzr/tools/blender/video.py wlzr-ident anim 1 96 12 /tmp/claude-0/blender-cache/vid/ident_v2_frames
SCALE=75 /tmp/claude-0/bpyenv/bin/python wlzr/tools/blender/video.py shock-visualizer anim 1 96 12 /tmp/claude-0/blender-cache/vid/shock_frames
wlzr/tools/blender/encode_video.sh /tmp/claude-0/blender-cache/vid/ident_v2_frames wlzr-ident 48 18
wlzr/tools/blender/encode_video.sh /tmp/claude-0/blender-cache/vid/shock_frames shock-visualizer 3 18
# -> public/video/<slug>.mp4 (H.264 yuv420p, +faststart), <slug>.webm (VP9 crf 33), <slug>.webp poster
```

- `wlzr-ident` (v2, `IDENT_V=2`, the default; `IDENT_V=1` is the first black-void cut): the clean globe from
  `globes_p3.svg`, extruded and bevelled as dark chrome, swaying on a sine; a hidden "chrome card" behind the
  camera (horizon band + two verticals) and a red rim give it moving highlight streaks; green and blue laser
  fans (thin emissive cores + soft centre-weighted halo sleeves that fake haze scattering) rise from two
  sources on a wet black floor that reflects beams, globe and mark; the red WLZR.TV mark flickers on and is
  fully dark again before the loop wraps; CPU compositor fog glow, lens dispersion, vignette; grain is added
  by ffmpeg. Rendered at 75% (960x540), 12 spp, upscaled to 1280x720 in the encode.
- `shock-visualizer`: the Shock The System lockup (`shock_p-04_1_white.png`) as a displaced relief sign
  (white satin letters on a gloss black plate) in front of an acid-green LED bar wall, 120 bpm strobes,
  slow orbiting camera, glossy floor. Rendered at 75% (960x540) for CPU time and upscaled to 1280x720
  in the encode. The lockup is used as a raster relief (displaced plate) because the SVG export's clipped
  distress paths do not extrude cleanly.
- Note: Blender 5.x needs `scene.render.compositor_device = "CPU"` here (no GPU / EGL in this box).
