/* Awam site. Everything shown from data comes from site/data/*.json, which scripts/site_data.py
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
    var palette = ["#7cc4bf", "#7cc4bf", "#7cc4bf", "#e3ecec", "#a9bcbc"], SETTLE = 6500;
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
    { id: "wireless_connections", label: "Mobile connections", unit: "mil", note: "All mobile connections, not only internet users. These are telecom circles, not states, so Uttar Pradesh is split into East and West." }
  ];
  var AREAS = { urban: "Town or city", rural: "Village", total: "All", all: "All" };

  function fmt(unit, v) {
    if (unit === "pct") return v.toFixed(1) + "%";
    if (unit === "inr") return "Rs " + inr(v);
    return (v / 1e6).toFixed(1) + " million";
  }

  function renderAudiences(rows) {
    var t = $("#facts-table");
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


  /* ---------------------------------------------------------------- town versus village */
  function gapChart(rows) {
    var body = $("#gap-body"), lead = $("#gap-lead"), srcEl = $("#gap-src"), tip = $("#gap-tip"), seg = $("#gap-seg");
    if (!body) return;
    var VIEWS = {
      access: { min: 30, max: 100, ticks: [30, 50, 70, 90], tickLabel: function (t) { return t + "%"; }, unit: "pct",
        groups: [
          ["women_with_mobile_they_use", "Women with a mobile phone they use themselves"],
          ["women_ever_used_internet", "Women who have ever used the internet"],
          ["men_ever_used_internet", "Men who have ever used the internet"],
          ["women_10plus_years_schooling", "Women with 10 or more years of schooling"]
        ] },
      spend: { min: 2000, max: 9000, ticks: [2000, 4000, 6000, 8000], tickLabel: function (t) { return inr(t); }, unit: "inr",
        groups: [["monthly_per_capita_consumption_without_imputation", "Rupees spent per person per month"]] }
    };
    var ALLSTATES = []; rows.forEach(function (r) { if (r.measure === "urban_population_share" && ALLSTATES.indexOf(r.region) < 0) ALLSTATES.push(r.region); }); ALLSTATES.sort();
    var picked = STATES.slice(), ORDER = [], curView = "access", LIMIT = 8;
    function setOrder() { ORDER = picked.concat(["All India"]); }
    setOrder();
    function pair(measure, region) {
      var u = null, r = null, src = null, period = "";
      rows.forEach(function (x) {
        if (x.measure !== measure || x.region !== region) return;
        if (x.area === "urban") u = x.value; if (x.area === "rural") r = x.value;
        src = x.source_url; period = x.period;
      });
      return u == null || r == null ? null : { u: u, r: r, src: src, period: period };
    }
    function fitScale() {
      Object.keys(VIEWS).forEach(function (k) {
        var V = VIEWS[k], lo = 1e9, hi = -1e9;
        V.groups.forEach(function (g) { ALLSTATES.concat(["All India"]).forEach(function (st) { var p = pair(g[0], st); if (p) { lo = Math.min(lo, p.u, p.r); hi = Math.max(hi, p.u, p.r); } }); });
        var step = V.unit === "pct" ? 10 : (hi - lo > 9000 ? 4000 : 2000);
        V.min = Math.floor(lo / step) * step; V.max = Math.min(V.unit === "pct" ? 100 : 1e9, Math.ceil(hi / step) * step);
        V.ticks = []; for (var t = V.min + (V.unit === "pct" ? 0 : 0); t <= V.max; t += step) V.ticks.push(t);
        if (V.unit === "pct" && V.max - V.min > 60) V.ticks = V.ticks.filter(function (t, i) { return i % 2 === 0; });
      });
    }
    fitScale();
    function num(unit, v) { return unit === "pct" ? v.toFixed(1) + "%" : "Rs " + inr(v); }
    function short(unit, v) { return unit === "pct" ? v.toFixed(1) + "%" : inr(v); }
    function b(t) { return el("b", { text: t }); }

    function writeLead(view) {
      var all = [], msg;
      VIEWS[view].groups.forEach(function (g) {
        ALLSTATES.forEach(function (st) { var p = pair(g[0], st); if (p) all.push({ st: st, g: g, p: p, gap: p.u - p.r, ratio: p.u / p.r }); });
      });
      lead.replaceChildren();
      if (view === "access") {
        all.sort(function (x, y) { return y.gap - x.gap; });
        var hi = all[0], lo = all.slice().sort(function (x, y) { return Math.abs(x.gap) - Math.abs(y.gap); })[0];
        lead.appendChild(document.createTextNode("Across all " + ALLSTATES.length + " states, the widest gap is in " + hi.st + ", for " + hi.g[1].toLowerCase() + ": "));
        lead.appendChild(b(hi.p.u.toFixed(1) + "%")); lead.appendChild(document.createTextNode(" in towns against "));
        lead.appendChild(b(hi.p.r.toFixed(1) + "%")); lead.appendChild(document.createTextNode(" in villages, " + hi.gap.toFixed(1) + " points. The narrowest is in " + lo.st + ", for " + lo.g[1].toLowerCase() + ": " + lo.gap.toFixed(1) + " points. An audience built from the state average would hide both."));
      } else {
        var st3 = all.filter(function (x) { return x.st !== "All India"; }).sort(function (x, y) { return y.ratio - x.ratio; });
        var a = st3[0], z = st3[st3.length - 1];
        lead.appendChild(document.createTextNode("Across all " + ALLSTATES.length + " states, a person in a town in " + a.st + " spends "));
        lead.appendChild(b(a.ratio.toFixed(1) + " times")); lead.appendChild(document.createTextNode(" what a person in a village does. In " + z.st + " the ratio is "));
        lead.appendChild(b(z.ratio.toFixed(1))); lead.appendChild(document.createTextNode(". The same price point lands differently in each."));
      }
    }

    function showTip(row, ev) {
      tip.innerHTML = "";
      tip.appendChild(el("div", {}, [b(row.getAttribute("data-place")), " · " + row.getAttribute("data-measure")]));
      tip.appendChild(el("div", { text: "Town or city: " + row.getAttribute("data-u") }));
      tip.appendChild(el("div", { text: "Village: " + row.getAttribute("data-r") }));
      tip.appendChild(el("div", { text: row.getAttribute("data-gap") }));
      tip.hidden = false;
      var rc = row.getBoundingClientRect(), x = ev && ev.clientX != null ? ev.clientX + 14 : rc.left + rc.width / 2, y = rc.top - tip.offsetHeight - 6;
      if (ev && ev.clientY != null) y = ev.clientY + 16;
      x = Math.min(x, window.innerWidth - tip.offsetWidth - 12); x = Math.max(12, x);
      if (y + tip.offsetHeight > window.innerHeight - 8) y = rc.top - tip.offsetHeight - 6;
      tip.style.left = x + "px"; tip.style.top = Math.max(8, y) + "px";
    }
    function hideTip() { tip.hidden = true; }

    function drawRow(view, g, st) {
      var V = VIEWS[view], p = pair(g[0], st);
      if (!p) return null;
      var pos = function (v) { return (v - V.min) / (V.max - V.min) * 100; };
      var xu = pos(p.u), xr = pos(p.r), lo = Math.min(xu, xr), hi = Math.max(xu, xr);
      var s = svg("svg", { "aria-hidden": "true", focusable: "false" });
      V.ticks.forEach(function (t) { s.appendChild(svg("line", { "class": "gl", x1: pos(t) + "%", x2: pos(t) + "%", y1: 0, y2: 44 })); });
      s.appendChild(svg("line", { "class": "lk", x1: lo + "%", x2: hi + "%", y1: 22, y2: 22 }));
      s.appendChild(svg("circle", { "class": "dt", cx: xr + "%", cy: 22, r: 7, fill: "var(--village)" }));
      s.appendChild(svg("circle", { "class": "dt", cx: xu + "%", cy: 22, r: 7, fill: "var(--town)" }));
      var leftV = xu < xr ? p.u : p.r, rightV = xu < xr ? p.r : p.u;
      s.appendChild(svg("text", { "class": "vt", x: lo + "%", y: 26, dx: -13, "text-anchor": "end" }, short(V.unit, leftV)));
      s.appendChild(svg("text", { "class": "vt", x: hi + "%", y: 26, dx: 13, "text-anchor": "start" }, short(V.unit, rightV)));

      var gapMain, gapSmall = "", gapSentence;
      if (V.unit === "pct") { gapMain = (p.u - p.r).toFixed(1) + " pts"; gapSentence = "Gap: " + (p.u - p.r).toFixed(1) + " percentage points"; }
      else { gapMain = (p.u / p.r).toFixed(2).replace(/0$/, "") + "×"; gapSmall = "+Rs " + inr(p.u - p.r); gapSentence = "Towns spend " + (p.u / p.r).toFixed(2) + " times as much, Rs " + inr(p.u - p.r) + " more a month"; }
      var label = st + ", " + g[1].toLowerCase() + ". Town or city " + num(V.unit, p.u) + ", village " + num(V.unit, p.r) + ". " + gapSentence + ".";
      var row = el("div", { "class": "gap-row", role: "listitem", tabindex: "0", "aria-label": label,
        "data-place": st, "data-measure": g[1], "data-u": num(V.unit, p.u), "data-r": num(V.unit, p.r), "data-gap": gapSentence });
      row.appendChild(el("span", { "class": "nm", text: st }));
      row.appendChild(el("div", { "class": "gap-plot" }, [s]));
      var gp = el("span", { "class": "gp", text: gapMain });
      if (gapSmall) gp.appendChild(el("small", { text: gapSmall }));
      row.appendChild(gp);
      row.addEventListener("mouseenter", function (e) { row.classList.add("on"); showTip(row, e); });
      row.addEventListener("mousemove", function (e) { showTip(row, e); });
      row.addEventListener("mouseleave", function () { row.classList.remove("on"); hideTip(); });
      row.addEventListener("focus", function () { showTip(row); });
      row.addEventListener("blur", hideTip);
      return { node: row, src: p.src, period: p.period };
    }

    function render(view) {
      var V = VIEWS[view], urls = {}, periods = {}, list = el("div", { "aria-label": "Town and village values by state" });
      V.groups.forEach(function (g) {
        var grp = el("div", { "class": "gap-grp", role: "group", "aria-label": g[1] }), rl = el("div", { role: "list", "aria-label": g[1] });
        grp.appendChild(el("h4", { text: g[1] })); grp.appendChild(rl);
        ORDER.forEach(function (st) {
          var r = drawRow(view, g, st);
          if (!r) return;
          urls[r.src] = 1; periods[r.period] = 1; rl.appendChild(r.node);
        });
        list.appendChild(grp);
      });
      var axis = el("div", { "class": "gap-axis", "aria-hidden": "true" }, [el("span"), el("div"), el("span")]);
      V.ticks.forEach(function (t) {
        var s = el("span", { text: V.tickLabel(t) }); s.style.left = (t - V.min) / (V.max - V.min) * 100 + "%"; axis.children[1].appendChild(s);
      });
      body.replaceChildren(list, axis);
      writeLead(view);
      srcEl.replaceChildren(document.createTextNode("Source: "));
      Object.keys(urls).forEach(function (u, i) {
        if (i) srcEl.appendChild(document.createTextNode(", "));
        srcEl.appendChild(el("a", { href: u, text: sourceName(u) }));
      });
      srcEl.appendChild(document.createTextNode(" (" + Object.keys(periods).join(", ") + "). The scale starts at " + (view === "access" ? VIEWS.access.min + "%" : "Rs " + inr(VIEWS.spend.min)) + ", not zero, because each dot marks a position. Hover or focus a row for the exact figures."));
    }
    $$("button", seg).forEach(function (btn) {
      btn.addEventListener("click", function () {
        $$("button", seg).forEach(function (x) { x.setAttribute("aria-pressed", x === btn ? "true" : "false"); });
        hideTip(); curView = btn.getAttribute("data-view"); render(curView);
      });
    });
    window.addEventListener("scroll", hideTip, { passive: true });
    var add = $("#gap-add"), chipsEl = $("#gap-chips");
    function renderPicker() {
      add.replaceChildren(el("option", { value: "", text: picked.length >= LIMIT ? "Limit of " + LIMIT + " reached" : "Add a state to compare" }));
      ALLSTATES.filter(function (s) { return picked.indexOf(s) < 0; }).forEach(function (s) { add.appendChild(el("option", { value: s, text: s })); });
      add.disabled = picked.length >= LIMIT;
      chipsEl.replaceChildren();
      picked.forEach(function (s) {
        var c = el("span", { "class": "pchip" }, [s, " "]);
        var x = el("button", { type: "button", "aria-label": "Remove " + s, text: "\u00d7" });
        x.addEventListener("click", function () { if (picked.length <= 1) return; picked = picked.filter(function (q) { return q !== s; }); change(); });
        c.appendChild(x); chipsEl.appendChild(c);
      });
    }
    function change() { setOrder(); renderPicker(); hideTip(); render(curView); }
    add.addEventListener("change", function () { if (add.value && picked.length < LIMIT) { picked.push(add.value); change(); } });
    $("#gap-widest").addEventListener("click", function () {
      var g = VIEWS[curView].groups[0][0], rank = ALLSTATES.map(function (s) { var p = pair(g, s); return p ? { s: s, d: curView === "access" ? p.u - p.r : p.u / p.r } : null; }).filter(Boolean).sort(function (x, y) { return y.d - x.d; });
      picked = rank.slice(0, 5).map(function (x) { return x.s; }); change();
    });
    $("#gap-reset").addEventListener("click", function () { picked = STATES.slice(); change(); });
    renderPicker();
    render("access");
    var box = $("#gap");
    if (reduced || !("IntersectionObserver" in window)) box.classList.add("in");
    else new IntersectionObserver(function (es, io) { if (es[0].isIntersecting) { box.classList.add("in"); io.disconnect(); } }, { threshold: 0.15 }).observe(box);
  }

  /* ---------------------------------------------------------------- phones by telecom circle */
  function monthName(p) { var m = /^(\d{4})-(\d{2})$/.exec(p || ""); return m ? ["January","February","March","April","May","June","July","August","September","October","November","December"][+m[2] - 1] + " " + m[1] : p; }
  function connChart(rows) {
    var body = $("#conn-body"); if (!body) return;
    var list = rows.filter(function (r) { return r.measure === "wireless_connections"; }).sort(function (a, b) { return b.value - a.value; });
    if (!list.length) return;
    var max = list[0].value, total = list.reduce(function (n, r) { return n + r.value; }, 0);
    function find(n) { return list.filter(function (r) { return r.region === n; })[0]; }
    var up = (find("UP East circle") || { value: 0 }).value + (find("UP West circle") || { value: 0 }).value, mh = find("Maharashtra circle");
    function mil(v) { return (v / 1e6).toFixed(1); }
    var lead = $("#conn-lead"); lead.replaceChildren();
    lead.appendChild(document.createTextNode("India has "));
    lead.appendChild(el("b", { text: NF_US.format(Math.round(total / 1e5) / 10) + " million" }));
    lead.appendChild(document.createTextNode(" wireless connections across " + list.length + " telecom circles."));
    if (up && mh) lead.appendChild(document.createTextNode(" Uttar Pradesh's East and West circles hold " + mil(up) + " million between them. The Maharashtra circle holds " + mil(mh.value) + " million and leaves out Mumbai, which is a circle of its own."));
    var shown = 8, rowsEl = [];
    list.forEach(function (r, k) {
      var name = r.region.replace(" circle", ""), pct = r.value / max * 100, share = r.value / total * 100;
      var row = el("div", { "class": "conn-row", role: "listitem", tabindex: "0",
        "aria-label": name + " circle: " + mil(r.value) + " million wireless connections, " + share.toFixed(1) + " percent of India." });
      row.appendChild(el("span", { "class": "nm", text: name }));
      var bar = el("div", { "class": "conn-bar", "aria-hidden": "true" });
      var fill = el("i", {}); fill.style.width = pct + "%"; bar.appendChild(fill);
      row.appendChild(bar);
      var v = el("span", { "class": "cv", text: mil(r.value) + " M" });
      v.appendChild(el("small", { text: share.toFixed(1) + "% of India" }));
      row.appendChild(v);
      fill.style.setProperty("--k", Math.min(k, 12)); if (k >= shown) row.hidden = true;
      rowsEl.push(row); body.appendChild(row);
    });
    var more = $("#conn-more");
    if (list.length > shown) {
      more.hidden = false; more.textContent = "Show all " + list.length + " circles";
      more.addEventListener("click", function () {
        var open = more.getAttribute("aria-expanded") !== "true";
        rowsEl.forEach(function (r, k) { if (k >= shown) r.hidden = !open; });
        more.setAttribute("aria-expanded", open ? "true" : "false");
        more.textContent = open ? "Show fewer" : "Show all " + list.length + " circles";
      });
    }
    $("#conn-src").replaceChildren(
      document.createTextNode("Wireless connections, " + monthName(list[0].period) + ". Connections, not people: one person can hold more than one. Circles are telecom areas, not states: Mumbai, Delhi and Kolkata are circles of their own, the Tamil Nadu circle includes Chennai and the Maharashtra circle also covers Goa. Source: "),
      el("a", { href: list[0].source_url, rel: "noopener", target: "_blank", text: "TRAI subscription release" }),
      document.createTextNode(", Annexure II. The 22 circles add up to the all-India total in the release. Bars start at zero."));
    var box = $("#conn");
    if (reduced || !("IntersectionObserver" in window)) box.classList.add("in");
    else new IntersectionObserver(function (es, io) { if (es[0].isIntersecting) { box.classList.add("in"); io.disconnect(); } }, { threshold: 0.2 }).observe(box);
  }

  /* ---------------------------------------------------------------- all-India tile map */
  /* A tile grid, one square per state or union territory. It places states roughly where they are
     without drawing India's borders. [name, column, row, code, reason it has no figures] */
  var EXCLUDED = ["Manipur (the NFHS-6 fact sheets in this release have no Manipur sheet)", "Chandigarh (NFHS-6 suppresses its rural men's internet figure, too few cases)"];
  var CODE = { "Tamil Nadu": "TN", "Maharashtra": "MH", "Uttar Pradesh": "UP" };
  var MAP_MEASURES = [
    { id: "women_with_mobile_they_use", label: "Women with a mobile phone they use themselves", unit: "pct" },
    { id: "women_ever_used_internet", label: "Women who have ever used the internet", unit: "pct" },
    { id: "men_ever_used_internet", label: "Men who have ever used the internet", unit: "pct" },
    { id: "women_10plus_years_schooling", label: "Women with 10 or more years of schooling", unit: "pct" },
    { id: "monthly_per_capita_consumption_without_imputation", label: "Spending per person per month", unit: "inr" },
    { id: "urban_population_share", label: "Share of people living in towns and cities (Census 2011)", unit: "pct", single: true }
  ];
  /* one row of bars per group, one bar per state, positioned on a shared scale; bars glide when the measure changes */
  function spreadChart(rows) {
    var host = $("#spread"); if (!host) return;
    var idx = {}, names = {};
    rows.forEach(function (r) { idx[r.region + "|" + r.measure + "|" + r.area] = r; if (r.measure === "urban_population_share") names[r.region] = 1; });
    var list = Object.keys(names).sort(), m = MAP_MEASURES[0], marks = [], sel = "", pick = $("#india-pick"), out = $("#india-read");
    var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
    var LANES = [["urban", "Town or city", "town"], ["rural", "Village", "vil"]], laneNodes = [], tracks = [];
    function fmtv(v) { return m.unit === "inr" ? "Rs " + inr(v) : v.toFixed(1) + "%"; }
    function val(n, area) { var r = idx[n + "|" + m.id + "|" + area]; return r ? r : null; }
    LANES.forEach(function (d, li) {
      var lane = el("div", { "class": "lane " + d[2] }), cap = el("div", { "class": "lane-cap", text: d[1] }), track = el("div", { "class": "track2", role: "img" });
      list.forEach(function (n, k) {
        var b = el("span", { "class": "mk" + (CODE[n] ? " def c-" + CODE[n] : "") });
        b.style.setProperty("--k", k);
        if (CODE[n]) b.appendChild(el("i", { text: CODE[n] }));
        b.appendChild(el("em", { "class": "nm", text: n }));
        b.addEventListener("mouseenter", function () { show(n); }); b.addEventListener("mouseleave", function () { show(sel); });
        b.addEventListener("click", function () { sel = n; pick.value = n; show(n); });
        track.appendChild(b); marks.push({ n: n, area: d[0], node: b });
      });
      lane.appendChild(cap); lane.appendChild(track); host.appendChild(lane); laneNodes.push({ lane: lane, cap: cap, track: track });
    });
    var axis = el("div", { "class": "axis", "aria-hidden": "true" }); host.appendChild(axis);
    var opt = el("option", { value: "", text: "Choose a state" }); pick.appendChild(opt);
    list.forEach(function (n) { pick.appendChild(el("option", { value: n, text: n })); });
    pick.addEventListener("change", function () { sel = pick.value; show(sel); });
    function show(n) {
      marks.forEach(function (k) { k.node.classList.toggle("on", !!n && k.n === n); });
      if (!n) { out.textContent = "Hover over a bar, or choose a state above, to read its figures."; return; }
      var u = val(n, "urban"), r = val(n, "rural");
      if (m.single) { out.textContent = n + ": " + (u ? fmtv(u.value) + " of people lived in towns and cities in the 2011 Census." : "no figure."); return; }
      var t = n + ": " + m.label.toLowerCase() + ". ";
      if (u && r) { var gap = u.value - r.value; t += "Town or city " + fmtv(u.value) + ", village " + fmtv(r.value) + ", a gap of " + (m.unit === "inr" ? "Rs " + inr(Math.abs(gap)) : Math.abs(gap).toFixed(1) + " points") + "."; }
      else { if (u) t += "Town or city " + fmtv(u.value) + ". "; if (r) t += "Village " + fmtv(r.value) + "."; }
      if ((u && u.caution) || (r && r.caution)) t += " Based on a small sample.";
      out.textContent = t;
    }
    function nice(lo, hi) {
      var span = hi - lo, step = m.unit === "inr" ? (span > 9000 ? 4000 : 2000) : 10;
      return { lo: Math.floor(lo / step) * step, hi: Math.ceil(hi / step) * step, step: step };
    }
    function paint() {
      var all = []; marks.forEach(function (k) { if (m.single && k.area === "rural") return; var r = val(k.n, k.area); if (r) all.push(r.value); });
      var sc = nice(Math.min.apply(null, all), Math.max.apply(null, all));
      laneNodes[1].lane.hidden = !!m.single;
      laneNodes[0].cap.textContent = m.single ? "Share of people living in towns and cities" : "Town or city";
      marks.forEach(function (k) {
        var r = val(k.n, k.area), x = r ? (r.value - sc.lo) / (sc.hi - sc.lo) * 100 : 0;
        k.node.style.setProperty("--x", x.toFixed(2)); k.node.hidden = !r;
        k.node.classList.toggle("sm", !!(r && r.caution)); k.node.classList.toggle("edge-l", x < 12); k.node.classList.toggle("edge-r", x > 88);
      });
      axis.replaceChildren(); for (var v = sc.lo; v <= sc.hi + 1e-6; v += sc.step) {
        var t = el("span", { text: m.unit === "inr" ? "Rs " + (v / 1000) + "k" : v + "%" }); t.style.left = ((v - sc.lo) / (sc.hi - sc.lo) * 100) + "%"; axis.appendChild(t);
      }
      host.style.setProperty("--grid", (100 * sc.step / (sc.hi - sc.lo)).toFixed(3) + "%");
      /* the takeaway, in words: lowest and highest state in each group */
      var parts = [];
      LANES.forEach(function (d, li) {
        if (m.single && li) return;
        var es = list.map(function (n) { var r = val(n, d[0]); return r ? { n: n, v: r.value } : null; }).filter(Boolean).sort(function (a, b) { return a.v - b.v; });
        if (!es.length) return;
        var lo = es[0], hi = es[es.length - 1];
        parts.push((m.single ? "Share living in towns and cities" : d[1]) + ": from " + fmtv(lo.v) + " in " + lo.n + " to " + fmtv(hi.v) + " in " + hi.n);
        laneNodes[li].track.setAttribute("aria-label", m.label + ", " + d[1].toLowerCase() + ". Lowest " + lo.n + " " + fmtv(lo.v) + ", highest " + hi.n + " " + fmtv(hi.v) + ". Use the state lookup to read any state.");
      });
      $("#india-lead").textContent = m.label.replace(" (Census 2011)", "") + ". " + parts.join(". ") + ".";
      var sources = {}; rows.forEach(function (r) { if (r.measure === m.id) sources[r.source_url] = 1; });
      var u = Object.keys(sources)[0];
      $("#india-src").replaceChildren(document.createTextNode((m.single ? "Census 2011. " : "2023-24. ") + "Shared scale from " + (m.unit === "inr" ? "Rs " + inr(sc.lo) + " to Rs " + inr(sc.hi) + " a month" : sc.lo + "% to " + sc.hi + "%") + ". Tamil Nadu, Maharashtra and Uttar Pradesh are labelled. Dashed outlines mark figures based on a small sample. Not shown: " + EXCLUDED.join(" and ") + ". Source: "), el("a", { href: u, target: "_blank", rel: "noopener", text: sourceName(u) }), document.createTextNode("."));
      show(sel);
    }
    var chips = $("#india-chips");
    MAP_MEASURES.forEach(function (x, k) {
      var b = el("button", { type: "button", "aria-pressed": k === 0 ? "true" : "false", text: x.label.replace(" (Census 2011)", "") });
      b.addEventListener("click", function () { m = x; $$("button", chips).forEach(function (q) { q.setAttribute("aria-pressed", q === b ? "true" : "false"); }); paint(); });
      chips.appendChild(b);
    });
    paint();
    if (reduce || !("IntersectionObserver" in window)) host.classList.remove("pre");
    else new IntersectionObserver(function (es, io) { if (es[0].isIntersecting) { host.classList.remove("pre"); io.disconnect(); } }, { threshold: 0.25 }).observe(host);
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
  get("data/facts.json").then(function (rows) { renderAudiences(rows); gapChart(rows); connChart(rows); spreadChart(rows); plaza(rows); }).catch(function () {});
})();
