"""Build the Mentat Research mark and every icon the site uses, from one drawing.

An M: two white stems (two voices) with a mint V between them.
Writes site/favicon.svg, favicon-32.png, favicon.ico, apple-touch-icon.png, icon-192.png, icon-512.png
docs/brand/ lockups (outlined, for the README), and prints the inline SVG used for the logo in site/index.html (kept in sync by hand).

    python scripts/brand.py
"""
import io
import pathlib

from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib import TTFont
from PIL import Image
from playwright.sync_api import sync_playwright

SITE = pathlib.Path(__file__).resolve().parent.parent / "site"
TEAL, MINT = "#2b6767", "#a8e6df"
FOLLOWERS = [(11.5, 15.2), (20.5, 15.2), (7, 22.4), (16, 22.4), (25, 22.4)]


def mark(rx=8, tile=True):
    """An M. The two white stems are two voices, the mint V between them is what the
    simulation finds in the gap."""
    bg = f'<rect width="32" height="32" rx="{rx}" fill="{TEAL}"/>' if tile else ""
    return (f'{bg}<rect x="7.4" y="8" width="3.6" height="16.5" fill="#fff"/>'
            f'<rect x="21" y="8" width="3.6" height="16.5" fill="#fff"/>'
            f'<path d="M11 8L16 15.2L21 8V13.2L16 20.4L11 13.2Z" fill="{MINT}"/>')


def svg(rx=8):
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32">{mark(rx)}</svg>'


def outlined(text, font_path, size, x=0.0, y=0.0, tracking=0.0):
    """The text as one SVG path, so the logo renders the same where fonts are not available."""
    f = TTFont(font_path)
    gs, cmap, hmtx = f.getGlyphSet(), f.getBestCmap(), f["hmtx"]
    k = size / f["head"].unitsPerEm
    pen, cx = SVGPathPen(gs), x
    for ch in text:
        name = cmap[ord(ch)]
        gs[name].draw(TransformPen(pen, (k, 0, 0, -k, cx, y)))
        cx += hmtx[name][0] * k + tracking
    return pen.getCommands(), cx


def lockup(ink, muted):
    """Mark, 'Mentat' in Roboto regular and 'Research' in Roboto light."""
    fonts = SITE / "fonts"
    r4, r3 = TTFont(fonts / "roboto-400.woff2"), TTFont(fonts / "roboto-300.woff2")
    r4.flavor = r3.flavor = None
    tmp = SITE.parent / "scripts" / "__r"
    tmp.mkdir(exist_ok=True)
    r4.save(tmp / "r4.ttf"); r3.save(tmp / "r3.ttf")
    p1, x1 = outlined("Mentat", tmp / "r4.ttf", 27, 43, 25.4, -0.3)
    p2, x2 = outlined("Research", tmp / "r3.ttf", 27, x1 + 7, 25.4, -0.3)
    for f in tmp.iterdir():
        f.unlink()
    tmp.rmdir()
    w = x2 + 2
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w:.0f} 32" width="{w * 2:.0f}" height="64" role="img" aria-label="Mentat Research">'
            f'<g>{mark()}</g><path fill="{ink}" d="{p1}"/><path fill="{muted}" d="{p2}"/></svg>')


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
    out = SITE.parent / "docs" / "brand"
    out.mkdir(parents=True, exist_ok=True)
    for old in ("bellwether.svg", "bellwether-dark.svg", "bellwether-mark.svg", "bellwether-research.svg", "bellwether-research-dark.svg"):
        (out / old).unlink(missing_ok=True)
    (out / "mentat-research.svg").write_text(lockup("#14262e", "#5c6b70"), encoding="utf-8")
    (out / "mentat-research-dark.svg").write_text(lockup("#ffffff", "#a4b8c2"), encoding="utf-8")
    (out / "mentat-mark.svg").write_text(svg(), encoding="utf-8")
    print("inline logo:", f'<svg class="mark" viewBox="0 0 32 32" aria-hidden="true">{mark()}</svg>')


if __name__ == "__main__":
    main()
