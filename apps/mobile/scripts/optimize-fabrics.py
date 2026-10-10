#!/usr/bin/env python3
"""Generate responsive WebP derivatives from licensed Adobe Stock originals,
and from the Adobe Firefly garment photos listed in GARMENTS.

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
# Garment photos are shown at most ~320pt wide, so they need no large variant.
GARMENT_SIZES = {"mobile": 480, "tablet": 960}
# Firefly source file -> short output name (garment-<name>-<size>.webp).
GARMENTS = {
    "Firefly_A picture of  just a brown silk shirt with a plain tan colored background 860912.png": "silk-shirt",
    "Firefly_A picture of  just a brown wool sweater with a plain tan colored background 860912.png": "wool-sweater",
    "Firefly_A picture of  just a green velvet jacket with a plain tan colored background 860912.png": "velvet-jacket",
    "Firefly_A picture of  just a light brown Shearling Coat with a plain tan colored background 860912.png": "shearling-coat",
    "Firefly_A picture of  just a purple seude jacket with a plain tan colored background 860912.png": "suede-jacket",
    "Firefly_A picture of a Schott ox blood colored leather motorcycle jacket 860912.png": "leather-jacket",
    "Firefly_A picture of blue denim jeans and plain tan colored background 860912.png": "denim-jeans",
    "Firefly_A product photo of just a burnt orange nylon ripstop windbreaker with a hood, laid fl 860912.png": "nylon-windbreaker",
    "Firefly_A product photo of just a loose oatmeal-colored linen button-up shirt with natural so 860912.png": "linen-shirt",
    "Firefly_A product photo of just a natural undyed hemp canvas chore jacket with patch pockets, 860912.png": "hemp-chore-jacket",
    "Firefly_A product photo of just a navy blue polyester fleece zip-up jacket, laid flat and cen 860912.png": "polyester-fleece",
    "Firefly_A product photo of just a pair of thin gold titanium wire-frame eyeglasses, folded an 860912.png": "titanium-glasses",
    "Firefly_A product photo of just a pair of tortoiseshell acetate eyeglasses, folded and center 860912.png": "acetate-glasses",
    "Firefly_A product photo of just a soft heather grey cashmere V-neck sweater, laid flat and ce 860912.png": "cashmere-sweater",
    "Firefly_A product photo of just an John Varvatos light brown cow pattern calf hair leather mo 860912.png": "calf-hair-jacket",
    "Firefly_A product photo of just an Schott oxblood steerhide leather motorcycle jacket with si 860912.png": "leather-moto-jacket",
    "Firefly_A product photo of just an emerald green viscose midi dress with a fluid drape, laid  860912.png": "viscose-dress",
    "Firefly_Modal- A product photo of just a dusty rose modal jersey T-shirt with a soft drape, l 883225.png": "modal-tshirt",
    "Firefly_Lyocell- A product photo of just a sky blue lyocell button-front shirt dress with a s 883225.png": "lyocell-shirt-dress",
    "Firefly_Acrylic- A product photo of just a mustard yellow acrylic cable-knit cardigan, laid f 883225.png": "acrylic-cardigan",
    "Firefly_Gemini Flash_Elastane- A product photo of just a pair of black elastane stretch leggings, laid fla 883225.png": "elastane-leggings",
    "Firefly_Gemini Flash_ A product photo of just a crisp white cotton oxford button-down shirt, laid flat and 860912.png": "cotton-oxford-shirt",
}
# Firefly material photos, sized like the Adobe Stock ones: source -> output name.
MATERIAL_PHOTOS = {
    "Firefly_A product photo of just these 2, laid flat side-by-side and centered on a plain tan c 860912.png": "acetate-block",
    "Firefly_An extreme close-up of natural undyed hemp canvas fabric, showing its coarse, slightl 860912.png": "hemp-canvas",
    "Firefly_An extreme close-up of soft heather grey cashmere knit, showing the fine, fuzzy halo  836183.png": "cashmere-knit",
    "Firefly_An extreme close-up of soft heather grey cashmere knit, showing the fine, fuzzy halo  860912.png": "polyester-fleece",
    "Firefly_An extreme close-up of burnt orange nylon ripstop fabric, showing the raised square g 836183.png": "nylon-ripstop",
    "Firefly_An extreme close-up of emerald green viscose fabric, gently folded so the light shows 836183.png": "viscose-drape",
    "Firefly_Titanium & metal frames (in the style of your acetate photo)- A product photo of just 836183.png": "titanium-bar",
    "Firefly_Modal- An extreme close-up of dusty rose modal jersey fabric, gently rippled so the l 883225.png": "modal-jersey",
    "Firefly_Lyocell- An extreme close-up of sky blue lyocell twill fabric, showing its fine diago 883225.png": "lyocell-twill",
    "Firefly_Acrylic- An extreme close-up of mustard yellow acrylic cable knit, showing plump, sli 883225.png": "acrylic-cable-knit",
    "Firefly_Elastane- An extreme close-up of black stretch jersey fabric pulled taut, showing its 883225.png": "elastane-jersey",
}

def save_variants(source, stem, sizes):
    for label, width in sizes.items():
        resized = source.copy()
        resized.thumbnail((width, width), Image.Resampling.LANCZOS)
        destination = OUTPUT / f"{stem}-{label}.webp"
        resized.save(destination, "WEBP", quality=78, method=6)
        print(f"{destination.relative_to(ROOT)}: {destination.stat().st_size // 1024} KB")

def main():
    OUTPUT.mkdir(exist_ok=True)
    originals = sorted(SOURCE.glob("AdobeStock_*.jpeg"))
    if len(originals) != 17:
        raise SystemExit(f"Expected 17 source images, found {len(originals)}. No sources were changed.")
    for original in originals:
        with Image.open(original) as source:
            source = ImageOps.exif_transpose(source).convert("RGB")
            save_variants(source, original.stem, SIZES)
    for filename, name in MATERIAL_PHOTOS.items():
        with Image.open(SOURCE / filename) as source:
            save_variants(ImageOps.exif_transpose(source).convert("RGB"), f"material-{name}", SIZES)
    for filename, name in GARMENTS.items():
        with Image.open(SOURCE / filename) as source:
            save_variants(ImageOps.exif_transpose(source).convert("RGB"), f"garment-{name}", GARMENT_SIZES)
if __name__ == "__main__":
    main()
