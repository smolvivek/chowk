/* Mentat Research site illustrations. Each one uses its own kind of drawing (heat grid, decision tree, quote cards,
   contour map, tile cartogram, funnel, gauge, line chart, flow ribbons). They carry no figures and the page
   labels them as illustrations. The hero and the "crowd" section keep the dots. */
(function () {
  "use strict";
  var NS = "http://www.w3.org/2000/svg";
  var reduced = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function mk(tag, attrs, parent, text) {
    var n = document.createElementNS(NS, tag);
    for (var k in attrs) n.setAttribute(k, attrs[k]);
    if (text != null) n.textContent = text;
    if (parent) parent.appendChild(n);
    return n;
  }
  function idx(n, i) { n.style.setProperty("--i", i); return n; }
  function box(p, x, y, w, h, rx, attrs, i) { var a = { x: x, y: y, width: w, height: h, rx: rx }; for (var k in attrs) a[k] = attrs[k]; var n = mk("rect", a, p); if (i != null) idx(n, i); return n; }
  function label(parent, x, y, t, o) { return mk("text", { x: x, y: y, "text-anchor": (o && o.a) || "middle", "class": "tx" + (o && o.m ? " mute" : "") + (o && o.k ? " " + o.k : "") }, parent, t); }
  function hash(i, seed) { var x = Math.sin(i * 127.1 + seed * 311.7) * 43758.5453; return x - Math.floor(x); }
  var C = { dot: "#19e38c", lite: "#eeece6", mute: "#7c7a75", ink: "#0a0a0a" };
  var gid = 0;

  var SCENES = {
    /* ---- why 1: a heat grid, claims against states ---- */
    why1: function (s) {
      s.setAttribute("viewBox", "0 0 520 290");
      var id = "gw" + (++gid), df = mk("defs", {}, s), g = mk("linearGradient", { id: id, x1: 0, x2: 1, y1: 0, y2: 0 }, df);
      mk("stop", { offset: 0, "stop-color": C.lite, "stop-opacity": .1 }, g); mk("stop", { offset: 1, "stop-color": C.lite, "stop-opacity": .95 }, g);
      var cols = ["KL", "TN", "MH", "UP", "WB", "AS"], xs = [110, 168, 226, 284, 342, 400], cw = 54;
      var val = [[.2, .15, .32, .44, .3, .38], [.3, .42, .18, .5, .62, .34], [.26, .4, .55, .94, .46, .3]];
      cols.forEach(function (c, k) { label(s, xs[k] + cw / 2, 24, c); });
      val.forEach(function (row, r) {
        var y = 40 + r * 62;
        label(s, 28, y + 33, "Claim " + (r + 1), { a: "start", m: 1 });
        row.forEach(function (v, k) { box(s, xs[k], y, cw, 54, 8, { fill: C.lite, "fill-opacity": (.1 + v * .85).toFixed(2), "class": "d" }, r * 6 + k); });
      });
      box(s, xs[3] - 3, 40 + 124 - 3, cw + 6, 60, 11, { fill: "none", stroke: "#fff", "stroke-width": 2.2, "class": "ln" });
      label(s, 468, 24, "+28", { m: 1 }); label(s, 468, 100, "more", { m: 1 });
      box(s, 110, 246, 344, 8, 4, { fill: "url(#" + id + ")" });
      label(s, 110, 274, "Less doubt", { a: "start", m: 1 }); label(s, 454, 274, "More doubt", { a: "end", m: 1 });
    },
    /* ---- why 2: a decision tree with an outcome bar on each branch ---- */
    why2: function (s) {
      s.setAttribute("viewBox", "0 0 520 290");
      var moves = ["Apologise", "Joke back", "Pull the ad", "Stay quiet"], len = [.3, .82, .5, .7], ys = [18, 78, 138, 198];
      box(s, 22, 112, 96, 44, 10, { fill: C.lite }, 0); label(s, 70, 139, "Your move", { k: "ink" });
      moves.forEach(function (m, k) {
        var cy = ys[k] + 20, p = mk("path", { d: "M118 134 C 170 134 162 " + cy + " 212 " + cy, fill: "none", stroke: C.dot, "stroke-width": 1.8, pathLength: 1, "class": "draw" }, s); idx(p, k);
        box(s, 212, ys[k], 112, 40, 20, { fill: "none", stroke: C.lite, "stroke-width": 1.5, "class": "d" }, 3 + k * 2); label(s, 268, cy + 4.5, m);
        box(s, 360, cy - 4, 140, 8, 4, { fill: "#2a2a28" });
        box(s, 360, cy - 4, 140 * len[k], 8, 4, { fill: k === 0 ? "#fff" : C.dot, "class": "grow" }, 6 + k);
      });
      label(s, 430, 262, "Doubt after three rounds", { m: 1 }); label(s, 190, 262, "Four moves on the same crowd", { m: 1 });
    },
    /* ---- why 3: a report, linked to the reactions that back it ---- */
    why3: function (s) {
      s.setAttribute("viewBox", "0 0 520 290");
      box(s, 28, 16, 464, 112, 10, { fill: "#f5f3f4" });
      box(s, 48, 34, 150, 9, 4.5, { fill: "#202020", opacity: .8 });
      var rows = [[48, 62, 300, "12", 150, 66], [48, 82, 270, "31", 260, 86], [48, 102, 330, "7", 372, 106]];
      rows.forEach(function (r) { box(s, r[0], r[1], r[2] - 60, 6, 3, { fill: "#c9c5c5" }); });
      var cx = [28, 187, 346], kx = [rows[0], rows[1], rows[2]];
      kx.forEach(function (r, k) {
        var chipX = r[4] + 14, chipY = r[5], tx = cx[k] + 73.5;
        var p = mk("path", { d: "M" + chipX + " " + (chipY + 9) + "C" + chipX + " 150 " + tx + " 140 " + tx + " 166", fill: "none", stroke: C.dot, "stroke-width": 1.5, "stroke-dasharray": "3 4", "class": "ln" }, s);
        box(s, chipX - 14, chipY - 8, 28, 16, 8, { fill: C.dot }); mk("text", { x: chipX, y: chipY + 4, "text-anchor": "middle", "class": "tx ink" }, s, r[3]);
        var g = idx(mk("g", { "class": "d" }, s), 4 + k * 3);
        box(g, cx[k], 168, 147, 92, 10, { fill: "none", stroke: C.lite, "stroke-width": 1.4 });
        box(g, cx[k] + 12, 180, 28, 16, 8, { fill: C.lite }); mk("text", { x: cx[k] + 26, y: 192, "text-anchor": "middle", "class": "tx ink" }, g, r[3]);
        [[12, 208, 118], [12, 222, 96], [12, 236, 70]].forEach(function (l) { box(g, cx[k] + l[0], l[1], l[2], 6, 3, { fill: C.mute, opacity: .7 }); });
        mk("text", { x: cx[k] + 128, y: 196, "text-anchor": "middle", "class": "tx", style: "font-size:26px" }, g, "”");
      });
      label(s, 260, 280, "A reaction is a short post, with its own number", { m: 1 });
    },

    /* ---- audience strips ---- */
    aud1: function (s) {
      s.setAttribute("viewBox", "0 0 300 70");
      var rows = [["TN", [.46, .22, .32]], ["MH", [.34, .26, .4]], ["UP", [.58, .14, .28]]];
      rows.forEach(function (r, k) {
        var y = 6 + k * 21, x = 40, W = 252;
        mk("text", { x: 0, y: y + 11, "class": "kt" }, s, r[0]);
        r[1].forEach(function (f, j) { var w = W * f - 2; box(s, x, y, w, 14, 3, { "class": "k" + (j + 1) + " grow" }, k * 3 + j); x += W * f; });
      });
    },
    aud2: function (s) {
      s.setAttribute("viewBox", "0 0 300 70");
      mk("text", { x: 2, y: 52, "class": "k1", style: "font:700 54px Georgia,serif" }, s, "“");
      box(s, 44, 12, 220, 7, 3.5, { "class": "k3" }); box(s, 44, 27, 170, 7, 3.5, { "class": "k3" });
      [["12", 44], ["31", 80], ["7", 116]].forEach(function (c, k) {
        var g = idx(mk("g", { "class": "d" }, s), k * 3);
        box(g, c[1], 44, 30, 18, 9, { "class": "chip" }); mk("text", { x: c[1] + 15, y: 56.5, "text-anchor": "middle", "class": "tx chiptx" }, g, c[0]);
      });
      box(s, 160, 49, 100, 6, 3, { "class": "k3" });
    },
    aud3: function (s) {
      s.setAttribute("viewBox", "0 0 300 70");
      var b = [[6, 4, 128, 18, "k3", 0], [158, 26, 136, 18, "k1", 1], [6, 48, 92, 16, "k3", 2]];
      b.forEach(function (q) {
        var g = idx(mk("g", { "class": "d" }, s), q[5] * 4);
        box(g, q[0], q[1], q[2], q[3], q[3] / 2, { "class": q[4] });
        box(g, q[0] + 10, q[1] + q[3] / 2 - 2.5, q[2] * .55, 5, 2.5, { "class": q[4] === "k1" ? "ib" : "ib o3" });
      });
    },

    /* ---- platform stages ---- */
    st1: function (s) {
      s.setAttribute("viewBox", "0 0 420 300");
      box(s, 24, 28, 190, 244, 8, { fill: "#f5f3f4" });
      for (var i = 0; i < 9; i++) box(s, 42, 52 + i * 22, i % 3 === 2 ? 100 : 154, 7, 3.5, { fill: "#cfcaca" });
      var hl = [[42, 74, 96], [42, 140, 120], [42, 206, 70]];
      hl.forEach(function (h) { box(s, h[0] - 4, h[1] - 5, h[2] + 8, 17, 4, { fill: C.dot, opacity: .55 }); box(s, h[0], h[1], h[2], 7, 3.5, { fill: "#202020", opacity: .7 }); });
      var tags = ["Category", "Audience", "Rival brands", "Claims", "Sore points"], ty = [44, 90, 136, 182, 228];
      tags.forEach(function (t, k) {
        var g = idx(mk("g", { "class": "d" }, s), k * 6);
        box(g, 262, ty[k], 134, 30, 15, { fill: "none", stroke: C.lite, "stroke-width": 1.4 }); mk("text", { x: 329, y: ty[k] + 19.5, "text-anchor": "middle", "class": "tx" }, g, t);
      });
      [[0, 1], [1, 3], [2, 4]].forEach(function (l) {
        var h = hl[l[0]], y2 = ty[l[1]] + 15;
        mk("path", { d: "M" + (h[0] + h[2] + 4) + " " + (h[1] + 3) + "C 240 " + (h[1] + 3) + " 240 " + y2 + " 262 " + y2, fill: "none", stroke: C.dot, "stroke-width": 1.6, "class": "ln" }, s);
      });
    },
    /* tension map: contour lines around three pressure points */
    st2: function (s) {
      s.setAttribute("viewBox", "0 0 420 300");
      var peaks = [[92, 112, 50, "Rival", C.lite, 0.4], [214, 156, 62, "Claim", C.dot, 1.9], [334, 108, 48, "Weak point", C.mute, 3.3]];
      peaks.forEach(function (p, k) {
        for (var ring = 5; ring >= 1; ring--) {
          var R = p[2] * ring / 5, d = "";
          for (var a = 0; a <= 72; a++) { var th = a / 72 * 6.2832, rr = R * (1 + .1 * Math.sin(3 * th + p[5]) + .05 * Math.sin(5 * th + p[5] * 2)); d += (a ? "L" : "M") + (p[0] + rr * Math.cos(th)).toFixed(1) + " " + (p[1] + rr * 1.0 * Math.sin(th)).toFixed(1); }
          var n = mk("path", { d: d + "Z", fill: p[4], "fill-opacity": ring === 1 ? .55 : 0, stroke: p[4], "stroke-width": ring === 5 ? 1.3 : 1.1, "stroke-opacity": .35 + (5 - ring) * .13, "class": "d" }, s); idx(n, k * 8 + (5 - ring) * 2);
        }
        label(s, p[0], p[1] + p[2] + 26, p[3]);
      });
      label(s, 210, 284, "Where rivals, claims and weak points press on each other", { m: 1 });
    },
    /* build the crowd: one simulated person, each fact tagged with where it came from */
    st3: function (s) {
      s.setAttribute("viewBox", "0 0 420 300");
      var pills = [["Kerala", 20, 66, 1], ["Punjab", 94, 66, 0], ["Assam", 168, 62, 0], ["Odisha", 238, 66, 0], ["+30 more", 312, 88, 0]];
      pills.forEach(function (p, k) {
        var g = idx(mk("g", { "class": "d" }, s), k * 2);
        box(g, p[1], 16, p[2], 28, 14, { fill: p[3] ? C.lite : "none", stroke: C.lite, "stroke-width": 1.3 });
        mk("text", { x: p[1] + p[2] / 2, y: 34.5, "text-anchor": "middle", "class": "tx" + (p[3] ? " ink" : "") }, g, p[0]);
      });
      var card = idx(mk("g", { "class": "d" }, s), 8);
      box(card, 20, 58, 380, 222, 12, { fill: "#f5f3f4" });
      mk("text", { x: 38, y: 86, "class": "tx ink b" }, card, "One simulated person");
      mk("text", { x: 382, y: 86, "text-anchor": "end", "class": "tx ink", style: "opacity:.6" }, card, "Kerala");
      var facts = [["Lives in a town or city", "published figure", 1], ["Has used the internet", "published figure", 1], ["Has a mobile phone of their own", "published figure", 1], ["Main language", "assumed", 0]];
      facts.forEach(function (f, k) {
        var y = 108 + k * 40, fg = idx(mk("g", { "class": "d" }, s), 12 + k * 4);
        mk("path", { d: "M38 " + (y - 6) + "H382", stroke: "#d9d4d4" }, fg);
        mk("text", { x: 38, y: y + 17, "class": "tx ink" }, fg, f[0]);
        box(fg, 262, y + 2, 120, 22, 11, { fill: f[2] ? C.dot : "none", stroke: f[2] ? "none" : "#8f8a8a", "stroke-width": 1.2 });
        mk("text", { x: 322, y: y + 17, "text-anchor": "middle", "class": "tx ink", style: "font-size:11.5px" }, fg, f[1]);
      });
    },
    st4: function (s) {
      s.setAttribute("viewBox", "0 0 420 300");
      [0, 1, 2].forEach(function (k) {
        var y = 26 + k * 66, g = idx(mk("g", { "class": "d" }, s), k * 8);
        box(g, 28, y, 364, 56, 8, { fill: "#f5f3f4" });
        box(g, 42, y + 14, 28, 28, 8, { fill: [C.dot, C.mute, C.dot][k] });
        box(g, 82, y + 15, 190 - k * 20, 7, 3.5, { fill: "#cfcaca" }); box(g, 82, y + 31, 130 + k * 20, 7, 3.5, { fill: "#cfcaca" });
        [0, 1, 2].forEach(function (a) { box(g, 304 + a * 26 - 6, y + 22, 12, 12, 3, { fill: a === k ? C.dot : "none", stroke: a === k ? C.dot : "#b3aeae", "stroke-width": 1.6 }); });
      });
      box(s, 28, 246, 364, 6, 3, { fill: "#2a2a28" });
      box(s, 28, 246, 92, 6, 3, { fill: C.dot, "class": "grow" }, 4);
      box(s, 114, 241, 12, 16, 3, { fill: C.lite });
      label(s, 28, 282, "Round 1", { a: "start", m: 1 }); label(s, 392, 282, "Up to 60", { a: "end", m: 1 });
    },
    st5: function (s) {
      s.setAttribute("viewBox", "0 0 420 300");
      var moves = ["Reply", "Post statement", "Apologise", "Joke back", "Pull the ad", "Stay quiet"];
      moves.forEach(function (m, k) {
        var x = 28 + (k % 2) * 150, y = 36 + Math.floor(k / 2) * 58, on = k === 2, g = idx(mk("g", { "class": "d" }, s), k * 5);
        box(g, x, y, 138, 40, 20, { fill: on ? C.lite : "none", stroke: C.lite, "stroke-width": 1.4 });
        mk("text", { x: x + 69, y: y + 25, "text-anchor": "middle", "class": "tx" + (on ? " ink" : "") }, g, m);
      });
      mk("path", { d: "M322 150h20m-7 -5l7 5l-7 5", fill: "none", stroke: C.mute, "stroke-width": 1.6, "stroke-linecap": "round", "stroke-linejoin": "round" }, s);
      box(s, 346, 118, 56, 64, 10, { fill: "none", stroke: C.dot, "stroke-width": 1.6 });
      label(s, 374, 147, "Next"); label(s, 374, 163, "round");
      label(s, 28, 244, "Each move is logged with what happened around it", { a: "start", m: 1 });
    },
    /* reporting: a report beside two runs, compared as columns */
    st6: function (s) {
      s.setAttribute("viewBox", "0 0 420 300");
      box(s, 28, 24, 364, 130, 10, { fill: "#f5f3f4" });
      box(s, 48, 42, 140, 9, 4.5, { fill: "#202020", opacity: .8 });
      [[48, 66, 296], [48, 84, 250], [48, 102, 276], [48, 120, 190]].forEach(function (r) { box(s, r[0], r[1], r[2] - 48, 6, 3, { fill: "#cfcaca" }); });
      [["3", 330, 64], ["9", 296, 100]].forEach(function (c) { box(s, c[1] - 14, c[2] - 8, 28, 16, 8, { fill: C.dot }); mk("text", { x: c[1], y: c[2] + 4, "text-anchor": "middle", "class": "tx ink" }, s, c[0]); });
      var runs = [[60, "Run A", [.5, .8, .6, .35, .7]], [236, "Run B", [.3, .55, .9, .5, .4]]];
      runs.forEach(function (r, k) {
        r[2].forEach(function (v, j) { var h = 74 * v, x = r[0] + j * 20; box(s, x, 252 - h, 14, h, 3, { fill: k ? "#fff" : C.dot, "class": "grow y" }, k * 5 + j); });
        mk("path", { d: "M" + (r[0] - 6) + " 254h108", stroke: C.mute, "stroke-width": 1, opacity: .6 }, s);
        label(s, r[0] + 50, 282, r[1], { m: 1 });
      });
    }
  };

  function buildScenes() {
    $$("[data-scene]").forEach(function (s) { var f = SCENES[s.getAttribute("data-scene")]; if (f) { s.classList.add("scene"); f(s); } });
    var scenes = $$(".scene");
    function show(n) { n.classList.add("in"); }
    if (reduced || !("IntersectionObserver" in window)) return scenes.forEach(show);
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { show(e.target); io.unobserve(e.target); } }); }, { threshold: 0.25 });
    scenes.forEach(function (n) { io.observe(n); });
  }

  /* ------------------------------------------------------------------ decisions: four different drawings */
  var DEC = [
    /* pre-flight: a funnel from "sees it" to "argues with it" */
    function (g) {
      var st = [["Sees the post", 440], ["Responds", 330], ["Shares it", 210], ["Argues with it", 118]], y = 24;
      st.forEach(function (q, k) {
        var w = q[1], x = 280 - w / 2, yy = y + k * 72;
        if (k) { var pw = st[k - 1][1]; mk("path", { d: "M" + (280 - pw / 2) + " " + (yy - 22) + "H" + (280 + pw / 2) + "L" + (280 + w / 2) + " " + yy + "H" + x + "Z", fill: C.lite, "fill-opacity": .14 }, g); }
        var r = box(g, x, yy, w, 50, 10, { fill: k ? C.dot : C.lite, "class": "grow c" }, k); mk("text", { x: 280, y: yy + 30, "text-anchor": "middle", "class": "tx ink b" }, g, q[0]);
      });
      box(g, 140, 332, 280, 30, 15, { fill: "none", stroke: C.lite, "stroke-width": 1.3, opacity: .8 }); label(g, 280, 352, "Compared across all 34 states and UTs");
    },
    /* claim stress-test: pressure on a claim, read on a gauge */
    function (g) {
      box(g, 150, 18, 260, 52, 12, { fill: "#f5f3f4" }); box(g, 168, 32, 150, 7, 3.5, { fill: "#cfcaca" }); box(g, 168, 48, 110, 7, 3.5, { fill: "#cfcaca" }); box(g, 346, 31, 46, 18, 9, { fill: C.dot }); mk("text", { x: 369, y: 44, "text-anchor": "middle", "class": "tx ink" }, g, "Claim");
      [[24, "Rival", "M124 114 C 150 114 160 96 172 72", C.lite], [436, "Fact-checker", "M436 114 C 410 114 400 96 388 72", "#fff"]].forEach(function (a, k) {
        box(g, a[0], 98, 100, 32, 16, { fill: "none", stroke: a[3], "stroke-width": 1.5 }); label(g, a[0] + 50, 119, a[1]);
        var p = mk("path", { d: a[2], fill: "none", stroke: a[3], "stroke-width": 1.6, "stroke-linecap": "round", pathLength: 1, "class": "draw c" }, g); idx(p, k);
      });
      mk("path", { d: "M170 340 A110 110 0 0 1 390 340", fill: "none", stroke: C.lite, "stroke-opacity": .22, "stroke-width": 26, "stroke-linecap": "round" }, g);
      var arc = mk("path", { d: "M170 340 A110 110 0 0 1 390 340", fill: "none", stroke: "#fff", "stroke-width": 26, "stroke-linecap": "round", pathLength: 1, "stroke-dasharray": ".62 1", "class": "gauge c" }, g);
      label(g, 170, 372, "Low", { a: "middle", m: 1 }); label(g, 390, 372, "High", { a: "middle", m: 1 }); label(g, 280, 322, "Doubt in the simulation", { k: "b" });
    },
    /* crisis rehearsal: doubt over rounds under three responses */
    function (g) {
      [100, 180, 260].forEach(function (y) { mk("path", { d: "M70 " + y + "H420", stroke: C.lite, "stroke-opacity": .14 }, g); });
      mk("path", { d: "M70 40V320H430", fill: "none", stroke: C.mute, "stroke-opacity": .6 }, g);
      label(g, 70, 28, "Doubt", { a: "start", m: 1 });
      ["Round 1", "Round 2", "Round 3", "Round 4"].forEach(function (r, k) { label(g, 90 + k * 110, 348, r, { m: 1 }); });
      var L = [["Apologise", "#fff", 3, [250, 180, 110, 60], ""], ["Statement", C.dot, 2.6, [250, 215, 185, 160], ""], ["Silence", C.mute, 2.4, [250, 262, 280, 285], ""]];
      L.forEach(function (l, k) {
        var d = ""; l[3].forEach(function (v, j) { d += (j ? "L" : "M") + (90 + j * 110) + " " + (340 - v); });
        var p = mk("path", { d: d.replace(/L/g, " L"), fill: "none", stroke: l[1], "stroke-width": l[2], "stroke-linecap": "round", "stroke-linejoin": "round", pathLength: 1, "class": "draw c" }, g); idx(p, k * 2);
        var ly = 340 - l[3][3]; box(g, 436, ly - 10, 114, 20, 10, { fill: "none", stroke: l[1], "stroke-width": 1.2, opacity: .9 }); label(g, 493, ly + 4, l[0]);
      });
    },
    /* competitive response: attention splits into two ribbons */
    function (g) {
      label(g, 40, 50, "The crowd", { a: "start", m: 1 });
      box(g, 40, 64, 16, 266, 5, { fill: C.lite });
      mk("path", { d: "M56 64 C 270 64 290 40 504 40 V196 C 290 196 270 214 56 214Z", fill: C.dot, "fill-opacity": .5, "class": "rib c" }, g);
      var r2 = mk("path", { d: "M56 214 C 270 214 290 236 504 236 V348 C 290 348 270 330 56 330Z", fill: "#fff", "fill-opacity": .38, "class": "rib2 c" }, g);
      box(g, 504, 40, 16, 156, 5, { fill: C.dot }); box(g, 504, 236, 16, 112, 5, { fill: "#fff" });
      label(g, 520, 28, "Your post", { a: "end" }); label(g, 520, 224, "Rival launch", { a: "end" });
      label(g, 290, 380, "Attention shifts when the rival launches", { m: 1 });
    }
  ];
  function decisions() {
    var host = $("#dec-svg"); if (!host) return;
    host.setAttribute("viewBox", "0 0 560 390");
    var btns = $$("#dec-list button"), cap = $("#dec-cap"), groups = [], mode = 0, shown = false;
    var CAPS = [
      "Campaign pre-flight: a post goes in front of the crowd, and fewer people respond at each step.",
      "Claim stress-testing: a rival and a fact-checker press on one claim, and doubt builds.",
      "Crisis rehearsal: three responses to the same event, and what each does to doubt over the rounds.",
      "Competitive response: a rival launch pulls part of the crowd's attention away from your post."
    ];
    DEC.forEach(function (f, k) { var g = mk("g", { "class": "m" }, host); f(g); groups.push(g); });
    function go(m) {
      mode = m;
      groups.forEach(function (g, k) { g.classList.toggle("on", k === m); });
      btns.forEach(function (b, k) { b.setAttribute("aria-pressed", k === m ? "true" : "false"); });
      cap.textContent = CAPS[m] + " Illustration, not results.";
      host.setAttribute("aria-label", CAPS[m]);
    }
    btns.forEach(function (b, k) {
      b.addEventListener("click", function () { go(k); });
      b.addEventListener("mouseenter", function () { if (window.matchMedia("(hover: hover)").matches && mode !== k && shown) go(k); });
    });
    go(0);
    host.classList.add("wait");
    function start() { shown = true; host.classList.remove("wait"); }
    if (reduced || !("IntersectionObserver" in window)) start();
    else new IntersectionObserver(function (es, io) { if (es[0].isIntersecting) { start(); io.disconnect(); } }, { threshold: 0.3 }).observe(host);
  }

  buildScenes();
  decisions();
})();
