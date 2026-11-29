"""
Renders the Loupe app icon (the same lens mark used in the in-app
sidebar) and exports every size listed in the spec's icon table.

Run with: python3 scripts/make_icons.py
Requires: Pillow (already a project dev dependency of this script only;
not a runtime dependency of the app itself).
"""
import math
from pathlib import Path
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "public" / "icons"
OUT.mkdir(parents=True, exist_ok=True)

CANVAS = 1024
VIOLET = (139, 92, 246)   # #8b5cf6
CYAN = (34, 211, 238)     # #22d3ee
PLATE = (18, 18, 25, 255)  # #121219
INK = (243, 243, 247, 255)  # #f3f3f7

RADIUS = int(CANVAS * 0.25)
STROKE = int(CANVAS * 0.04)
INSET = int(CANVAS * 0.03)


def diagonal_gradient(size, c1, c2):
    """Linear gradient from top-left (c1) to bottom-right (c2)."""
    img = Image.new("RGB", (size, size))
    px = img.load()
    for y in range(size):
        for x in range(size):
            t = (x + y) / (2 * size)
            r = round(c1[0] + (c2[0] - c1[0]) * t)
            g = round(c1[1] + (c2[1] - c1[1]) * t)
            b = round(c1[2] + (c2[2] - c1[2]) * t)
            px[x, y] = (r, g, b)
    return img


def build_master_icon() -> Image.Image:
    base = Image.new("RGBA", (CANVAS, CANVAS), (0, 0, 0, 0))

    # 1. gradient ring (the brand's violet -> cyan stroke)
    gradient = diagonal_gradient(CANVAS, VIOLET, CYAN)
    ring_mask = Image.new("L", (CANVAS, CANVAS), 0)
    ring_draw = ImageDraw.Draw(ring_mask)
    ring_draw.rounded_rectangle(
        [INSET, INSET, CANVAS - INSET, CANVAS - INSET],
        radius=RADIUS,
        outline=255,
        width=STROKE,
    )
    base.paste(gradient, (0, 0), ring_mask)

    # 2. dark plate fill, inset inside the ring
    plate_inset = INSET + STROKE // 2
    plate = Image.new("RGBA", (CANVAS, CANVAS), (0, 0, 0, 0))
    plate_draw = ImageDraw.Draw(plate)
    plate_draw.rounded_rectangle(
        [plate_inset, plate_inset, CANVAS - plate_inset, CANVAS - plate_inset],
        radius=RADIUS - STROKE // 2,
        fill=PLATE,
    )
    base.alpha_composite(plate)

    # 3. the lens mark, same proportions as the in-app sidebar SVG
    draw = ImageDraw.Draw(base)
    cx = cy = CANVAS * (230 / 512)
    radius = CANVAS * (92 / 512)
    width = int(CANVAS * (36 / 512))
    draw.ellipse([cx - radius - width / 2, cy - radius - width / 2, cx + radius + width / 2, cy + radius + width / 2], fill=INK)
    draw.ellipse([cx - radius + width / 2, cy - radius + width / 2, cx + radius - width / 2, cy + radius - width / 2], fill=PLATE)
    x1, y1 = CANVAS * (298 / 512), CANVAS * (298 / 512)
    x2, y2 = CANVAS * (378 / 512), CANVAS * (378 / 512)
    draw.line([(x1, y1), (x2, y2)], fill=INK, width=width)
    r = width / 2
    for px, py in ((x1, y1), (x2, y2)):
        draw.ellipse([px - r, py - r, px + r, py + r], fill=INK)

    return base


def export_sizes(master: Image.Image):
    sizes = {
        "icon-16.png": 16,
        "icon-32.png": 32,
        "icon-48.png": 48,
        "icon-128.png": 128,
        "icon-256.png": 256,
        "icon-512.png": 512,
        "icon-1024.png": 1024,
        "apple-touch-icon.png": 180,
        "android-chrome-192.png": 192,
        "android-chrome-512.png": 512,
    }
    for name, size in sizes.items():
        resized = master.resize((size, size), Image.LANCZOS)
        resized.save(OUT / name)

    # Maskable icon: same art, smaller so it survives an adaptive-icon crop
    maskable = Image.new("RGBA", (512, 512), (7, 7, 11, 255))
    inner = master.resize((int(512 * 0.7), int(512 * 0.7)), Image.LANCZOS)
    offset = ((512 - inner.width) // 2, (512 - inner.height) // 2)
    maskable.alpha_composite(inner, offset)
    maskable.save(OUT / "maskable-icon-512.png")

    # multi-size .ico for Windows / favicon
    ico_sizes = [16, 32, 48, 256]
    master.save(
        OUT / "icon.ico",
        sizes=[(s, s) for s in ico_sizes],
    )

    print(f"Exported {len(sizes) + 2} icon files to {OUT}")


def export_tauri_icons(master: Image.Image):
    tauri_dir = ROOT / "src-tauri" / "icons"
    tauri_dir.mkdir(parents=True, exist_ok=True)
    master.resize((32, 32), Image.LANCZOS).save(tauri_dir / "32x32.png")
    master.resize((128, 128), Image.LANCZOS).save(tauri_dir / "128x128.png")
    master.resize((256, 256), Image.LANCZOS).save(tauri_dir / "128x128@2x.png")
    master.resize((512, 512), Image.LANCZOS).save(tauri_dir / "icon.png")
    master.save(tauri_dir / "icon.ico", sizes=[(s, s) for s in (16, 32, 48, 256)])
    master.save(tauri_dir / "icon.icns")
    print(f"Exported Tauri bundle icons to {tauri_dir}")
    print(
        "Note: for pixel-perfect native icons (especially macOS .icns), "
        "run `npm run tauri icon public/icons/icon-master-1024.png` once "
        "Rust + the Tauri CLI are installed — it regenerates every size "
        "from this same master image using Apple/Microsoft's own tools."
    )


if __name__ == "__main__":
    master = build_master_icon()
    master.save(OUT / "icon-master-1024.png")
    export_sizes(master)
    export_tauri_icons(master)
