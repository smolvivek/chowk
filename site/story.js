/* Mentat Research story. A map of India stays fixed behind the page and a camera moves over it as you scroll:
   all of India, then into Uttar Pradesh, Maharashtra and Tamil Nadu, then back out. Outlines draw on in
   dashes. Each stop is one screen tall with a card beside the map, and a tracker runs along the bottom.
   Outlines come from data/india-map.json (scripts/site_map.py). The figures come from data/facts.json
   (NFHS-6, 2023-24) and are read at load, never typed in. With reduced motion the camera jumps from stop
   to stop and nothing animates; with no script the cards still read as plain text. */
(function () {
  "use strict";
  var pin = document.getElementById("story-map");
  if (!pin) return;
  var NS = "http://www.w3.org/2000/svg";
  var reduced = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  function S(tag, attrs, text) {
    var n = document.createElementNS(NS, tag);
    Object.keys(attrs || {}).forEach(function (k) { n.setAttribute(k, attrs[k]); });
    if (text != null) n.textContent = text;
    return n;
  }
  var MEASURE = "women_with_mobile_they_use";
  var CODE = { "Andaman and Nicobar Islands": "AN", "Andhra Pradesh": "AP", "Arunachal Pradesh": "AR", "Assam": "AS", "Bihar": "BR", "Chandigarh": "CH", "Chhattisgarh": "CG", "Delhi": "DL", "Dadra and Nagar Haveli and Daman and Diu": "DD", "Goa": "GA", "Gujarat": "GJ", "Haryana": "HR", "Himachal Pradesh": "HP", "Jammu and Kashmir": "JK", "Jharkhand": "JH", "Karnataka": "KA", "Kerala": "KL", "Ladakh": "LA", "Lakshadweep": "LD", "Madhya Pradesh": "MP", "Maharashtra": "MH", "Manipur": "MN", "Meghalaya": "ML", "Mizoram": "MZ", "Nagaland": "NL", "Odisha": "OD", "Puducherry": "PY", "Punjab": "PB", "Rajasthan": "RJ", "Sikkim": "SK", "Tamil Nadu": "TN", "Telangana": "TS", "Tripura": "TR", "Uttar Pradesh": "UP", "Uttarakhand": "UK", "West Bengal": "WB" };
  /* what each stop shows: the camera target, the map's mode, which of the three chosen states is in focus */
  var STOPS = [
    { cam: "india", mode: "outline" },
    { cam: "india", mode: "pick" },
    { cam: "india", mode: "chor" },
    { cam: "slot0", mode: "focus", slot: 0 },
    { cam: "slot1", mode: "focus", slot: 1 },
    { cam: "slot2", mode: "focus", slot: 2 },
    { cam: "india", mode: "react" },
    { cam: "india", mode: "report" }
  ];
  var N = STOPS.length;

  Promise.all([fetch("data/india-map.json"), fetch("data/facts.json")].map(function (p) { return p.then(function (r) { if (!r.ok) throw new Error(r.url); return r.json(); }); }))
    .then(function (res) { start(res[0], res[1]); })
    .catch(function () { document.querySelector(".story-pin").style.display = "none"; document.querySelector(".stops").style.marginTop = "0"; });

  function start(map, facts) {
    var stops = $$(".stop"), trackLis = $$("#story-track li"), bar = document.getElementById("story-bar"), pinBox = pin.parentNode;
    var idx = {}, cNames = {}, src = "";
    facts.forEach(function (r) {
      if (r.measure === "urban_population_share") cNames[r.region] = 1;
      if (r.measure === MEASURE) { idx[r.region + "|" + r.area] = r; src = r.source_url; }
    });
    function val(n, a) { var r = idx[n + "|" + a]; return r ? r.value : null; }
    var have = Object.keys(map.states).filter(function (n) { return val(n, "urban") != null && val(n, "rural") != null; });

    /* ---- figures for the cards ---- */
    var vill = have.map(function (n) { return { n: n, v: val(n, "rural") }; }).sort(function (a, b) { return a.v - b.v; });
    var lo = vill[0], hi = vill[vill.length - 1];
    var towns = have.map(function (n) { return { n: n, v: val(n, "urban") }; }).sort(function (a, b) { return a.v - b.v; });
    var p2 = document.getElementById("story-p2");
    p2.textContent += " In villages it runs from " + lo.v.toFixed(0) + "% in " + lo.n + " to " + hi.v.toFixed(0) + "% in " + hi.n +
      "; in towns, from " + towns[0].v.toFixed(0) + "% in " + towns[0].n + " to " + towns[towns.length - 1].v.toFixed(0) + "% in " + towns[towns.length - 1].n +
      ". An ad made for a phone screen starts with a different audience in every state. Manipur and Chandigarh have no figure in this survey release. Source: ";
    var a = document.createElement("a"); a.href = src; a.rel = "noopener"; a.target = "_blank"; a.textContent = "NFHS-6 fact sheets"; p2.appendChild(a); p2.appendChild(document.createTextNode("."));
    document.getElementById("ramp-lo").textContent = lo.v.toFixed(0) + "% " + lo.n; document.getElementById("ramp-hi").textContent = hi.v.toFixed(0) + "% " + hi.n;
    var gaps = have.map(function (n) { return { n: n, g: Math.abs(val(n, "urban") - val(n, "rural")) }; }).sort(function (a, b) { return b.g - a.g; });
    function sentence(n) {
      return "In " + n + ", " + val(n, "urban").toFixed(0) + "% of women in towns use a phone of their own, against " + val(n, "rural").toFixed(0) + "% in villages: " + Math.abs(val(n, "urban") - val(n, "rural")).toFixed(0) + " points apart.";
    }
    document.getElementById("story-wide").textContent = "The widest gap of the " + have.length + " states with both figures is in " + gaps[0].n + ", " + gaps[0].g.toFixed(0) + " points.";
    var lows = 40, highs = 100;
    function mini(host, t, v) {
      var W = 360, H = 100, x0 = 14, x1 = W - 14, s = S("svg", { viewBox: "0 0 " + W + " " + H, role: "img", "aria-hidden": "true", focusable: "false" });
      function px(q) { return x0 + (q - lows) / (highs - lows) * (x1 - x0); }
      var y = 42; s.appendChild(S("line", { x1: px(Math.min(t, v)), x2: px(Math.max(t, v)), y1: y, y2: y, "class": "lane" }));
      s.appendChild(S("circle", { cx: px(t), cy: y, r: 8, "class": "dm town" })); s.appendChild(S("rect", { x: px(v) - 7, y: y - 7, width: 14, height: 14, rx: 2, "class": "dm vil" }));
      s.appendChild(S("text", { x: px(t), y: y - 16, "text-anchor": "middle", "class": "t-val" }, t.toFixed(0) + "%"));
      s.appendChild(S("text", { x: px(v), y: y + 26, "text-anchor": "middle", "class": "t-val" }, v.toFixed(0) + "%"));
      s.appendChild(S("circle", { cx: 16, cy: H - 6, r: 4.5, "class": "dm town" })); s.appendChild(S("text", { x: 26, y: H - 2, "class": "t-sm" }, "Town or city"));
      s.appendChild(S("rect", { x: 118, y: H - 11, width: 9, height: 9, rx: 1.5, "class": "dm vil" })); s.appendChild(S("text", { x: 132, y: H - 2, "class": "t-sm" }, "Village"));
      while (host.firstChild) host.removeChild(host.firstChild);
      host.appendChild(s);
    }

    /* ---- the map ---- */
    var names = Object.keys(map.states);
    var order = names.slice().sort(function (p, q) { return map.states[p].pt[0] - map.states[q].pt[0]; });
    var defs = S("defs"), pat = S("pattern", { id: "nodata", width: 46, height: 46, patternUnits: "userSpaceOnUse", patternTransform: "rotate(45)" });
    pat.appendChild(S("rect", { width: 46, height: 46, fill: "#f1f1f2" })); pat.appendChild(S("rect", { width: 9, height: 46, fill: "#d3d3d8" })); defs.appendChild(pat); pin.appendChild(defs);
    function ramp(v) {   /* one hue, light to dark */
      var t = (v - lo.v) / (hi.v - lo.v), c0 = [236, 228, 244], c1 = [91, 45, 122];
      return "rgb(" + c0.map(function (c, k) { return Math.round(c + (c1[k] - c) * (1 - t) * 0 + (c1[k] - c) * t * 0); }).join(",") + ")";
    }
    function rampColor(v) {  /* low value = light, high value = dark? the other way round: more phones = darker */
      var t = Math.max(0, Math.min(1, (v - lo.v) / (hi.v - lo.v))), c0 = [236, 228, 244], c1 = [91, 45, 122];
      return "rgb(" + c0.map(function (c, k) { return Math.round(c + (c1[k] - c) * t); }).join(",") + ")";
    }
    var gStates = S("g"), gRings = S("g"), gLabs = S("g"), paths = {}, rings = {}, labs = [];
    order.forEach(function (n, k) {
      var p = S("path", { d: map.states[n].d, pathLength: 1, "class": "st" + (have.indexOf(n) < 0 ? " none" : "") });
      p.style.setProperty("--k", k);
      if (have.indexOf(n) >= 0) p.style.setProperty("--c", rampColor(val(n, "rural")));
      gStates.appendChild(p); paths[n] = p;
    });
    var slots = [null, null, null], ringEl = [], labPlain = [], labBig = [];
    for (var q = 0; q < 3; q++) {
      ringEl[q] = S("path", { d: "M0 0", pathLength: 1, "class": "ring" }); gRings.appendChild(ringEl[q]);
      labPlain[q] = S("text", { x: 0, y: 0, "class": "lab" }); labBig[q] = S("text", { x: 0, y: 0, "class": "lab big" });
      gLabs.appendChild(labPlain[q]); gLabs.appendChild(labBig[q]);
      labs.push({ el: labPlain[q], slot: q, modes: ["pick", "react", "report"] }, { el: labBig[q], slot: q, modes: ["focus"], focusOnly: true });
    }
    [lo.n, hi.n].forEach(function (n) { var t = S("text", { x: map.states[n].pt[0], y: map.states[n].pt[1], "class": "lab" }, n); gLabs.appendChild(t); labs.push({ el: t, n: n, modes: ["chor"] }); });
    pin.appendChild(gStates); pin.appendChild(gRings); pin.appendChild(gLabs);

    /* ---- camera ---- */
    var W = 0, H = 0, kf = [], cur = null, tgt = null, raf = 0, tNow = 0, mode = "", focus = -1;
    function boxOf(n) { return map.states[n].box; }
    function indiaBox() {
      var x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
      names.forEach(function (n) { if (n === "Andaman and Nicobar Islands" || n === "Lakshadweep") return; var b = boxOf(n); x0 = Math.min(x0, b[0]); y0 = Math.min(y0, b[1]); x1 = Math.max(x1, b[0] + b[2]); y1 = Math.max(y1, b[1] + b[3]); });
      return [x0, y0, x1 - x0, y1 - y0];
    }
    function layout() {
      W = pin.clientWidth || window.innerWidth; H = pin.clientHeight || window.innerHeight;
      var narrow = W <= 900, rx0 = narrow ? 10 : W * 0.40, rx1 = W - (narrow ? 10 : 28), ry0 = 78, ry1 = narrow ? H * 0.46 : H - 92;
      var rw = rx1 - rx0, rh = ry1 - ry0, rcx = (rx0 + rx1) / 2, rcy = (ry0 + ry1) / 2;
      var ib = indiaBox();
      function fit(b, pad) { var s = Math.min(rw / (b[2] * (1 + pad)), rh / (b[3] * (1 + pad))); return { s: s, cx: b[0] + b[2] / 2, cy: b[1] + b[3] / 2 }; }
      var cams = { india: fit(ib, 0.06) };
      for (var q = 0; q < 3; q++) if (slots[q]) {
        var b = boxOf(slots[q]), cx = b[0] + b[2] / 2, cy = b[1] + b[3] / 2, bw = Math.max(b[2], 420), bh = Math.max(b[3], 420);
        cams["slot" + q] = fit([cx - bw / 2, cy - bh / 2, bw, bh], narrow ? 0.7 : 0.8);
      }
      kf = STOPS.map(function (st) { return cams[st.cam]; });
      layout.rcx = rcx; layout.rcy = rcy;
      pin.setAttribute("width", W); pin.setAttribute("height", H);
    }
    function ease(f) { var g = Math.max(0, Math.min(1, (f - 0.18) / 0.64)); return g * g * (3 - 2 * g); }
    function targetAt(t) {
      var i = Math.max(0, Math.min(N - 1, Math.floor(t))), f = t - i;
      if (i >= N - 1) return { s: kf[N - 1].s, cx: kf[N - 1].cx, cy: kf[N - 1].cy };
      var a = kf[i], b = kf[i + 1], e = ease(f);
      return { s: Math.exp(Math.log(a.s) + (Math.log(b.s) - Math.log(a.s)) * e), cx: a.cx + (b.cx - a.cx) * e, cy: a.cy + (b.cy - a.cy) * e };
    }
    function apply(c) {
      pin.setAttribute("viewBox", (c.cx - layout.rcx / c.s).toFixed(2) + " " + (c.cy - layout.rcy / c.s).toFixed(2) + " " + (W / c.s).toFixed(2) + " " + (H / c.s).toFixed(2));
      pin.style.setProperty("--px", (1 / c.s).toFixed(4));
    }
    function frame() {
      raf = 0;
      var k = reduced ? 1 : 0.14, dl = Math.abs(Math.log(tgt.s / cur.s)) + (Math.abs(tgt.cx - cur.cx) + Math.abs(tgt.cy - cur.cy)) * cur.s / 400;
      cur = { s: Math.exp(Math.log(cur.s) + (Math.log(tgt.s) - Math.log(cur.s)) * k), cx: cur.cx + (tgt.cx - cur.cx) * k, cy: cur.cy + (tgt.cy - cur.cy) * k };
      apply(cur);
      if (dl > 0.0015) raf = requestAnimationFrame(frame); else { cur = tgt; apply(cur); }
    }

    /* ---- scroll: where are we between stops ---- */
    function tFromScroll() {
      var vc = window.innerHeight / 2, t = 0;
      for (var i = 0; i < stops.length; i++) {
        var r = stops[i].getBoundingClientRect(), u = (vc - (r.top + r.height / 2)) / r.height;
        if (u >= 0) t = i + Math.min(u, 1); else break;
      }
      return Math.max(0, Math.min(N - 1, t));
    }
    function setMode(a) {
      var st = STOPS[a], fs = st.mode === "focus" ? st.slot : -1; if (st.mode === mode && fs === focus) return; mode = st.mode; focus = fs;
      pin.setAttribute("data-mode", mode);
      for (var q = 0; q < 3; q++) (function (q) {
        var r = ringEl[q], on = mode === "pick" || mode === "report" || mode === "react" || (mode === "focus" && focus === q);
        r.classList.remove("march");
        if (on) { r.classList.remove("on"); void r.getBoundingClientRect(); r.classList.add("on"); if (mode === "react") setTimeout(function () { if (mode === "react") r.classList.add("march"); }, reduced ? 0 : 1500); }
        else r.classList.remove("on");
        paths[slots[q]].classList.toggle("on", mode === "focus" && focus === q);
      })(q);
      labs.forEach(function (l) { l.el.classList.toggle("on", l.modes.indexOf(mode) >= 0 && (l.slot == null || !l.focusOnly || l.slot === focus)); });
      trackLis.forEach(function (li, i) { li.classList.toggle("on", i === a); li.classList.toggle("done", i < a); });
    }

    /* ---- the three states are the visitor's to choose ---- */
    var alpha = have.slice().sort();
    function setSlot(q, n) {
      slots[q] = n;
      Object.keys(paths).forEach(function (k) { paths[k].classList.toggle("def", slots.indexOf(k) >= 0); });
      ringEl[q].setAttribute("d", map.states[n].d);
      [labPlain[q], labBig[q]].forEach(function (t) { t.setAttribute("x", map.states[n].pt[0]); t.setAttribute("y", map.states[n].pt[1]); t.textContent = n; });
      document.getElementById("sname" + q).textContent = n;
      document.getElementById("pick" + q).value = n;
      document.getElementById("story-s" + q).textContent = sentence(n);
      mini(document.getElementById("mini-s" + q), val(n, "urban"), val(n, "rural"));
      if (trackLis[3 + q]) trackLis[3 + q].textContent = CODE[n] ? n : n;
      var chip = document.querySelector('[data-chip="' + q + '"]'); if (chip) chip.textContent = CODE[n] || n.slice(0, 2).toUpperCase();
      if (kf.length) { layout(); mode = ""; focus = -1; update(); }
    }
    function others(q) { return slots.filter(function (x, k) { return k !== q && x; }); }
    function nextFor(q) { var i = alpha.indexOf(slots[q]), t = others(q); for (var k = 1; k <= alpha.length; k++) { var c = alpha[(i + k) % alpha.length]; if (t.indexOf(c) < 0) return c; } return slots[q]; }
    var pool = alpha.slice(); /* three at random, so the tour is not about the same three states every visit */
    for (var q2 = 0; q2 < 3; q2++) { var j = Math.floor(Math.random() * pool.length); slots[q2] = pool.splice(j, 1)[0]; }
    var firstSlots = slots.slice(); slots = [null, null, null];
    for (var q3 = 0; q3 < 3; q3++) (function (q) {
      var sel = document.getElementById("pick" + q);
      alpha.forEach(function (n) { var o = document.createElement("option"); o.value = n; o.textContent = n; sel.appendChild(o); });
      sel.addEventListener("change", function () { var n = sel.value; if (others(q).indexOf(n) >= 0) { /* swap with the card that had it */ var k = slots.indexOf(n), mine = slots[q]; setSlot(k, mine); setSlot(q, n); } else setSlot(q, n); });
      document.getElementById("next" + q).addEventListener("click", function () { setSlot(q, nextFor(q)); });
    })(q3);
    var currentStopSlot = function () { return mode === "focus" ? focus : -1; };
    gStates.addEventListener("click", function (e) {
      var q = currentStopSlot(); if (q < 0) return;
      var n = Object.keys(paths).filter(function (k) { return paths[k] === e.target; })[0];
      if (n && have.indexOf(n) >= 0 && others(q).indexOf(n) < 0) setSlot(q, n);
    });
    function update() {
      var t = tFromScroll(); tNow = t;
      tgt = targetAt(reduced ? Math.round(t) : t);
      bar.style.transform = "scaleX(" + (t / (N - 1)).toFixed(4) + ")";
      setMode(Math.round(t));
      if (!raf) raf = requestAnimationFrame(frame);
    }
    var ticking = false;
    function onScroll() { if (!ticking) { ticking = true; requestAnimationFrame(function () { ticking = false; update(); }); } }
    firstSlots.forEach(function (n, q) { setSlot(q, n); });
    layout(); tgt = targetAt(0); cur = tgt; apply(cur); setMode(0);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", function () { layout(); cur = tgt = targetAt(reduced ? Math.round(tNow) : tNow); apply(cur); update(); });
    /* the outlines draw once the story is about to come into view */
    function maybeDraw() {
      if (pin.classList.contains("drawn")) return;
      if (document.querySelector(".story").getBoundingClientRect().top < window.innerHeight * 0.85) pin.classList.add("drawn");
    }
    maybeDraw(); window.addEventListener("scroll", maybeDraw, { passive: true });
    update();
  }
})();
