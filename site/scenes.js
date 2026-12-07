/* Awam site illustrations. Every scene is drawn from the same dot language as the hero,
   carries no invented figures, and is labelled as an illustration in the page. */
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
  function hash(i, seed) { var x = Math.sin(i * 127.1 + seed * 311.7) * 43758.5453; return x - Math.floor(x); }
  /* sunflower packing: an even, deliberate-looking cluster of n dots */
  function cluster(cx, cy, R, n) {
    var pts = [], ga = 2.399963;
    for (var i = 0; i < n; i++) { var r = R * Math.sqrt((i + .5) / n), a = i * ga; pts.push({ x: cx + r * Math.cos(a), y: cy + r * Math.sin(a), i: i }); }
    return pts;
  }
  var C = { dot: "#7cc4bf", lite: "#e3ecec", mute: "#a9bcbc", ink: "#17363a" };

  /* one cluster; doubtful(i) marks the accounts that carry a white ring */
  function drawCluster(g, pts, r, doubtful, delayBase) {
    pts.forEach(function (p, k) {
      var d = doubtful && doubtful(p.i);
      var c = mk("circle", { cx: p.x.toFixed(1), cy: p.y.toFixed(1), r: r, "class": "d" + (d ? " dbt" : "") }, g);
      c.style.setProperty("--i", (delayBase || 0) + k);
      if (d) { c.setAttribute("fill", "none"); c.setAttribute("stroke", C.lite); c.setAttribute("stroke-width", "2"); c.setAttribute("r", r + 0.5); }
      else c.setAttribute("fill", p.i % 5 === 0 ? C.lite : p.i % 7 === 0 ? C.mute : C.dot);
    });
  }
  function label(parent, x, y, t, o) { var n = mk("text", { x: x, y: y, "text-anchor": (o && o.a) || "middle", "class": "tx" + (o && o.m ? " mute" : "") }, parent, t); return n; }

  /* ------------------------------------------------------------------ section "why": three scenes */
  var SCENES = {
    why1: function (s) {
      s.setAttribute("viewBox", "0 0 520 290");
      var xs = [90, 260, 430], names = ["Tamil Nadu", "Maharashtra", "Uttar Pradesh"], dbt = [5, 9, 14];
      xs.forEach(function (x, k) {
        var pts = cluster(x, 118, 64, 52), mark = {};
        for (var q = 0, n = 0; n < dbt[k] && q < 200; q++) { var i = Math.floor(hash(q, k + 3) * 52); if (!mark[i]) { mark[i] = 1; n++; } }
        drawCluster(s, pts, 5, function (i) { return mark[i]; }, k * 18);
        label(s, x, 232, names[k]);
      });
      label(s, 260, 268, "Ringed in white: accounts that doubt a claim", { m: 1 });
    },
    why2: function (s) {
      s.setAttribute("viewBox", "0 0 520 290");
      var xs = [82, 260, 438], dbt = [16, 9, 4], names = ["Round 1", "Round 2", "Round 3"];
      var base = cluster(0, 0, 56, 44), order = base.map(function (p) { return { i: p.i, v: hash(p.i, 9) }; }).sort(function (a, b) { return a.v - b.v; }).map(function (o) { return o.i; });
      xs.forEach(function (x, k) {
        var pts = cluster(x, 112, 56, 44), set = {};
        order.slice(0, dbt[k]).forEach(function (i) { set[i] = 1; });
        drawCluster(s, pts, 4.6, function (i) { return set[i]; }, k * 14);
        label(s, x, 214, names[k]);
      });
      [[171, "Apologise"], [349, "Run on"]].forEach(function (a) {
        mk("path", { d: "M" + (a[0] - 30) + " 112h60m-8 -6l8 6l-8 6", fill: "none", stroke: C.mute, "stroke-width": 1.5, "stroke-linecap": "round", "stroke-linejoin": "round", "class": "ln" }, s);
        label(s, a[0], 92, a[1], { m: 1 });
      });
      label(s, 260, 268, "The same crowd, after each move", { m: 1 });
    },
    why3: function (s) {
      s.setAttribute("viewBox", "0 0 520 290");
      mk("rect", { x: 70, y: 22, width: 380, height: 146, rx: 10, fill: "#f5f3f4", "class": "card" }, s);
      mk("rect", { x: 92, y: 42, width: 150, height: 9, rx: 4.5, fill: "#202020", opacity: .8 }, s);
      var rows = [[92, 70, 250, [296, "12"], [330, "31"]], [92, 92, 220, [296, "7"]], [92, 114, 270, [336, "31"], [372, "4"]]];
      var chips = [];
      rows.forEach(function (r) {
        mk("rect", { x: r[0], y: r[1], width: r[2] - 90, height: 6, rx: 3, fill: "#c9c5c5" }, s);
        r.slice(3).forEach(function (c) { chips.push({ x: c[0] + 16, y: r[1] + 3, n: c[1] }); });
      });
      mk("rect", { x: 92, y: 138, width: 120, height: 6, rx: 3, fill: "#c9c5c5" }, s);
      /* the numbered reactions underneath */
      var line = [], baseY = 232, xs = [];
      for (var i = 0; i < 20; i++) xs.push(92 + i * 18.3);
      var pick = { "12": 2, "31": 9, "7": 14, "4": 18 };
      chips.forEach(function (c, k) {
        var tx = xs[pick[c.n]];
        mk("path", { d: "M" + c.x + " " + (c.y + 9) + "C" + c.x + " " + (c.y + 60) + " " + tx + " " + (baseY - 50) + " " + tx + " " + (baseY - 9), fill: "none", stroke: C.dot, "stroke-width": 1.4, "stroke-dasharray": "3 4", "class": "ln" }, s);
      });
      chips.forEach(function (c) {
        mk("rect", { x: c.x - 14, y: c.y - 8, width: 28, height: 16, rx: 8, fill: C.dot }, s);
        mk("text", { x: c.x, y: c.y + 4, "text-anchor": "middle", "class": "tx ink" }, s, c.n);
      });
      xs.forEach(function (x, i) {
        var hit = i === 2 || i === 9 || i === 14 || i === 18;
        var d = mk("circle", { cx: x.toFixed(1), cy: baseY, r: 5.5, "class": "d", fill: hit ? C.lite : C.mute }, s); d.style.setProperty("--i", i);
        if (hit) { var n = pick; }
      });
      label(s, 260, 272, "Each claim points to the numbered reactions behind it", { m: 1 });
    },

    /* ------------------------------------------------------------------ audience strip, small */
    aud1: function (s) {
      s.setAttribute("viewBox", "0 0 300 70");
      [50, 150, 250].forEach(function (x, k) { drawCluster(s, cluster(x, 35, 27, 22), 3, function (i) { return k === 2 && i % 4 === 1; }, k * 8); });
    },
    aud2: function (s) {
      s.setAttribute("viewBox", "0 0 300 70");
      mk("rect", { x: 8, y: 14, width: 150, height: 7, rx: 3.5, class: "sk" }, s);
      mk("rect", { x: 8, y: 32, width: 110, height: 7, rx: 3.5, class: "sk" }, s);
      [["12", 172], ["31", 206], ["7", 240]].forEach(function (c, k) {
        var g = mk("g", { "class": "d" }, s); g.style.setProperty("--i", k * 3);
        mk("rect", { x: c[1] - 14, y: 26, width: 28, height: 16, rx: 8, class: "chip" }, g);
        mk("text", { x: c[1], y: 38, "text-anchor": "middle", "class": "tx chiptx" }, g, c[0]);
      });
      for (var i = 0; i < 14; i++) { var d = mk("circle", { cx: 12 + i * 20, cy: 58, r: 3, "class": "d dd" }, s); d.style.setProperty("--i", i); }
    },
    aud3: function (s) {
      s.setAttribute("viewBox", "0 0 300 70");
      var src = mk("circle", { cx: 26, cy: 35, r: 7, "class": "d src" }, s);
      [10, 20, 30].forEach(function (r, k) { mk("circle", { cx: 26, cy: 35, r: r, fill: "none", "class": "ring ln", "stroke-width": 1.4, opacity: .7 - k * .18 }, s); });
      for (var i = 0; i < 34; i++) {
        var col = i % 6, row = Math.floor(i / 6), x = 86 + col * 38 + (row % 2) * 8, y = 12 + row * 12, o = hash(i, 2);
        var d = mk("circle", { cx: x, cy: y, r: 3, "class": "d dd" + (o < .3 ? " dim" : "") }, s); d.style.setProperty("--i", i);
      }
    },

    /* ------------------------------------------------------------------ platform stages */
    st1: function (s) {
      s.setAttribute("viewBox", "0 0 420 300");
      mk("rect", { x: 24, y: 28, width: 190, height: 244, rx: 8, fill: "#f5f3f4" }, s);
      for (var i = 0; i < 9; i++) mk("rect", { x: 42, y: 52 + i * 22, width: i % 3 === 2 ? 100 : 154, height: 7, rx: 3.5, fill: "#cfcaca" }, s);
      var hl = [[42, 74, 96], [42, 140, 120], [42, 206, 70]];
      hl.forEach(function (h) { mk("rect", { x: h[0] - 4, y: h[1] - 5, width: h[2] + 8, height: 17, rx: 4, fill: C.dot, opacity: .55 }, s); mk("rect", { x: h[0], y: h[1], width: h[2], height: 7, rx: 3.5, fill: "#202020", opacity: .7 }, s); });
      var tags = ["Category", "Audience", "Rival brands", "Claims", "Sore points"], ty = [44, 90, 136, 182, 228];
      tags.forEach(function (t, k) {
        var g = mk("g", { "class": "d" }, s); g.style.setProperty("--i", k * 6);
        mk("rect", { x: 262, y: ty[k], width: 134, height: 30, rx: 15, fill: "none", stroke: C.lite, "stroke-width": 1.4 }, g);
        mk("text", { x: 329, y: ty[k] + 19.5, "text-anchor": "middle", "class": "tx" }, g, t);
      });
      [[0, 1], [1, 3], [2, 4]].forEach(function (l) {
        var h = hl[l[0]], y2 = ty[l[1]] + 15;
        mk("path", { d: "M" + (h[0] + h[2] + 4) + " " + (h[1] + 3) + "C 240 " + (h[1] + 3) + " 240 " + y2 + " 262 " + y2, fill: "none", stroke: C.dot, "stroke-width": 1.6, "class": "ln" }, s);
      });
    },
    st2: function (s) {
      s.setAttribute("viewBox", "0 0 420 300");
      var R = [[70, 90], [70, 190]], Cl = [[210, 60], [210, 150], [210, 240]], W = [[350, 105], [350, 205]];
      var L = [[R[0], Cl[0]], [R[0], Cl[1]], [R[1], Cl[1]], [R[1], Cl[2]], [W[0], Cl[0]], [W[0], Cl[1]], [W[1], Cl[2]], [R[0], W[0]], [R[1], W[1]]];
      L.forEach(function (l, k) {
        var dash = k >= 7;
        mk("line", { x1: l[0][0], y1: l[0][1], x2: l[1][0], y2: l[1][1], stroke: dash ? C.mute : C.dot, "stroke-width": 1.5, "stroke-dasharray": dash ? "4 5" : "", "class": "ln", opacity: .8 }, s);
      });
      [[R, "Rival", C.lite], [Cl, "Claim", C.dot], [W, "Weak point", C.mute]].forEach(function (grp, gi) {
        grp[0].forEach(function (p, k) { var c = mk("circle", { cx: p[0], cy: p[1], r: 13, fill: grp[2], "class": "d" }, s); c.style.setProperty("--i", gi * 6 + k * 2); });
        label(s, grp[0][0][0], 282, grp[1]);
      });
    },
    st3: function (s) {
      s.setAttribute("viewBox", "0 0 420 300");
      [[84, 92], [210, 92], [336, 92]].forEach(function (c, k) { drawCluster(s, cluster(c[0], c[1], 48, 34), 4.2, null, k * 10); });
      var tip = cluster(210, 92, 48, 34)[12];
      mk("circle", { cx: tip.x, cy: tip.y, r: 9, fill: "none", stroke: C.lite, "stroke-width": 2 }, s);
      mk("path", { d: "M" + tip.x + " " + (tip.y + 10) + "V176", stroke: C.lite, "stroke-width": 1.4, fill: "none" }, s);
      mk("rect", { x: 120, y: 172, width: 180, height: 108, rx: 10, fill: "#f5f3f4" }, s);
      mk("text", { x: 138, y: 198, "class": "tx ink b" }, s, "Fact sheet");
      [140, 100].forEach(function (w, k) { mk("rect", { x: 138, y: 210 + k * 14, width: w, height: 6, rx: 3, fill: "#c9c5c5" }, s); });
      mk("circle", { cx: 143, cy: 255, r: 4, fill: C.dot }, s);
      mk("text", { x: 154, y: 259, "class": "tx ink" }, s, "Source attached");
    },
    st4: function (s) {
      s.setAttribute("viewBox", "0 0 420 300");
      [0, 1, 2].forEach(function (k) {
        var y = 26 + k * 66, g = mk("g", { "class": "d" }, s); g.style.setProperty("--i", k * 8);
        mk("rect", { x: 28, y: y, width: 364, height: 56, rx: 8, fill: "#f5f3f4" }, g);
        mk("circle", { cx: 54, cy: y + 28, r: 12, fill: [C.dot, C.mute, C.dot][k] }, g);
        mk("rect", { x: 78, y: y + 15, width: 190 - k * 20, height: 7, rx: 3.5, fill: "#cfcaca" }, g);
        mk("rect", { x: 78, y: y + 31, width: 130 + k * 20, height: 7, rx: 3.5, fill: "#cfcaca" }, g);
        [0, 1, 2].forEach(function (a) { mk("circle", { cx: 304 + a * 26, cy: y + 28, r: 6, fill: "none", stroke: a === k ? C.dot : "#b3aeae", "stroke-width": 1.6 }, g); });
      });
      mk("rect", { x: 28, y: 246, width: 364, height: 6, rx: 3, fill: "#2f5256" }, s);
      mk("rect", { x: 28, y: 246, width: 92, height: 6, rx: 3, fill: C.dot, "class": "prog" }, s);
      mk("circle", { cx: 120, cy: 249, r: 8, fill: C.lite }, s);
      label(s, 28, 282, "Round 1", { a: "start", m: 1 }); label(s, 392, 282, "Up to 60", { a: "end", m: 1 });
    },
    st5: function (s) {
      s.setAttribute("viewBox", "0 0 420 300");
      var moves = ["Reply", "Post statement", "Apologise", "Joke back", "Pull the ad", "Stay quiet"];
      moves.forEach(function (m, k) {
        var x = 28 + (k % 2) * 150, y = 36 + Math.floor(k / 2) * 58, on = k === 2, g = mk("g", { "class": "d" }, s); g.style.setProperty("--i", k * 5);
        mk("rect", { x: x, y: y, width: 138, height: 40, rx: 20, fill: on ? C.lite : "none", stroke: C.lite, "stroke-width": 1.4 }, g);
        mk("text", { x: x + 69, y: y + 25, "text-anchor": "middle", "class": "tx" + (on ? " ink" : "") }, g, m);
      });
      mk("path", { d: "M334 150h30m-8 -6l8 6l-8 6", fill: "none", stroke: C.mute, "stroke-width": 1.6, "stroke-linecap": "round", "stroke-linejoin": "round" }, s);
      mk("rect", { x: 346, y: 118, width: 56, height: 64, rx: 10, fill: "none", stroke: C.dot, "stroke-width": 1.6 }, s);
      mk("text", { x: 374, y: 147, "text-anchor": "middle", "class": "tx" }, s, "Next");
      mk("text", { x: 374, y: 163, "text-anchor": "middle", "class": "tx" }, s, "round");
      label(s, 28, 244, "Each move is logged with what happened around it", { a: "start", m: 1 });
    },
    st6: function (s) {
      s.setAttribute("viewBox", "0 0 420 300");
      mk("rect", { x: 28, y: 24, width: 364, height: 160, rx: 10, fill: "#f5f3f4" }, s);
      mk("rect", { x: 48, y: 44, width: 140, height: 9, rx: 4.5, fill: "#202020", opacity: .8 }, s);
      [[48, 70, 296], [48, 90, 250], [48, 110, 276], [48, 130, 190]].forEach(function (r) { mk("rect", { x: r[0], y: r[1], width: r[2] - 48, height: 6, rx: 3, fill: "#cfcaca" }, s); });
      [["3", 320, 66], ["9", 290, 106]].forEach(function (c) { mk("rect", { x: c[1] - 14, y: c[2] - 8, width: 28, height: 16, rx: 8, fill: C.dot }, s); mk("text", { x: c[1], y: c[2] + 4, "text-anchor": "middle", "class": "tx ink" }, s, c[0]); });
      [[62, "Run A"], [226, "Run B"]].forEach(function (a, k) {
        drawCluster(s, cluster(a[0] + 44, 236, 30, 18), 3.6, null, k * 10);
        label(s, a[0] + 44, 284, a[1], { m: 1 });
      });
      mk("path", { d: "M164 226h40m0 -8M164 242h40", stroke: C.lite, "stroke-width": 1.8, "stroke-linecap": "round", fill: "none" }, s);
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

  /* ------------------------------------------------------------------ decisions: one crowd, four rehearsals */
  function decisions() {
    var cv = $("#dec-canvas"); if (!cv) return;
    var ctx = cv.getContext("2d"), btns = $$("#dec-list button"), cap = $("#dec-cap");
    var CAPS = [
      "Campaign pre-flight: a post reaches the crowd. Some accounts respond, others scroll past.",
      "Claim stress-testing: doubt gathers around a claim, pressed by a rival and a fact-checker.",
      "Crisis rehearsal: after a statement, doubt eases round by round.",
      "Competitive response: a rival launch pulls part of the crowd away from your post."
    ];
    var W = 0, H = 0, dots = [], mode = 0, t0 = 0, raf = 0, shown = false, prevMode = -1;
    var names = ["Tamil Nadu", "Maharashtra", "Uttar Pradesh"], centers = [], labels = [];
    function build() {
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = cv.clientWidth; H = cv.clientHeight; cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      var R = Math.min(W * 0.17, H * 0.19), n = W < 420 ? 44 : 64;
      centers = [[W * 0.24, H * 0.28], [W * 0.76, H * 0.28], [W * 0.5, H * 0.74]];
      dots = [];
      centers.forEach(function (c, k) {
        cluster(c[0], c[1], R, n).forEach(function (p) { p.k = k; p.h = hash(p.i, k + 1); p.h2 = hash(p.i, k + 8); dots.push(p); });
      });
      /* source positions */
      cv._ad = { x: W * 0.5, y: H * 0.44 }; cv._rival = { x: W * 0.86, y: H * 0.54 };
      dots.forEach(function (d) { var a = cv._ad, dx = d.x - a.x, dy = d.y - a.y; d.dist = Math.sqrt(dx * dx + dy * dy); d.dr = Math.hypot(d.x - cv._rival.x, d.y - cv._rival.y); });
      var mx = Math.max.apply(null, dots.map(function (d) { return d.dist; })); dots.forEach(function (d) { d.nd = d.dist / mx; });
      /* a few rival and checker accounts per state, with the doubters near them */
      cv._rivals = [];
      centers.forEach(function (c, k) { var ring = dots.filter(function (d) { return d.k === k; }).sort(function (a, b) { return a.y - b.y; }); if (k !== 0) cv._rivals.push(ring[1]); });
    }
    function ease(x) { return 1 - Math.pow(1 - Math.min(1, Math.max(0, x)), 3); }
    function rgba(hex, a) { var n = parseInt(hex.slice(1), 16); return "rgba(" + (n >> 16) + "," + (n >> 8 & 255) + "," + (n & 255) + "," + a.toFixed(3) + ")"; }
    function draw(now) {
      raf = 0; if (!t0) t0 = now;
      var el = reduced ? 9999 : now - t0, T = Math.min(1, el / 1500);
      ctx.clearRect(0, 0, W, H);
      /* connecting lines first */
      if (mode === 1) {
        var la = ease((T - 0.3) / 0.5);
        ctx.strokeStyle = rgba(C.lite, 0.5 * la); ctx.lineWidth = 1;
        cv._rivals.forEach(function (rv) {
          dots.filter(function (d) { return d.k === rv.k && d.h < 0.34 && d !== rv; }).slice(0, 7).forEach(function (d) { ctx.beginPath(); ctx.moveTo(rv.x, rv.y); ctx.lineTo(d.x, d.y); ctx.stroke(); });
        });
      }
      dots.forEach(function (d) {
        var a = 0.38, col = C.dot, r = 5, ring = false, rr = r;
        if (mode === 0) {
          var reach = ease((T - d.nd * 0.65) / 0.25), resp = d.h < 0.62;
          a = 0.3 + (resp ? 0.65 : 0.1) * reach; col = resp ? C.dot : C.mute; if (resp && d.h < 0.18) col = C.lite;
        } else if (mode === 1) {
          var doubt = d.h < (d.k === 1 ? 0.3 : d.k === 2 ? 0.2 : 0.1), g = ease((T - 0.1 - d.h2 * 0.4) / 0.3);
          a = 0.55; if (doubt) { ring = g > 0.4; a = 0.5 + 0.45 * g; }
        } else if (mode === 2) {
          var start = d.h < 0.34, calm = ease((T - 0.15 - d.nd * 0.55) / 0.3);
          var stays = d.h2 > 0.72; ring = start && (stays || calm < 0.5); a = 0.55 + 0.35 * (start ? (stays ? 0.6 : calm) : 0.3); if (start && !stays && calm >= 0.5) col = C.lite;
        } else {
          var mine = d.dist < d.dr * (0.8 + d.h2 * 0.4), reach2 = ease((T - (mine ? d.dist : d.dr) / (W * 0.9) * 0.9) / 0.25);
          col = mine ? C.dot : C.lite; a = 0.3 + 0.65 * reach2;
        }
        ctx.beginPath(); ctx.arc(d.x, d.y, rr, 0, 6.2832);
        if (ring) { ctx.strokeStyle = rgba(C.lite, Math.min(1, a + 0.2)); ctx.lineWidth = 2; ctx.arc(d.x, d.y, rr, 0, 6.2832); ctx.stroke(); }
        else { ctx.fillStyle = rgba(col, a); ctx.fill(); }
      });
      /* sources and labels */
      ctx.font = "400 12px Roboto, system-ui, sans-serif"; ctx.textAlign = "center";
      var ad = cv._ad;
      function source(p, txt, fill) {
        ctx.fillStyle = fill; ctx.beginPath(); ctx.arc(p.x, p.y, 9, 0, 6.2832); ctx.fill();
        ctx.fillStyle = C.lite; ctx.fillText(txt, p.x, p.y + 26);
      }
      if (mode === 0 || mode === 3) source(ad, mode === 0 ? "Your post" : "Your post", C.lite);
      if (mode === 2) source(ad, "Your statement", C.lite);
      if (mode === 3) source(cv._rival, "Rival launch", "#ffffff");
      if (mode === 1) cv._rivals.forEach(function (rv, k) { ctx.fillStyle = "#ffffff"; ctx.beginPath(); ctx.arc(rv.x, rv.y, 8, 0, 6.2832); ctx.fill(); ctx.fillStyle = C.lite; ctx.fillText(k ? "Fact-checker" : "Rival", rv.x, rv.y - 16); });
      /* ripple from the source */
      if (!reduced && (mode === 0 || mode === 2) && T < 1) {
        var rp = ease(T), maxR = Math.max(W, H) * 0.6; ctx.strokeStyle = rgba(C.lite, 0.5 * (1 - rp)); ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(ad.x, ad.y, rp * maxR, 0, 6.2832); ctx.stroke();
      }
      ctx.fillStyle = C.mute; centers.forEach(function (c, k) { ctx.fillText(names[k], c[0], c[1] + Math.min(W * 0.17, H * 0.19) + 22); });
      if (T < 1 && !document.hidden) raf = requestAnimationFrame(draw);
    }
    function go(m, user) {
      mode = m; t0 = 0; btns.forEach(function (b, k) { b.setAttribute("aria-pressed", k === m ? "true" : "false"); });
      cap.textContent = CAPS[m];
      cv.setAttribute("aria-label", "Illustration of about " + dots.length + " simulated accounts in three states. " + CAPS[m]);
      if (!raf) raf = requestAnimationFrame(draw);
    }
    btns.forEach(function (b, k) { b.addEventListener("click", function () { go(k, true); }); b.addEventListener("mouseenter", function () { if (window.matchMedia("(hover: hover)").matches && mode !== k && shown) go(k, true); }); });
    build();
    var rz; window.addEventListener("resize", function () { clearTimeout(rz); rz = setTimeout(function () { build(); t0 = 0; if (!raf) raf = requestAnimationFrame(draw); }, 150); });
    if (reduced || !("IntersectionObserver" in window)) { shown = true; go(0); }
    else new IntersectionObserver(function (es, io) { if (es[0].isIntersecting) { shown = true; go(0); io.disconnect(); } }, { threshold: 0.3 }).observe(cv);
  }

  buildScenes();
  decisions();
})();
