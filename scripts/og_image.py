"""Build site/og.png, the 1200x630 preview shown when the Bellwether page is shared.

It draws one real chart from site/data/facts.json: women with a mobile phone they use themselves
(NFHS-6, 2023-24), town against village, for the three states a new run starts with and the state
where the two are furthest apart. Nothing is typed in; rerun this after the data changes.

    python scripts/og_image.py
"""
import json
import pathlib

from playwright.sync_api import sync_playwright

SITE = pathlib.Path(__file__).resolve().parent.parent / "site"
MEASURE = "women_with_mobile_they_use"
DEFAULT = ["Tamil Nadu", "Maharashtra", "Uttar Pradesh"]


def rows():
    facts = json.loads((SITE / "data" / "facts.json").read_text(encoding="utf-8"))
    by = {}
    for r in facts:
        if r["measure"] == MEASURE:
            by.setdefault(r["region"], {})[r["area"]] = r["value"]
    return {n: v for n, v in by.items() if "urban" in v and "rural" in v}


def build_html():
    by = rows()
    widest = max(by, key=lambda n: abs(by[n]["urban"] - by[n]["rural"]))
    pick = DEFAULT + ([widest] if widest not in DEFAULT else [])
    lo, hi = 40, 100
    left, pw = 196, 316  # plot area inside the 540-wide panel
    def px(v):
        return (v - lo) / (hi - lo) * pw
    out = []
    for i, n in enumerate(pick):
        t, v = by[n]["urban"], by[n]["rural"]
        a, b = min(px(t), px(v)), max(px(t), px(v))
        out.append(f"""
        <div class="row" style="top:{i * 80}px">
          <div class="nm">{n}<small>{abs(t - v):.0f} points apart</small></div>
          <div class="plot">
            <i class="ln" style="left:{a:.1f}px;width:{b - a:.1f}px"></i>
            <i class="dv" style="left:{px(v) - 11:.1f}px"></i><b class="vl" style="left:{px(v) - 30:.1f}px">{v:.0f}%</b>
            <i class="dt" style="left:{px(t) - 12:.1f}px"></i><b class="tl" style="left:{px(t) - 30:.1f}px">{t:.0f}%</b>
          </div>
        </div>""")
    axis = "".join(f'<span style="left:{px(v):.1f}px">{v}%</span>' for v in range(lo, hi + 1, 10))
    fonts = (SITE / "fonts").as_uri()
    return f"""<!doctype html><meta charset="utf-8"><style>
@font-face{{font-family:R;font-weight:300;src:url({fonts}/roboto-300.woff2) format('woff2')}}
@font-face{{font-family:R;font-weight:400;src:url({fonts}/roboto-400.woff2) format('woff2')}}
*{{box-sizing:border-box;margin:0}}
body{{width:1200px;height:630px;background:#0e2029;color:#fff;font-family:R,sans-serif;font-weight:300;position:relative;overflow:hidden}}
.brand{{position:absolute;left:72px;top:64px;display:flex;align-items:center;gap:16px;font-size:36px}}
.brand svg{{width:58px;height:58px}} .brand i{{font-style:normal;font-weight:300;color:#a4b8c2;margin-left:-6px}}
h1{{position:absolute;left:72px;top:176px;width:500px;font-weight:300;font-size:56px;line-height:1.1;letter-spacing:-.5px}}
.sub{{position:absolute;left:72px;bottom:64px;width:480px;font-size:25px;line-height:1.35;color:#a4b8c2}}
.panel{{position:absolute;left:620px;top:52px;width:540px;height:526px;background:#f5f3f4;border-radius:10px;color:#202020;padding:30px 0 0 0}}
.ttl{{position:absolute;left:28px;top:26px;font-weight:400;font-size:22px;line-height:1.25;width:480px}}
.src{{position:absolute;right:28px;bottom:20px;font-size:16px;color:#5f5f63}}
.chart{{position:absolute;left:0;top:104px;width:540px}}
.row{{position:absolute;left:0;width:540px;height:80px}}
.nm{{position:absolute;left:28px;top:14px;width:140px;font-size:19px;font-weight:400;color:#275e5e;line-height:1.2}}
.nm small{{display:block;font-weight:300;font-size:15px;color:#5f5f63;margin-top:3px}}
.plot{{position:absolute;left:{left}px;top:0;width:{pw}px;height:80px}}
.ln{{position:absolute;top:28px;height:5px;border-radius:3px;background:#c9c9cf}}
.dt{{position:absolute;top:19px;width:24px;height:24px;border-radius:50%;background:#0a9a94}}
.dv{{position:absolute;top:20px;width:22px;height:22px;border-radius:4px;background:#8a4fa8}}
.tl,.vl{{position:absolute;width:60px;text-align:center;font-weight:400;font-size:17px}}
.tl{{top:-4px}} .vl{{top:46px}}
.axis{{position:absolute;left:{left}px;top:{len(pick) * 80 + 6}px;width:{pw}px;height:20px}}
.axis span{{position:absolute;transform:translateX(-50%);font-size:14px;color:#5f5f63}}
.key{{position:absolute;left:28px;top:{104 + len(pick) * 80 + 52}px;display:flex;gap:22px;font-size:16px;color:#333}}
.key i{{display:inline-block;vertical-align:-3px;margin-right:8px}}
.key .a{{width:16px;height:16px;border-radius:50%;background:#0a9a94}} .key .b{{width:15px;height:15px;border-radius:3px;background:#8a4fa8}}
</style>
<div class="brand"><svg viewBox="0 0 32 32" aria-hidden="true"><rect width="32" height="32" rx="8" fill="#2b6767"/><circle cx="11.5" cy="15.2" r="2.2" fill="#fff"/><circle cx="20.5" cy="15.2" r="2.2" fill="#fff"/><circle cx="7" cy="22.4" r="2.2" fill="#fff"/><circle cx="16" cy="22.4" r="2.2" fill="#fff"/><circle cx="25" cy="22.4" r="2.2" fill="#fff"/><circle cx="16" cy="8" r="3" fill="#a8e6df"/><circle cx="16" cy="8" r="5.3" fill="none" stroke="#a8e6df" stroke-width="1.1" opacity=".6"/></svg>Bellwether <i>Research</i></div>
<h1>Rehearse India's response before you book the media</h1>
<div class="sub">Simulated audiences for 34 states and union territories, built from public survey data.</div>
<div class="panel">
  <div class="ttl">Women with a mobile phone they use themselves: town and village in the same state</div>
  <div class="chart">{"".join(out)}<div class="axis">{axis}</div></div>
  <div class="key"><span><i class="a"></i>Town or city</span><span><i class="b"></i>Village</span></div>
  <div class="src">NFHS-6, 2023-24</div>
</div>"""


def main():
    html = build_html()
    tmp = SITE.parent / "scripts" / "__og.html"
    tmp.write_text(html, encoding="utf-8")
    try:
        with sync_playwright() as p:
            b = p.chromium.launch()
            pg = b.new_page(viewport={"width": 1200, "height": 630}, device_scale_factor=1)
            pg.goto(tmp.as_uri())
            pg.wait_for_timeout(400)
            pg.screenshot(path=str(SITE / "og.png"))
            b.close()
    finally:
        tmp.unlink(missing_ok=True)
    print("wrote", SITE / "og.png")


if __name__ == "__main__":
    main()
