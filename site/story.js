/* Awam story. One pinned picture on the right, six steps on the left. Scrolling changes the step, and the
   picture changes with it. Steps three and four are drawn from site/data/facts.json (NFHS-6, 2023-24):
   the figures are read at load time, never typed in, so they cannot drift from the source.
   Everything is static when the visitor asks for reduced motion; the steps still read on their own. */
(function () {
  "use strict";
  var grid = document.getElementById("story-grid");
  if (!grid) return;
  var NS = "http://www.w3.org/2000/svg";
  var reduced = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  function S(tag, attrs, text) {
    var n = document.createElementNS(NS, tag);
    Object.keys(attrs || {}).forEach(function (k) { n.setAttribute(k, attrs[k]); });
    if (text != null) n.textContent = text;
    return n;
  }
  function svgBox(host, w, h) {
    var s = S("svg", { viewBox: "0 0 " + w + " " + h, preserveAspectRatio: "xMidYMid meet", focusable: "false", "class": "sp-svg" });
    host.appendChild(s); return s;
  }
  function html(host, markup) { host.insertAdjacentHTML("beforeend", markup); }

  var DEFAULT = { "Tamil Nadu": "TN", "Maharashtra": "MH", "Uttar Pradesh": "UP" };
  var ZONES = [
    ["North", ["Jammu and Kashmir", "Ladakh", "Himachal Pradesh", "Punjab", "Haryana", "Delhi", "Rajasthan"]],
    ["Central", ["Uttar Pradesh", "Uttarakhand", "Madhya Pradesh", "Chhattisgarh"]],
    ["East", ["Bihar", "Jharkhand", "Odisha", "West Bengal"]],
    ["North-east", ["Sikkim", "Arunachal Pradesh", "Assam", "Meghalaya", "Nagaland", "Tripura", "Mizoram"]],
    ["West", ["Gujarat", "Maharashtra", "Goa", "Dadra and Nagar Haveli and Daman and Diu"]],
    ["South", ["Andhra Pradesh", "Telangana", "Karnataka", "Kerala", "Tamil Nadu", "Puducherry", "Andaman and Nicobar Islands", "Lakshadweep"]]
  ];
  var MEASURE = "women_with_mobile_they_use";

  /* ---------------------------------------------------------------- panel 0: the ad (static drawing) */
  function panelAd() {
    html(document.getElementById("sp0"),
      '<div class="ad"><span class="ad-tag">Your ad, script or statement</span>' +
      '<div class="ad-pic"><svg viewBox="0 0 120 70" aria-hidden="true" focusable="false"><path d="M0 70 L38 28 L62 52 L84 20 L120 70 Z"/><circle cx="92" cy="16" r="7"/></svg></div>' +
      '<div class="ad-lines"><i style="--w:88%"></i><i style="--w:66%"></i><i style="--w:76%"></i></div>' +
      '<span class="ad-btn"></span></div>' +
      '<p class="sp-cap">Illustration. Awam reads whatever you paste in.</p>');
  }

  /* ---------------------------------------------------------------- panel 1: 34 states in six regions, as a ruler */
  function isNarrow() { return window.matchMedia("(max-width: 900px)").matches; }
  function panelStates(names, nar) {
    var host = document.getElementById("sp1"), W = nar ? 400 : 640, H = nar ? 380 : 480, step = nar ? 9 : 14, gap = nar ? 12 : 24;
    var groups = ZONES.map(function (z) { return [z[0], z[1].filter(function (n) { return names.indexOf(n) >= 0; })]; });
    var total = 0; groups.forEach(function (g) { total += g[1].length; });
    var width = total * step + (groups.length - 1) * gap, x = (W - width) / 2, base = Math.round(H * 0.66), k = 0, hd = nar ? 120 : 170, hs = nar ? 56 : 80;
    var s = svgBox(host, W, H);
    s.appendChild(S("text", { x: W / 2, y: nar ? 40 : 54, "text-anchor": "middle", "class": "t-big" }, total + " states and union territories"));
    s.appendChild(S("text", { x: W / 2, y: nar ? 62 : 80, "text-anchor": "middle", "class": "t-sm" }, "in six regions, one tick for each"));
    groups.forEach(function (g) {
      var x0 = x;
      g[1].forEach(function (n) {
        var def = !!DEFAULT[n], h = def ? hd : hs, cx = x + step / 2;
        var r = S("rect", { x: cx - (nar ? 1.6 : 2.2), y: base - h, width: nar ? 3.2 : 4.4, height: h, rx: 1.5, "class": "tick" + (def ? " def" : "") });
        r.style.setProperty("--k", k++);
        s.appendChild(r);
        if (def) {
          var lx = Math.max(nar ? 40 : 54, Math.min(W - (nar ? 40 : 54), cx));
          s.appendChild(S("text", { x: lx, y: base - h - 10, "text-anchor": "middle", "class": "t-lab def" }, n));
        }
        x += step;
      });
      s.appendChild(S("line", { x1: x0, x2: x, y1: base + 12, y2: base + 12, "class": "zl" }));
      s.appendChild(S("text", { x: (x0 + x) / 2, y: base + 34, "text-anchor": "middle", "class": "t-sm" }, g[0]));
      x += gap;
    });
    s.appendChild(S("text", { x: W / 2, y: H - 30, "text-anchor": "middle", "class": "t-sm" }, "Highlighted: the three states a new run starts with"));
  }

  /* ---------------------------------------------------------------- panel 2: one figure, every state, town and village */
  function nice(lo, hi) { return [Math.floor(lo / 10) * 10, Math.ceil(hi / 10) * 10]; }
  function panelReach(data, nar) {
    var host = document.getElementById("sp2"), W = nar ? 400 : 640, H = nar ? 380 : 480, X0 = nar ? 26 : 40, X1 = W - X0;
    var s = svgBox(host, W, H), all = [];
    ["urban", "rural"].forEach(function (a) { data.names.forEach(function (n) { var v = data.val(n, a); if (v != null) all.push(v); }); });
    var sc = nice(Math.min.apply(null, all), Math.max.apply(null, all));
    function px(v) { return X0 + (v - sc[0]) / (sc[1] - sc[0]) * (X1 - X0); }
    if (nar) {
      s.appendChild(S("text", { x: X0, y: 24, "class": "t-big" }, "Women with a mobile phone"));
      s.appendChild(S("text", { x: X0, y: 44, "class": "t-big" }, "they use themselves"));
    } else s.appendChild(S("text", { x: X0, y: 34, "class": "t-big" }, "Women with a mobile phone they use themselves"));
    var lanes = [["urban", "Town or city", nar ? 150 : 200, "town"], ["rural", "Village", nar ? 285 : 372, "vil"]], k = 0, lv = nar ? 15 : 17;
    lanes.forEach(function (L) {
      var y = L[2];
      s.appendChild(S("text", { x: X0, y: y - (nar ? 66 : 70), "class": "t-sm" }, L[1]));
      s.appendChild(S("line", { x1: X0, x2: X1, y1: y, y2: y, "class": "lane-line" }));
      var rows = data.names.map(function (n) { var v = data.val(n, L[0]); return v == null ? null : { n: n, v: v }; }).filter(Boolean).sort(function (a, b) { return a.v - b.v; });
      var lo = rows[0], hi = rows[rows.length - 1], lab = [], below = [lo, hi].filter(function (r) { return !DEFAULT[r.n]; });
      rows.forEach(function (r) {
        var def = !!DEFAULT[r.n], t = S("rect", { x: X0 - 1.5, y: y - (def ? 20 : 12), width: 3, height: def ? 40 : 24, rx: 1.2, "class": "mk2 " + L[3] + (def ? " def" : "") });
        t.style.setProperty("--dx", (px(r.v) - X0) + "px"); t.style.setProperty("--k", k++ % 34);
        s.appendChild(t);
        if (def) lab.push(r);
      });
      lab.sort(function (a, b) { return a.v - b.v; });
      lab.forEach(function (r, i) {
        var cx = px(r.v), level = i % 3, ly = y - 32 - level * lv;
        var anchor = cx < X0 + 70 ? "start" : cx > X1 - 70 ? "end" : "middle";
        var lx = anchor === "start" ? Math.max(X0 - 8, cx - 4) : anchor === "end" ? Math.min(X1 + 8, cx + 4) : cx;
        s.appendChild(S("line", { x1: cx, x2: cx, y1: ly + 3, y2: y - 22, "class": "leader" }));
        s.appendChild(S("text", { x: lx, y: ly, "text-anchor": anchor, "class": "t-lab" + (DEFAULT[r.n] ? " def" : "") }, (DEFAULT[r.n] || r.n) + " " + r.v.toFixed(0) + "%"));
      });
      below.forEach(function (r) {
        var cx = px(r.v), ly = y + 40, anchor = cx < X0 + 70 ? "start" : cx > X1 - 70 ? "end" : "middle";
        var lx = anchor === "start" ? Math.max(X0 - 8, cx - 4) : anchor === "end" ? Math.min(X1 + 8, cx + 4) : cx;
        s.appendChild(S("line", { x1: cx, x2: cx, y1: y + 14, y2: ly - 12, "class": "leader" }));
        s.appendChild(S("text", { x: lx, y: ly, "text-anchor": anchor, "class": "t-lab" }, r.n + " " + r.v.toFixed(0) + "%"));
      });
    });
    for (var v = sc[0]; v <= sc[1]; v += 10) {
      s.appendChild(S("text", { x: px(v), y: H - 14, "text-anchor": "middle", "class": "t-axis" }, v + "%"));
    }
    return sc;
  }

  /* ---------------------------------------------------------------- panel 3: town against village, inside one state */
  function lines(s, text, x, y, cls) {
    var parts = [text];
    if (text.length > 15 && text.indexOf(" ") > 0) {
      var mid = text.length / 2, best = -1, i = -1;
      while ((i = text.indexOf(" ", i + 1)) >= 0) if (best < 0 || Math.abs(i - mid) < Math.abs(best - mid)) best = i;
      parts = [text.slice(0, best), text.slice(best + 1)];
    }
    parts.forEach(function (t, j) { s.appendChild(S("text", { x: x, y: y + j * 15, "class": cls }, t)); });
    return parts.length;
  }
  function panelGap(data, pick, nar) {
    var host = document.getElementById("sp3"), W = nar ? 400 : 640, H = nar ? 380 : 480, X0 = nar ? 128 : 160, X1 = W - (nar ? 28 : 46), sc = data.sc;
    var s = svgBox(host, W, H);
    function px(v) { return X0 + (v - sc[0]) / (sc[1] - sc[0]) * (X1 - X0); }
    s.appendChild(S("text", { x: nar ? 14 : 20, y: nar ? 30 : 38, "class": "t-big" }, "Town and village, same state"));
    var y0 = nar ? 100 : 130, dy = nar ? 62 : 80;
    pick.forEach(function (n, i) {
      var y = y0 + i * dy, t = data.val(n, "urban"), v = data.val(n, "rural"), lx = nar ? 14 : 20;
      var nl = lines(s, n, lx, y - 6, "t-lab" + (DEFAULT[n] ? " def" : ""));
      s.appendChild(S("text", { x: lx, y: y - 6 + nl * 15 + 2, "class": "t-sm" }, Math.abs(t - v).toFixed(0) + " points apart"));
      var a = Math.min(px(t), px(v)), b = Math.max(px(t), px(v));
      var ln = S("rect", { x: a, y: y - 2, width: Math.max(2, b - a), height: 4, rx: 2, "class": "dumb-line" });
      ln.style.setProperty("--i", i); s.appendChild(ln);
      var c = S("circle", { cx: px(t), cy: y, r: 8, "class": "dm town" }), q = S("rect", { x: px(v) - 7, y: y - 7, width: 14, height: 14, rx: 2, "class": "dm vil" });
      c.style.setProperty("--i", i); q.style.setProperty("--i", i); s.appendChild(c); s.appendChild(q);
      var tl = S("text", { x: px(t), y: y - 16, "text-anchor": "middle", "class": "t-val" }, t.toFixed(0) + "%");
      var vl = S("text", { x: px(v), y: y + 29, "text-anchor": "middle", "class": "t-val" }, v.toFixed(0) + "%");
      tl.style.setProperty("--i", i); vl.style.setProperty("--i", i); s.appendChild(tl); s.appendChild(vl);
    });
    var ky = H - 20, kx = nar ? 14 : 20;
    s.appendChild(S("circle", { cx: kx + 6, cy: ky - 4, r: 6, "class": "dm town static" })); s.appendChild(S("text", { x: kx + 18, y: ky, "class": "t-sm" }, "Town or city"));
    s.appendChild(S("rect", { x: kx + 124, y: ky - 10, width: 12, height: 12, rx: 2, "class": "dm vil static" })); s.appendChild(S("text", { x: kx + 142, y: ky, "class": "t-sm" }, "Village"));
  }

  /* ---------------------------------------------------------------- panel 4: a few rounds of reaction (drawing) */
  function panelThread() {
    html(document.getElementById("sp4"),
      '<div class="thread">' +
      '<div class="post"><span class="av brand"></span><div><b>Brand post</b><i style="--w:92%"></i><i style="--w:64%"></i></div></div>' +
      '<div class="rnd"><span>Round 1</span></div>' +
      rep("MH", "Shares it", 58, 0) + rep("UP", "Doubts a claim", 82, 1) +
      '<div class="rnd"><span>Round 2</span></div>' +
      rep("TN", "Jokes about it", 46, 2) + rep("UP", "Replies to the doubt", 70, 3) +
      '<div class="rnd"><span>Round 3, after the brand answers</span></div>' +
      rep("MH", "Asks a question", 64, 4) +
      '</div><p class="sp-cap">Illustration. No real person said any of this.</p>');
    function rep(code, kind, w, i) {
      return '<div class="rep" style="--i:' + i + '"><span class="av"></span><span class="chip">' + code + '</span><span class="kind">' + kind + '</span><i style="--w:' + w + '%"></i></div>';
    }
  }

  /* ---------------------------------------------------------------- panel 5: a report answer that cites reactions (drawing) */
  function panelReport() {
    html(document.getElementById("sp5"),
      '<div class="report"><div class="q"><span>Ask the report</span>Why did Uttar Pradesh turn doubtful?</div>' +
      '<div class="ans"><i style="--w:96%"></i><i style="--w:88%"></i><i style="--w:54%"></i>' +
      '<p class="cites"><span style="--i:0">12</span><span style="--i:1">31</span><span style="--i:2">47</span><em>Numbered reactions behind the answer</em></p></div>' +
      '<div class="rows"><div><b>Tamil Nadu</b><span class="bar"><i style="--a:52%;--b:30%"></i></span></div>' +
      '<div><b>Maharashtra</b><span class="bar"><i style="--a:44%;--b:36%"></i></span></div>' +
      '<div><b>Uttar Pradesh</b><span class="bar"><i style="--a:38%;--b:46%"></i></span></div>' +
      '<p class="rkey"><span class="k1"></span>Reacted <span class="k2"></span>Stayed silent</p></div></div>' +
      '<p class="sp-cap">Illustration, not results.</p>');
  }

  /* ---------------------------------------------------------------- scroll: which step is current */
  var steps = $$(".sstep"), panels = $$(".sp"), track = $$("#stage-track li"), stage = document.getElementById("story-stage"), cur = -1, ticking = false;
  function set(a) {
    if (a === cur) return; cur = a;
    steps.forEach(function (s, i) { s.classList.toggle("on", i === a); });
    panels.forEach(function (p, i) { p.classList.toggle("on", i === a); });
    track.forEach(function (t, i) { t.classList.toggle("on", i === a); t.classList.toggle("done", i < a); });
  }
  function line() {
    var narrow = window.matchMedia("(max-width: 900px)").matches;
    return narrow ? stage.getBoundingClientRect().bottom + 90 : window.innerHeight * 0.55;
  }
  function update() {
    ticking = false; var L = line(), a = 0;
    steps.forEach(function (s, i) { if (s.getBoundingClientRect().top < L) a = i; });
    set(a);
  }
  function onScroll() { if (!ticking) { ticking = true; requestAnimationFrame(update); } }
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll);

  /* ---------------------------------------------------------------- data */
  panelAd(); panelThread(); panelReport();
  fetch("data/facts.json").then(function (r) { if (!r.ok) throw new Error("facts"); return r.json(); }).then(function (rows) {
    var idx = {}, names = {}, src = "";
    rows.forEach(function (r) {
      if (r.measure === "urban_population_share") names[r.region] = 1;
      if (r.measure === MEASURE) { idx[r.region + "|" + r.area] = r; src = r.source_url; }
    });
    var list = Object.keys(names).filter(function (n) { return idx[n + "|urban"] && idx[n + "|rural"]; }).sort();
    var all = Object.keys(names);
    var data = { names: list, val: function (n, a) { var r = idx[n + "|" + a]; return r ? r.value : null; } };
    var narrow = null, pickList = null;
    function draw() {
      var nar = isNarrow(); if (nar === narrow) return; narrow = nar;
      ["sp1", "sp2", "sp3"].forEach(function (id) { var h = document.getElementById(id); while (h.firstChild) h.removeChild(h.firstChild); });
      panelStates(all, nar);
      data.sc = panelReach(data, nar);
      if (pickList) panelGap(data, pickList, nar);
    }
    draw();
    window.addEventListener("resize", function () { if (pickList) draw(); else draw(); });

    /* step 3 text: the spread across states, from the data */
    function ext(area) {
      var rs = list.map(function (n) { return { n: n, v: data.val(n, area) }; }).sort(function (a, b) { return a.v - b.v; });
      return [rs[0], rs[rs.length - 1]];
    }
    var tw = ext("urban"), vl = ext("rural"), p2 = document.getElementById("story-p2");
    p2.textContent += " In towns it runs from " + tw[0].v.toFixed(0) + "% in " + tw[0].n + " to " + tw[1].v.toFixed(0) + "% in " + tw[1].n +
      ". In villages it runs from " + vl[0].v.toFixed(0) + "% in " + vl[0].n + " to " + vl[1].v.toFixed(0) + "% in " + vl[1].n +
      ". An ad made for a phone screen starts with a different audience in every state. Source: ";
    var a = document.createElement("a"); a.href = src; a.rel = "noopener"; a.target = "_blank"; a.textContent = "NFHS-6 fact sheets"; p2.appendChild(a); p2.appendChild(document.createTextNode("."));

    /* step 4: the three default states, plus the state where town and village are furthest apart */
    var gaps = list.map(function (n) { return { n: n, g: Math.abs(data.val(n, "urban") - data.val(n, "rural")), c: !!((idx[n + "|urban"].caution) || (idx[n + "|rural"].caution)) }; }).sort(function (a, b) { return b.g - a.g; });
    var wide = gaps[0], pick = Object.keys(DEFAULT).filter(function (n) { return list.indexOf(n) >= 0; });
    if (pick.indexOf(wide.n) < 0) pick.push(wide.n);
    pickList = pick; narrow = null; draw();
    var gm = {}; gaps.forEach(function (x) { gm[x.n] = x.g; });
    var others = pick.filter(function (n) { return n !== wide.n; }).map(function (n) { return n + " " + gm[n].toFixed(0); });
    document.getElementById("story-p3").textContent += " The widest gap of the " + list.length + " states with both figures is in " + wide.n + ": " +
      data.val(wide.n, "urban").toFixed(0) + "% in towns against " + data.val(wide.n, "rural").toFixed(0) + "% in villages, " + wide.g.toFixed(0) + " points" + (wide.c ? " (a small sample)" : "") +
      ". Elsewhere: " + others.join(", ") + " points.";
    update();
  }).catch(function () {
    /* without the data the steps still read; the two data panels simply stay empty */
    document.getElementById("sp1").classList.add("empty"); document.getElementById("sp2").classList.add("empty"); document.getElementById("sp3").classList.add("empty");
  });
  update();
})();
