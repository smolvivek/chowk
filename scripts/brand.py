"""Build the Bellwether mark and every icon the site uses, from one drawing.

One mint dot with a ring leads a small crowd of white dots: the bellwether is the one the rest follow.
Writes site/favicon.svg, favicon-32.png, favicon.ico, apple-touch-icon.png, icon-192.png, icon-512.png
and prints the inline SVG used for the logo in site/index.html (kept in sync by hand).

    python scripts/brand.py
"""
import io
import pathlib

from PIL import Image
from playwright.sync_api import sync_playwright

SITE = pathlib.Path(__file__).resolve().parent.parent / "site"
TEAL, MINT = "#2b6767", "#a8e6df"
FOLLOWERS = [(11.5, 15.2), (20.5, 15.2), (7, 22.4), (16, 22.4), (25, 22.4)]


def mark(rx=8, tile=True):
    dots = "".join(f'<circle cx="{x}" cy="{y}" r="2.2" fill="#fff"/>' for x, y in FOLLOWERS)
    bg = f'<rect width="32" height="32" rx="{rx}" fill="{TEAL}"/>' if tile else ""
    return (f'{bg}{dots}<circle cx="16" cy="8" r="3" fill="{MINT}"/>'
            f'<circle cx="16" cy="8" r="5.3" fill="none" stroke="{MINT}" stroke-width="1.1" opacity=".6"/>')


def svg(rx=8):
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32">{mark(rx)}</svg>'


def main():
    (SITE / "favicon.svg").write_text(svg(), encoding="utf-8")
    sizes = {"favicon-32.png": (32, 8), "icon-192.png": (192, 8), "icon-512.png": (512, 8), "apple-touch-icon.png": (180, 0)}
    pngs = {}
    with sync_playwright() as p:
        b = p.chromium.launch()
        for name, (px, rx) in sizes.items():
            pg = b.new_page(viewport={"width": px, "height": px}, device_scale_factor=1)
            pg.set_content(f'<body style="margin:0;background:transparent">{svg(rx).replace("<svg ", f"<svg width=\"{px}\" height=\"{px}\" ")}</body>')
            data = pg.screenshot(omit_background=True, clip={"x": 0, "y": 0, "width": px, "height": px})
            (SITE / name).write_bytes(data); pngs[name] = data; pg.close()
        # the .ico carries 16, 32 and 48 px renders
        ico = []
        for px in (16, 32, 48):
            pg = b.new_page(viewport={"width": px, "height": px})
            pg.set_content(f'<body style="margin:0;background:transparent">{svg(8).replace("<svg ", f"<svg width=\"{px}\" height=\"{px}\" ")}</body>')
            ico.append(Image.open(io.BytesIO(pg.screenshot(omit_background=True, clip={"x": 0, "y": 0, "width": px, "height": px}))).convert("RGBA")); pg.close()
        b.close()
    ico[2].save(SITE / "favicon.ico", sizes=[(16, 16), (32, 32), (48, 48)], append_images=ico[:2])
    print("inline logo:", f'<svg class="mark" viewBox="0 0 32 32" aria-hidden="true">{mark()}</svg>')


if __name__ == "__main__":
    main()
