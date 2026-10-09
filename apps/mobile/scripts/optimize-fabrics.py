#!/usr/bin/env python3
"""Generate responsive WebP derivatives from licensed Adobe Stock originals.

Run: python -m pip install Pillow
     python apps/mobile/scripts/optimize-fabrics.py

Originals remain unchanged. Review and commit generated derivatives, then
switch the static Metro asset map to the appropriate variants.
"""
from pathlib import Path
from PIL import Image, ImageOps

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "assets" / "fabric"
OUTPUT = SOURCE / "optimized"
SIZES = {"mobile": 480, "tablet": 960, "large": 1600}

def main():
    OUTPUT.mkdir(exist_ok=True)
    originals = sorted(SOURCE.glob("AdobeStock_*.jpeg"))
    if len(originals) != 14:
        raise SystemExit(f"Expected 14 source images, found {len(originals)}. No sources were changed.")
    for original in originals:
        with Image.open(original) as source:
            source = ImageOps.exif_transpose(source).convert("RGB")
            for label, width in SIZES.items():
                resized = source.copy()
                resized.thumbnail((width, width), Image.Resampling.LANCZOS)
                destination = OUTPUT / f"{original.stem}-{label}.webp"
                resized.save(destination, "WEBP", quality=78, method=6)
                print(f"{destination.relative_to(ROOT)}: {destination.stat().st_size // 1024} KB")
if __name__ == "__main__":
    main()
