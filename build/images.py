#!/usr/bin/env python3
"""Optimise ChatGPT-generated images for the site.
Put originals (PNG/JPG/WebP) in assets/img/intake/ named as in
assets/img/intake/MANIFEST.md, then run:  python build/images.py
Writes assets/img/generated/<name>-<width>.webp at 480/800/1200/1600/2000 px
(never upscaling) and prints sizes. Requires Pillow (pip install pillow).
Originals in intake/ are git-ignored; only optimised WebP files are published."""
import pathlib, sys
from PIL import Image, ImageOps
ROOT = pathlib.Path(__file__).resolve().parent.parent
SRC, OUT = ROOT / "assets/img/intake", ROOT / "assets/img/generated"
WIDTHS = [480, 800, 1200, 1600, 2000]
OUT.mkdir(parents=True, exist_ok=True)
files = [p for p in SRC.iterdir() if p.suffix.lower() in (".png", ".jpg", ".jpeg", ".webp")]
if not files: sys.exit("No images in assets/img/intake/")
for p in files:
    im = ImageOps.exif_transpose(Image.open(p)).convert("RGB")
    name = p.stem.lower().replace(" ", "-").replace("_", "-")
    for old in OUT.glob(f"{name}-*.webp"): old.unlink()
    widths = sorted({w for w in WIDTHS if w < im.width} | {im.width})  # native size kept, never upscaled
    for w in widths:
        h = round(im.height * w / im.width)
        dest = OUT / f"{name}-{w}.webp"
        im.resize((w, h), Image.LANCZOS).save(dest, "WEBP", quality=78, method=6)
        print(f"{dest.relative_to(ROOT)}  {w}x{h}  {dest.stat().st_size // 1024} KB")
print("Now run: npm run build && npm run qa")
