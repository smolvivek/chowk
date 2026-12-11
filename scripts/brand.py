"""Build the Mentat Research mark and every icon the site uses, from one drawing.

The icon is the wordmark's m on a teal tile; the wordmark is plain Sora with the same mint/teal touch on its m.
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


def mark(rx=8, tile=True, left="#fff", right=MINT, bg=TEAL):
    """The icon is the first letter of the wordmark: a lower-case m in Sora SemiBold on a teal tile,
    with the right half in mint, the same touch the wordmark carries. No drawing, only the typeface."""
    from fontTools.pens.boundsPen import BoundsPen
    f = TTFont(pathlib.Path(__file__).resolve().parent / "fonts" / "sora-600.woff2")
    gs, name = f.getGlyphSet(), f.getBestCmap()[ord("m")]
    bp = BoundsPen(gs); gs[name].draw(bp)
    x0, y0, x1, y1 = bp.bounds
    k = 19.0 / (x1 - x0)                                  # the m is 19 of the 32 units wide
    ox, oy = 16 - (x0 + x1) / 2 * k, 16 + (y0 + y1) / 2 * k
    pen = SVGPathPen(gs); gs[name].draw(TransformPen(pen, (k, 0, 0, -k, ox, oy)))
    d = pen.getCommands()
    mid = 16
    tile_bg = f'<rect width="32" height="32" rx="{rx}" fill="{bg}"/>' if tile else ""
    return (f'{tile_bg}<defs><clipPath id="mr"><rect x="{mid}" y="0" width="16" height="32"/></clipPath></defs>'
            f'<path fill="{left}" d="{d}"/><path fill="{right}" d="{d}" clip-path="url(#mr)"/>')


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


def wordmark(ink, left, right, muted, with_research=True):
    """'mentat research' set plain in Sora Regular, one weight for both words. One touch: the second
    arch of the m is drawn in the accent colour, the same two-arch split as the symbol."""
    fonts = pathlib.Path(__file__).resolve().parent / "fonts"
    tmp = SITE.parent / "scripts" / "__r"
    tmp.mkdir(exist_ok=True)
    t = TTFont(fonts / "sora-400.woff2"); t.flavor = None; t.save(tmp / "sora-400.ttf")
    size, base = 100.0, 78.0                    # font size and baseline inside a 100 high box
    font = tmp / "sora-400.ttf"
    m, xm = outlined("m", font, size, 0, base)
    rest, x1 = outlined("entat", font, size, xm, base)
    split = 488 * size / 1000                   # middle of the m's centre stem: everything right of it is the second arch
    parts = (f'<defs><clipPath id="mt-arch"><rect x="{split:.1f}" y="0" width="{xm:.1f}" height="100"/></clipPath></defs>'
             f'<path fill="{ink}" d="{m}"/><path fill="{right}" d="{m}" clip-path="url(#mt-arch)"/>'
             f'<path fill="{ink}" d="{rest}"/>')
    end = x1
    if with_research:
        p2, x2 = outlined("research", font, size, x1 + 0.3 * size, base)
        parts += f'<path fill="{muted}" d="{p2}"/>'
        end = x2
    for f in tmp.iterdir():
        f.unlink()
    tmp.rmdir()
    return end, parts


def lockup(ink, left, right, muted, with_research=True):
    end, parts = wordmark(ink, left, right, muted, with_research)
    x_min, y_min, h = 8.4, 7.0, 74.0
    w = end + 0.5 - x_min
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{x_min} {y_min} {w:.1f} {h}" width="{w * 0.9:.0f}" height="{h * 0.9:.0f}" role="img" aria-label="Mentat Research">'
            f'{parts}</svg>')


INK, SLATE, MIST = "#0f2227", "#6b7c80", "#9fb4bb"
VARIANTS = {   # name: (ink, left arch, right arch, muted)
    "": (INK, INK, TEAL, SLATE),
    "-dark": ("#ffffff", "#ffffff", MINT, MIST),
    "-black": ("#000000", "#000000", "#000000", "#000000"),
    "-white": ("#ffffff", "#ffffff", "#ffffff", "#ffffff"),
}


def shoot(browser, html, path, w, h, scale=2, transparent=True):
    pg = browser.new_page(viewport={"width": w, "height": h}, device_scale_factor=scale)
    pg.set_content(f'<body style="margin:0;background:transparent">{html}</body>')
    pg.screenshot(path=str(path), omit_background=transparent, clip={"x": 0, "y": 0, "width": w, "height": h})
    pg.close()


def main():
    (SITE / "favicon.svg").write_text(svg(), encoding="utf-8")
    sizes = {"favicon-32.png": (32, 8), "icon-192.png": (192, 8), "icon-512.png": (512, 8), "apple-touch-icon.png": (180, 0)}
    out = SITE.parent / "docs" / "brand"
    out.mkdir(parents=True, exist_ok=True)
    for old in out.glob("*.svg"):
        old.unlink()
    img = SITE / "img"
    with sync_playwright() as p:
        b = p.chromium.launch()
        for name, (px, rx) in sizes.items():
            pg = b.new_page(viewport={"width": px, "height": px}, device_scale_factor=1)
            pg.set_content(f'<body style="margin:0;background:transparent">{svg(rx).replace("<svg ", f"<svg width=\"{px}\" height=\"{px}\" ")}</body>')
            (SITE / name).write_bytes(pg.screenshot(omit_background=True, clip={"x": 0, "y": 0, "width": px, "height": px})); pg.close()
        ico = []
        for px in (16, 32, 48):
            pg = b.new_page(viewport={"width": px, "height": px})
            pg.set_content(f'<body style="margin:0;background:transparent">{svg(8).replace("<svg ", f"<svg width=\"{px}\" height=\"{px}\" ")}</body>')
            ico.append(Image.open(io.BytesIO(pg.screenshot(omit_background=True, clip={"x": 0, "y": 0, "width": px, "height": px}))).convert("RGBA")); pg.close()
        ico[2].save(SITE / "favicon.ico", sizes=[(16, 16), (32, 32), (48, 48)], append_images=ico[:2])
        for suffix, (ink, l, r, mu) in VARIANTS.items():
            full = lockup(ink, l, r, mu)
            short = lockup(ink, l, r, mu, with_research=False)
            (out / f"mentat-research{suffix}.svg").write_text(full, encoding="utf-8")
            (out / f"mentat{suffix}.svg").write_text(short, encoding="utf-8")
            if suffix in ("", "-dark"):
                shoot(b, full, out / f"mentat-research{suffix}.png", 520, 60)
        # the tile mark: colour, black on white, and a circle crop for avatars
        (out / "mentat-icon.svg").write_text(svg(), encoding="utf-8")
        (out / "mentat-icon-mono.svg").write_text(
            f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="8" fill="#000"/>{mark(tile=False, left="#fff", right="#fff")}</svg>', encoding="utf-8")
        shoot(b, svg(8).replace("<svg ", '<svg width="1024" height="1024" '), out / "mentat-icon.png", 1024, 1024, scale=1)
        avatar = (f'<svg xmlns="http://www.w3.org/2000/svg" width="800" height="800" viewBox="0 0 32 32"><defs><clipPath id="c"><circle cx="16" cy="16" r="16"/></clipPath></defs>'
                  f'<g clip-path="url(#c)">{mark(rx=0)}</g></svg>')
        shoot(b, avatar, out / "mentat-avatar.png", 800, 800, scale=1)
        b.close()
    # the same wordmarks, served by the website
    img.mkdir(exist_ok=True)
    for name in ("mentat-research", "mentat"):
        (img / f"{name}.svg").write_text((out / f"{name}.svg").read_text(encoding="utf-8"), encoding="utf-8")
        (img / f"{name}-dark.svg").write_text((out / f"{name}-dark.svg").read_text(encoding="utf-8"), encoding="utf-8")
    # and by the app itself
    (SITE.parent / "mentat" / "web" / "logo.svg").write_text((out / "mentat-research-dark.svg").read_text(encoding="utf-8"), encoding="utf-8")


if __name__ == "__main__":
    main()
