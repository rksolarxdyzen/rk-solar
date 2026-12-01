"""One-shot: export RK Bhabhor logo variants into public/brand/."""
from __future__ import annotations

from pathlib import Path

from PIL import Image

SRC = Path(
    r"C:\Users\Celestial\.cursor\projects\d-Github-SOLAR-PROJECTS\assets"
    r"\16ef0ed9-3bcc-4438-9c46-3c1bf532fcaf-f2374719-dcef-4a00-9448-89df0d655128.jpg"
)
OUT = Path(__file__).resolve().parents[1] / "public" / "brand"


def knock_white(img: Image.Image) -> Image.Image:
    img = img.convert("RGBA")
    pixels = img.getdata()
    out = []
    for r, g, b, a in pixels:
        if r > 245 and g > 245 and b > 245:
            out.append((r, g, b, 0))
        elif r > 235 and g > 235 and b > 235:
            alpha = int(255 * (1 - (min(r, g, b) - 235) / 20))
            out.append((r, g, b, max(0, min(255, alpha))))
        else:
            out.append((r, g, b, a))
    img.putdata(out)
    return img


def trim(img: Image.Image) -> Image.Image:
    bbox = img.getbbox()
    return img.crop(bbox) if bbox else img


def make_icon(mark_sq: Image.Image, size: int, path: Path) -> None:
    pad_ratio = 0.14
    inner = int(size * (1 - 2 * pad_ratio))
    scaled = mark_sq.resize((inner, inner), Image.Resampling.LANCZOS)
    canvas = Image.new("RGBA", (size, size), (255, 255, 255, 255))
    canvas.paste(scaled, ((size - inner) // 2, (size - inner) // 2), scaled)
    canvas.save(path, "PNG", optimize=True)
    print("wrote", path, size)


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    img = knock_white(Image.open(SRC))
    cropped = trim(img)
    print("cropped", cropped.size)

    full = cropped.copy()
    if full.width > 1200:
        ratio = 1200 / full.width
        full = full.resize((1200, int(full.height * ratio)), Image.Resampling.LANCZOS)
    full.save(OUT / "logo-full.png", "PNG", optimize=True)
    full.save(OUT / "logo.png", "PNG", optimize=True)
    print("wrote logo-full/logo", full.size)

    w, h = cropped.size
    mark = trim(cropped.crop((0, 0, w, int(h * 0.58))))
    mw, mh = mark.size
    side = max(mw, mh)
    pad = int(side * 0.12)
    canvas_side = side + pad * 2
    mark_sq = Image.new("RGBA", (canvas_side, canvas_side), (0, 0, 0, 0))
    mark_sq.paste(mark, ((canvas_side - mw) // 2, (canvas_side - mh) // 2), mark)
    mark_out = mark_sq.copy()
    if mark_out.width > 512:
        mark_out = mark_out.resize((512, 512), Image.Resampling.LANCZOS)
    mark_out.save(OUT / "logo-mark.png", "PNG", optimize=True)
    print("wrote logo-mark", mark_out.size)

    make_icon(mark_sq, 192, OUT / "icon-192.png")
    make_icon(mark_sq, 512, OUT / "icon-512.png")
    make_icon(mark_sq, 180, OUT / "apple-touch-icon.png")
    make_icon(mark_sq, 48, OUT / "favicon-48.png")

    target_h = 200
    ratio = target_h / cropped.height
    nav = cropped.resize((int(cropped.width * ratio), target_h), Image.Resampling.LANCZOS)
    nav.save(OUT / "logo-horizontal.png", "PNG", optimize=True)
    print("wrote logo-horizontal", nav.size)
    print("done")


if __name__ == "__main__":
    main()
