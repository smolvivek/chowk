/* Mentat Research site. Everything shown from data comes from site/data/*.json, which scripts/site_data.py
   builds from the repo's own CSV, engine and README measurements. */
(function () {
  "use strict";
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var NS = "http://www.w3.org/2000/svg";

  function el(tag, attrs, kids) {
    var n = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) {
      if (k === "text") n.textContent = attrs[k]; else n.setAttribute(k, attrs[k]);
    });
    (kids || []).forEach(function (c) { if (c) n.appendChild(typeof c === "string" ? document.createTextNode(c) : c); });
    return n;
  }
  function svg(tag, attrs, text) {
    var n = document.createElementNS(NS, tag);
    Object.keys(attrs || {}).forEach(function (k) { n.setAttribute(k, attrs[k]); });
    if (text != null) n.textContent = text;
    return n;
  }
  function get(url) {
    return fetch(url).then(function (r) { if (!r.ok) throw new Error(url); return r.json(); });
  }
  var NF_IN = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 }), NF_US = new Intl.NumberFormat("en-US");
  var inr = function (n) { return NF_IN.format(Math.round(n)); };


  /* ---------------------------------------------------------------- page chrome */
  (function () {
    var bar = $("#top-bar"), btn = $("#menu-btn"), panel = $("#mobile-panel");
    btn.addEventListener("click", function () {
      var open = panel.classList.toggle("open"); btn.setAttribute("aria-expanded", open ? "true" : "false");
    });
    $$("a", panel).forEach(function (a) { a.addEventListener("click", function () { panel.classList.remove("open"); btn.setAttribute("aria-expanded", "false"); }); });

    /* cards fade in once */
    var cards = $$(".reveal");
    if (reduced || !("IntersectionObserver" in window)) { cards.forEach(function (c) { c.classList.add("in"); }); }
    else {
      var io = new IntersectionObserver(function (es) {
        es.forEach(function (e) {
          if (!e.isIntersecting) return;
          var i = cards.indexOf(e.target); setTimeout(function () { e.target.classList.add("in"); }, (i % 3) * 80); io.unobserve(e.target);
        });
      }, { threshold: 0.2 });
      cards.forEach(function (c) { io.observe(c); });
    }
  })();

  /* ---------------------------------------------------------------- hero dot field (decorative) */
  (function () {
    var cv = $("#hero-dots"); if (!cv) return;
    var ctx = cv.getContext("2d"), W = 0, H = 0, dots = [], t0 = 0, raf = 0, visible = true;
    var palette = ["#19e38c", "#eeece6", "#eeece6", "#7c7a75", "#7c7a75"], SETTLE = 6500;
    /* the field parts around the words: dots fade out within a margin of the headline, lead, buttons and note */
    function keepClear() {
      var cr = cv.getBoundingClientRect(), out = [];
      ["h1", ".hero-lead", ".hero .actions", ".hero-note"].forEach(function (q) {
        var el = document.querySelector(".hero " + q) || document.querySelector(q); if (!el) return;
        var r = el.getBoundingClientRect();
        var w = q === "h1" ? Math.min(r.width, 500) : r.width;
        var pad = W <= 760 ? 12 : 22; out.push({ l: r.left - cr.left - pad, r: r.left - cr.left + w + pad, t: r.top - cr.top - 14, b: r.bottom - cr.top + 14 });
      });
      return out;
    }
    function clearance(x, y, boxes) {
      var m = 1e9;
      for (var i = 0; i < boxes.length; i++) {
        var b = boxes[i], dx = Math.max(b.l - x, 0, x - b.r), dy = Math.max(b.t - y, 0, y - b.b);
        m = Math.min(m, Math.sqrt(dx * dx + dy * dy));
      }
      return m;
    }
    function build() {
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = cv.clientWidth; H = cv.clientHeight;
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      dots = []; var step = W <= 760 ? 40 : 48, x0 = 50, boxes = keepClear();
      for (var x = x0; x < W - 10; x += step) for (var y = 50; y < H - 24; y += step) {
        var gap = clearance(x, y, boxes), calm = Math.min(1, Math.max(0, (gap - 8) / (W <= 760 ? 36 : 70)));
        if (calm <= 0.02) continue;
        var c = palette[(Math.floor(x / step) * 7 + Math.floor(y / step) * 13) % palette.length];
        dots.push({ x: x, y: y, c: c, calm: calm, ph: (x * 0.013 + y * 0.021) % 6.2832, delay: (x - x0) / Math.max(1, W - x0) * 1200 });
      }
    }
    function draw(now) {
      raf = 0; if (!t0) t0 = now; var el = now - t0;
      /* the shimmer fades out over a few seconds, then the field is drawn once and the loop stops */
      var calmDown = reduced ? 1 : Math.min(1, Math.max(0, (el - 1500) / SETTLE)), settled = reduced || calmDown >= 1;
      ctx.clearRect(0, 0, W, H);
      for (var i = 0; i < dots.length; i++) {
        var d = dots[i], a = 0.55;
        if (!settled) { var t = Math.min(1, Math.max(0, (el - d.delay) / 120)); if (t <= 0) continue; a = t * (0.55 + 0.16 * (1 - calmDown) * Math.sin(el * 0.0022 + d.ph)); }
        ctx.globalAlpha = Math.min(1, a * d.calm * (W <= 760 ? 1.25 : 1)); ctx.fillStyle = d.c; ctx.beginPath(); ctx.arc(d.x, d.y, 8, 0, 6.2832); ctx.fill();
      }
      ctx.globalAlpha = 1;
      if (!settled && visible && !document.hidden) raf = requestAnimationFrame(draw);
    }
    function kick() { if (!raf) raf = requestAnimationFrame(draw); }
    build(); kick();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { build(); kick(); });
    var lw = W; window.addEventListener("resize", function () { if (Math.abs(cv.clientWidth - lw) < 2) return; lw = cv.clientWidth; build(); t0 = 0; kick(); });
    document.addEventListener("visibilitychange", kick);
    if ("IntersectionObserver" in window) new IntersectionObserver(function (e) { visible = e[0].isIntersecting; if (visible) kick(); }).observe(cv);
  })();

  /* ---------------------------------------------------------------- steps */
  (function () {
    var tabs = $$('#step-list [role="tab"]');
    function show(i, focus) {
      tabs.forEach(function (t, k) {
        var on = k === i;
        t.setAttribute("aria-selected", on ? "true" : "false");
        t.tabIndex = on ? 0 : -1;
        $("#" + t.getAttribute("aria-controls")).hidden = !on;
      });
      $("#step-list").style.setProperty("--p", i + 1);
      var rail = $(".step-rail"); if (rail) rail.style.setProperty("--p", i + 1);
      if (focus) tabs[i].focus();
    }
    tabs.forEach(function (t, i) {
      t.addEventListener("click", function () { show(i); });
      t.addEventListener("keydown", function (e) {
        var n = tabs.length, k = i;
        if (e.key === "ArrowDown" || e.key === "ArrowRight") k = (i + 1) % n;
        else if (e.key === "ArrowUp" || e.key === "ArrowLeft") k = (i + n - 1) % n;
        else if (e.key === "Home") k = 0; else if (e.key === "End") k = n - 1; else return;
        e.preventDefault(); show(k, true);
      });
    });
    show(0);
  })();

  /* ---------------------------------------------------------------- data */
  var SOURCES = [
    ["nfhsiips.in", "NFHS-6 fact sheets"],
    ["mospi.gov.in", "HCES fact sheet"],
    ["trai.gov.in", "TRAI subscription release"],
    ["openindiadata.org", "Census 2011, via openindiadata.org"]
  ];
  function sourceName(url) {
    for (var i = 0; i < SOURCES.length; i++) if (url.indexOf(SOURCES[i][0]) > -1) return SOURCES[i][1];
    return "Source";
  }
  var STATES = ["Tamil Nadu", "Maharashtra", "Uttar Pradesh"];
  var MEASURES = [
    { id: "women_with_mobile_they_use", label: "Women with a mobile phone they use themselves", unit: "pct", note: "Shown for villages, towns and cities, and for the state as a whole." },
    { id: "women_ever_used_internet", label: "Women who have ever used the internet", unit: "pct", note: "Shown for villages, towns and cities, and for the state as a whole." },
    { id: "men_ever_used_internet", label: "Men who have ever used the internet", unit: "pct", note: "Shown for villages, towns and cities, and for the state as a whole." },
    { id: "women_10plus_years_schooling", label: "Women with 10 or more years of schooling", unit: "pct", note: "Shown for villages, towns and cities, and for the state as a whole." },
    { id: "monthly_per_capita_consumption_without_imputation", label: "Spending per person per month", unit: "inr", note: "Household spending per person, without imputed values, with the All India figure for comparison." },
    { id: "urban_population_share", label: "Share of people living in towns and cities", unit: "pct", note: "From the 2011 Census, the latest full count. It sets how many simulated accounts live in towns." },
    { id: "projected_population", label: "Projected population", unit: "thousand", note: "The government's projection for March 2026. It weights the report's total across states." },
    { id: "wireless_connections", label: "Mobile connections", unit: "mil", note: "All mobile connections, not only internet users. These are telecom circles, not states, so Uttar Pradesh is split into East and West." }
  ];
  var AREAS = { urban: "Town or city", rural: "Village", total: "All", all: "All" };

  function fmt(unit, v) {
    if (unit === "pct") return v.toFixed(1) + "%";
    if (unit === "inr") return "Rs " + inr(v);
    if (unit === "thousand") return (v / 1000).toFixed(1) + " million";
    return (v / 1e6).toFixed(1) + " million";
  }

  /* The full table is about 4,000 elements and sits in a closed <details>, so it is built the first time it is opened. */
  function renderAudiences(rows) {
    var d = $("details.all"), t = $("#facts-table");
    if (!d || !t) return;
    var built = false;
    function build() {
      if (built) return; built = true;
      fillTable(t, rows);
    }
    if (d.open) build(); else d.addEventListener("toggle", build, { once: true });
  }

  function fillTable(t, rows) {
    t.appendChild(el("thead", {}, [el("tr", {}, ["Place", "Measure", "Group", "Value", "Period", "Source"].map(function (h) {
      return el("th", { scope: "col", text: h, "class": h === "Value" ? "n" : "" });
    }))]));
    var body = el("tbody");
    rows.forEach(function (r) {
      var m = MEASURES.filter(function (x) { return x.id === r.measure; })[0];
      body.appendChild(el("tr", {}, [
        el("td", { text: r.region }), el("td", { text: m ? m.label : r.measure }),
        el("td", { text: AREAS[r.area] || r.area }),
        el("td", { "class": "n", text: (m ? fmt(m.unit, r.value) : String(r.value)) + (r.caution ? " (small sample)" : "") }),
        el("td", { text: r.period }),
        el("td", {}, [el("a", { href: r.source_url, text: sourceName(r.source_url) })])
      ]));
    });
    t.appendChild(body);
  }


  /* ---------------------------------------------------------------- one state, town against village */
  function stateFigures(rows) {
    var host = $("#sf-body"), pick = $("#sf-pick"); if (!host || !pick) return;
    var by = {};
    rows.forEach(function (r) { (by[r.region] = by[r.region] || {})[r.measure + "|" + r.area] = r; });
    var list = [
      { id: "women_with_mobile_they_use", label: "Women with a mobile phone of their own", unit: "pct" },
      { id: "women_ever_used_internet", label: "Women who have used the internet", unit: "pct" },
      { id: "men_ever_used_internet", label: "Men who have used the internet", unit: "pct" },
      { id: "women_10plus_years_schooling", label: "Women with 10 or more years of schooling", unit: "pct" },
      { id: "monthly_per_capita_consumption_without_imputation", label: "Spending per person each month", unit: "inr" }
    ];
    var states = Object.keys(by).filter(function (n) { return list.every(function (m) { return by[n][m.id + "|urban"] && by[n][m.id + "|rural"]; }); }).sort();
    states.forEach(function (n) { pick.appendChild(el("option", { value: n, text: n })); });
    var spendMax = 0; states.forEach(function (n) { ["urban", "rural"].forEach(function (a) { spendMax = Math.max(spendMax, by[n][list[4].id + "|" + a].value); }); });
    function bar(kind, label, r, m) {
      var w = m.unit === "pct" ? r.value : r.value / spendMax * 100;
      return el("div", { "class": "sf-line " + kind }, [
        el("span", { "class": "sf-who", text: label }),
        el("span", { "class": "sf-track", "aria-hidden": "true" }, [el("i", { style: "width:" + w.toFixed(1) + "%" })]),
        el("span", { "class": "sf-val", text: fmt(m.unit, r.value).replace(/\.0%$/, "%") + (r.caution ? " (small sample)" : "") })
      ]);
    }
    function show(n) {
      host.textContent = "";
      var s = by[n], p = list[0], t = s[p.id + "|urban"], v = s[p.id + "|rural"];
      $("#sf-sum").textContent = "In " + n + ", " + Math.round(t.value) + "% of women in towns have a phone of their own. In villages it is " + Math.round(v.value) + "%. " +
        "Mentat Research gives each simulated person the figures for the kind of place they live in.";
      list.forEach(function (m) {
        var u = s[m.id + "|urban"], r = s[m.id + "|rural"];
        host.appendChild(el("div", { "class": "sf-row" }, [el("p", { "class": "sf-lab", text: m.label }), bar("town", "Town or city", u, m), bar("vil", "Village", r, m)]));
      });
      var src = s[list[0].id + "|urban"];
      $("#sf-src").textContent = "";
      $("#sf-src").appendChild(document.createTextNode("Survey: "));
      $("#sf-src").appendChild(el("a", { href: src.source_url, rel: "noopener", target: "_blank", text: "NFHS-6 fact sheets, 2023-24" }));
      $("#sf-src").appendChild(document.createTextNode(". Spending is from the household consumption survey. The table below lists every figure with its link."));
    }
    pick.addEventListener("change", function () { show(pick.value); });
    pick.value = states[Math.floor(Math.random() * states.length)]; show(pick.value);
  }


  /* ---------------------------------------------------------------- plaza */
  function plaza(rows) {
    var cv = $("#plaza"), ctx = cv.getContext("2d");
    var ZONES = [
      ["North", ["Jammu and Kashmir", "Ladakh", "Himachal Pradesh", "Punjab", "Haryana", "Delhi", "Rajasthan"]],
      ["Central", ["Uttar Pradesh", "Uttarakhand", "Madhya Pradesh", "Chhattisgarh"]],
      ["East", ["Bihar", "Jharkhand", "Odisha", "West Bengal"]],
      ["North-East", ["Sikkim", "Arunachal Pradesh", "Assam", "Meghalaya", "Nagaland", "Tripura", "Mizoram"]],
      ["West", ["Gujarat", "Maharashtra", "Goa", "Dadra and Nagar Haveli and Daman and Diu"]],
      ["South", ["Andhra Pradesh", "Telangana", "Karnataka", "Kerala", "Tamil Nadu", "Puducherry", "Andaman and Nicobar Islands", "Lakshadweep"]]
    ];
    var URBAN = {};
    rows.forEach(function (r) { if (r.measure === "urban_population_share") URBAN[r.region] = r.value / 100; });
    ZONES = ZONES.map(function (z) { return [z[0], z[1].filter(function (n) { return URBAN[n] != null; })]; });
    var zl = $("#plaza-zones");
    if (zl) ZONES.forEach(function (z) { zl.appendChild(el("div", {}, [el("b", { text: z[0] }), el("span", { text: z[1].length + " states and UTs" })])); });
    var zoneLabels = [], W = 0, H = 0, dpr = 1, dots = [], colors = {}, start = 0, ripple = null, nextRipple = 0;
    var hover = -1, pinned = -1, visible = true, raf = 0;
    var brand = { x: 0, y: 0 };

    function readColors() {
      var cs = getComputedStyle(document.documentElement);
      ["--dot-urban", "--dot-rural", "--ring", "--canvas-accent", "--canvas-soft"].forEach(function (k) { colors[k] = cs.getPropertyValue(k).trim(); });
    }
    function rng(seed) { return function () { seed |= 0; seed = seed + 0x6D2B79F5 | 0; var t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

    function build() {
      var box = cv.getBoundingClientRect();
      W = box.width; H = box.height; dpr = Math.min(window.devicePixelRatio || 1, 2);
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      var per = W < 520 ? 6 : W < 900 ? 11 : 17;
      var colW = W / 3, rowH = (H - 24) / 2, R = Math.min(colW / 2 - 14, rowH / 2 - 22);
      brand.x = W / 2; brand.y = H - 18;
      dots = []; zoneLabels = [];
      ZONES.forEach(function (z, zi) {
        var cx = colW * (zi % 3 + 0.5), cy = rowH * (Math.floor(zi / 3) + 0.5) - 6, rnd = rng(11 + zi * 101), cnt = z[1].length * per;
        zoneLabels.push([z[0], cx, cy + R + 18]);
        for (var k = 0; k < cnt; k++) {
          var st = z[1][k % z[1].length], a = rnd() * Math.PI * 2, rad = R * Math.sqrt(rnd());
          dots.push({
            state: st, urban: rnd() < URBAN[st],
            hx: cx + Math.cos(a) * rad, hy: cy + Math.sin(a) * rad,
            sx: rnd() * W, sy: rnd() * H, delay: rnd() * 700, phase: rnd() * 6.28, hit: -1e9, react: false
          });
        }
      });
      start = performance.now(); ripple = null; nextRipple = start + 2400;
    }

    function pos(d, now) {
      var p = reduced ? 1 : Math.min(1, Math.max(0, (now - start - d.delay) / 1200));
      p = 1 - Math.pow(1 - p, 3);
      var x = d.sx + (d.hx - d.sx) * p, y = d.sy + (d.hy - d.sy) * p;
      if (!reduced && p >= 1) { x += Math.sin(now / 1400 + d.phase) * 1.1; y += Math.cos(now / 1700 + d.phase) * 1.1; }
      return [x, y];
    }

    function draw(now) {
      ctx.clearRect(0, 0, W, H);
      var i, d, p, age, r;
      for (i = 0; i < dots.length; i++) {
        d = dots[i]; p = pos(d, now);
        age = (now - d.hit) / 2600;
        ctx.beginPath();
        ctx.fillStyle = d.urban ? colors["--dot-urban"] : colors["--dot-rural"];
        ctx.globalAlpha = i === hover || i === pinned ? 1 : 0.82;
        ctx.arc(p[0], p[1], i === hover || i === pinned ? 4.6 : 2.7, 0, 6.2832);
        ctx.fill();
        if (age >= 0 && age < 1) {
          ctx.globalAlpha = 1 - age; ctx.strokeStyle = colors["--canvas-accent"]; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.arc(p[0], p[1], 4 + age * 9, 0, 6.2832); ctx.stroke();
        }
      }
      ctx.globalAlpha = 1;
      if (ripple) {
        r = (now - ripple.t0) / 1000 * W * 0.34;
        ctx.strokeStyle = colors["--canvas-accent"]; ctx.lineWidth = 2; ctx.globalAlpha = Math.max(0, 1 - r / (W * 0.8));
        ctx.beginPath(); ctx.arc(brand.x, brand.y, r, 0, 6.2832); ctx.stroke(); ctx.globalAlpha = 1;
        for (i = 0; i < dots.length; i++) {
          d = dots[i];
          if (d.react && d.hit < ripple.t0) {
            p = pos(d, now);
            if (Math.hypot(p[0] - brand.x, p[1] - brand.y) <= r) d.hit = now;
          }
        }
        if (r > W * 0.8) ripple = null;
      }
      ctx.fillStyle = colors["--canvas-accent"];
      ctx.fillRect(brand.x - 6, brand.y - 6, 12, 12);
      ctx.fillStyle = colors["--canvas-soft"]; ctx.font = "400 12px Roboto, system-ui, sans-serif"; ctx.textAlign = "left";
      ctx.fillText("the brand's post", brand.x + 14, brand.y + 4);
      ctx.textAlign = "center"; zoneLabels.forEach(function (z) { ctx.fillText(z[0], z[1], z[2]); }); ctx.textAlign = "left";
      var pick = pinned >= 0 ? pinned : hover;
      if (pick >= 0) {
        p = pos(dots[pick], now); ctx.strokeStyle = colors["--ring"]; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(p[0], p[1], 9, 0, 6.2832); ctx.stroke();
      }
    }

    function frame(now) {
      raf = 0;
      if (!reduced && now >= nextRipple && !ripple && now - start > 2200) {
        dots.forEach(function (d) { d.react = Math.random() < 0.34; });
        ripple = { t0: now }; nextRipple = now + 7500;
      }
      draw(now);
      if (!reduced && visible && !document.hidden) raf = requestAnimationFrame(frame);
    }
    function kick() { if (!raf) raf = requestAnimationFrame(frame); }

    function nearest(ev) {
      var box = cv.getBoundingClientRect(), x = ev.clientX - box.left, y = ev.clientY - box.top, best = -1, bd = 15 * 15, now = performance.now();
      for (var i = 0; i < dots.length; i++) {
        var p = pos(dots[i], now), dx = p[0] - x, dy = p[1] - y, dd = dx * dx + dy * dy;
        if (dd < bd) { bd = dd; best = i; }
      }
      return best;
    }

    function factsFor(state, urban) {
      var region = state, area = urban ? "urban" : "rural", out = [];
      var pick = function (id, label, unit) {
        var r = rows.filter(function (x) { return x.region === region && x.measure === id && x.area === area; })[0];
        if (r) out.push([label, fmt(unit, r.value), sourceName(r.source_url) + ", " + r.period]);
      };
      pick("women_10plus_years_schooling", "Women with 10 or more years of schooling", "pct");
      pick("women_ever_used_internet", "Women who have used the internet", "pct");
      pick("men_ever_used_internet", "Men who have used the internet", "pct");
      pick("women_with_mobile_they_use", "Women with a mobile phone they use themselves", "pct");
      pick("monthly_per_capita_consumption_without_imputation", "Spending per person per month", "inr");
      return out;
    }
    function show(i) {
      var box = $("#readout");
      if (i < 0) return;
      var d = dots[i], list = el("ul");
      factsFor(d.state, d.urban).forEach(function (f) {
        list.appendChild(el("li", {}, [f[0] + ": ", el("strong", { text: f[1] }), el("span", { "class": "soft", text: " (" + f[2] + ")" })]));
      });
      box.replaceChildren(
        el("b", { text: d.state + ", " + (d.urban ? "town or city" : "village") }),
        document.createTextNode("A simulated account like this one carries facts drawn from the published figures for this group. They describe the group, not any person."),
        list
      );
    }

    cv.addEventListener("pointermove", function (ev) { var h = nearest(ev); if (h !== hover) { hover = h; if (h >= 0 && pinned < 0) show(h); if (reduced) draw(performance.now()); } });
    cv.addEventListener("pointerleave", function () { hover = -1; if (reduced) draw(performance.now()); });
    cv.addEventListener("click", function (ev) { var h = nearest(ev); pinned = h; if (h >= 0) show(h); if (reduced) draw(performance.now()); });

    window.addEventListener("themechange", function () { readColors(); draw(performance.now()); });
    var rz, lastW = 0; window.addEventListener("resize", function () { clearTimeout(rz); rz = setTimeout(function () { var w = cv.getBoundingClientRect().width; if (Math.abs(w - lastW) < 2) return; lastW = w; build(); readColors(); draw(performance.now()); kick(); }, 120); });
    document.addEventListener("visibilitychange", kick);
    if ("IntersectionObserver" in window) new IntersectionObserver(function (e) { visible = e[0].isIntersecting; if (visible) kick(); }).observe(cv);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { draw(performance.now()); });

    readColors(); build(); lastW = W; kick();
  }

  /* ---------------------------------------------------------------- cost */
  function cost(est) {
    var crowds = [], rounds = [];
    est.rows.forEach(function (r) { if (crowds.indexOf(r.crowd) < 0) crowds.push(r.crowd); if (rounds.indexOf(r.rounds) < 0) rounds.push(r.rounds); });
    var state = { crowd: 10000, rounds: 3, twin: false };
    function seg(id, values, key, label) {
      var box = $(id);
      values.forEach(function (v) {
        var b = el("button", { type: "button", "aria-pressed": v === state[key] ? "true" : "false", text: label(v) });
        b.addEventListener("click", function () {
          state[key] = v;
          $$("button", box).forEach(function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); });
          paint();
        });
        box.appendChild(b);
      });
    }
    function paint() {
      var r = est.rows.filter(function (x) { return x.crowd === state.crowd && x.rounds === state.rounds; })[0];
      var k = state.twin ? 2 : 1, tokens = (r.tokens_in + r.tokens_out) * k, calls = r.calls * k;
      $("#o-calls").textContent = NF_US.format(calls);
      $("#o-tokens").textContent = (tokens / 1e6).toFixed(tokens < 1e7 ? 1 : 0) + " million";
      $("#o-rs").textContent = "Rs " + inr(tokens / 1e6 * est.rupees_per_million_tokens);
      var m = Math.ceil(calls / est.calls_per_minute);
      $("#o-time").textContent = m < 90 ? m + " min" : (m / 60).toFixed(1) + " hours";
    }
    seg("#crowd-seg", crowds, "crowd", function (v) { return NF_US.format(v); });
    seg("#rounds-seg", rounds, "rounds", function (v) { return String(v); });
    $("#twin").addEventListener("change", function (e) { state.twin = e.target.checked; paint(); });
    paint();
  }

  function timing(stats) {
    var s = $("#timing"), pts = stats.timings_10k;
    var Wd = Math.max(300, Math.min(520, s.parentNode.clientWidth - 36 || 520));
    s.setAttribute("viewBox", "0 0 " + Wd + " 300"); s.replaceChildren();
    var L = 44, T = 30, Rr = Wd - 14, B = 252, maxX = 40, maxY = 10;
    var x = function (v) { return L + (v - 1) / (maxX - 1) * (Rr - L); };
    var y = function (v) { return B - v / maxY * (B - T); };
    s.setAttribute("aria-label", "Line chart. Seconds for one round at 10,000 people, rising from " + pts[0].seconds + " seconds in round 1 to " + pts[pts.length - 1].seconds + " seconds in round 40.");
    [0, 2, 4, 6, 8, 10].forEach(function (v) {
      s.appendChild(svg("line", { "class": "grid", x1: L, x2: Rr, y1: y(v), y2: y(v) }));
      s.appendChild(svg("text", { x: L - 10, y: y(v) + 4, "text-anchor": "end" }, String(v)));
    });
    [1, 10, 20, 30, 40].forEach(function (v) { s.appendChild(svg("text", { x: x(v), y: B + 22, "text-anchor": "middle" }, String(v))); });
    s.appendChild(svg("text", { x: (L + Rr) / 2, y: B + 42, "text-anchor": "middle" }, "Round"));
    s.appendChild(svg("text", { x: 4, y: 12 }, "Seconds for one round"));
    s.appendChild(svg("polyline", { "class": "line", points: pts.map(function (p) { return x(p.round) + "," + y(p.seconds); }).join(" ") }));
    var read = $("#timing-read");
    pts.forEach(function (p, i) {
      var c = svg("circle", { "class": "pt", cx: x(p.round), cy: y(p.seconds), r: 6, tabindex: 0, role: "img", "aria-label": "Round " + p.round + ": " + p.seconds + " seconds" });
      var say = function () { read.textContent = "Round " + p.round + " took " + p.seconds + " seconds."; };
      c.addEventListener("mouseenter", say); c.addEventListener("focus", say); c.addEventListener("click", say);
      s.appendChild(c);
      if (i === 0 || i === pts.length - 1) s.appendChild(svg("text", { "class": "lab", x: x(p.round) + (i ? -10 : 12), y: y(p.seconds) + (i ? -12 : 20), "text-anchor": i ? "end" : "start" }, p.seconds + " s"));
    });
    $("#timing-note").textContent = "Measured on a 2-core, 8 GB machine. After 40 rounds: " + stats.timings_note + ".";
  }

  function distinct(stats) {
    var box = $("#distinct");
    stats.fact_sheets.forEach(function (r) {
      var f = el("div", { "class": "fill" }); f.style.width = (r.sheets / r.crowd * 100) + "%";
      box.appendChild(el("div", { "class": "drow" }, [
        el("span", { text: NF_US.format(r.crowd) + " people" }),
        el("div", { "class": "track", "aria-hidden": "true" }, [f]),
        el("span", { "class": "v", text: NF_US.format(r.sheets) + " different" })
      ]));
    });
  }

  /* ---------------------------------------------------------------- go */
  get("data/stats.json").then(function (s) {
    $$("[data-stat]").forEach(function (n) { if (s[n.dataset.stat] != null) n.textContent = s[n.dataset.stat]; });
    timing(s); distinct(s);
    var tz; window.addEventListener("resize", function () { clearTimeout(tz); tz = setTimeout(function () { timing(s); }, 150); });
  }).catch(function () {});
  get("data/estimates.json").then(cost).catch(function () {});
  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest("button.copy"); if (!b) return;
    var txt = b.getAttribute("data-copy").replace(/&#10;/g, "\n");
    function done() { b.textContent = "Copied"; setTimeout(function () { b.textContent = "Copy"; }, 1800); }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(done, function () { b.textContent = "Select and copy"; });
    else { b.textContent = "Select and copy"; }
  });
  get("data/facts.json").then(function (rows) { renderAudiences(rows); stateFigures(rows); plaza(rows); }).catch(function () {});
})();
