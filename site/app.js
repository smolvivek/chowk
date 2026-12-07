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
    var ORDER = STATES.concat(["All India"]);
    function pair(measure, region) {
      var u = null, r = null, src = null, period = "";
      rows.forEach(function (x) {
        if (x.measure !== measure || x.region !== region) return;
        if (x.area === "urban") u = x.value; if (x.area === "rural") r = x.value;
        src = x.source_url; period = x.period;
      });
      return u == null || r == null ? null : { u: u, r: r, src: src, period: period };
    }
    function num(unit, v) { return unit === "pct" ? v.toFixed(1) + "%" : "Rs " + inr(v); }
    function short(unit, v) { return unit === "pct" ? v.toFixed(1) + "%" : inr(v); }
    function b(t) { return el("b", { text: t }); }

    function writeLead(view) {
      var all = [], msg;
      VIEWS[view].groups.forEach(function (g) {
        ORDER.forEach(function (st) { var p = pair(g[0], st); if (p) all.push({ st: st, g: g, p: p, gap: p.u - p.r, ratio: p.u / p.r }); });
      });
      lead.replaceChildren();
      if (view === "access") {
        all.sort(function (x, y) { return y.gap - x.gap; });
        var hi = all[0], lo = all[all.length - 1];
        lead.appendChild(document.createTextNode("The widest gap is in " + hi.st + ", for " + hi.g[1].toLowerCase() + ": "));
        lead.appendChild(b(hi.p.u.toFixed(1) + "%")); lead.appendChild(document.createTextNode(" in towns against "));
        lead.appendChild(b(hi.p.r.toFixed(1) + "%")); lead.appendChild(document.createTextNode(" in villages, " + hi.gap.toFixed(1) + " points. The narrowest is in " + lo.st + ", for " + lo.g[1].toLowerCase() + ": " + lo.gap.toFixed(1) + " points. An audience built from the state average would hide both."));
      } else {
        var st3 = all.filter(function (x) { return x.st !== "All India"; }).sort(function (x, y) { return y.ratio - x.ratio; });
        var a = st3[0], z = st3[st3.length - 1];
        lead.appendChild(document.createTextNode("In " + a.st + " a person in a town spends "));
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
      srcEl.appendChild(document.createTextNode(" (" + Object.keys(periods).join(", ") + "). The scale starts at " + (view === "access" ? "30%" : "Rs 2,000") + ", not zero, because each dot marks a position. Hover or focus a row for the exact figures."));
    }
    $$("button", seg).forEach(function (btn) {
      btn.addEventListener("click", function () {
        $$("button", seg).forEach(function (x) { x.setAttribute("aria-pressed", x === btn ? "true" : "false"); });
        hideTip(); render(btn.getAttribute("data-view"));
      });
    });
    window.addEventListener("scroll", hideTip, { passive: true });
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
      if (k >= shown) row.hidden = true;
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
  var GRID = [
    ["Jammu and Kashmir",2,0,"JK"],["Ladakh",3,0,"LA"],["Punjab",2,1,"PB"],["Himachal Pradesh",3,1,"HP"],["Uttarakhand",4,1,"UK"],
    ["Chandigarh",1,2,"CH","NFHS-6 suppresses its rural men's internet figure (too few cases), so Awam does not list it."],
    ["Haryana",2,2,"HR"],["Delhi",3,2,"DL"],["Uttar Pradesh",4,2,"UP"],["Bihar",5,2,"BR"],["Sikkim",6,2,"SK"],["Arunachal Pradesh",8,2,"AR"],
    ["Rajasthan",2,3,"RJ"],["Madhya Pradesh",3,3,"MP"],["Chhattisgarh",4,3,"CG"],["Jharkhand",5,3,"JH"],["West Bengal",6,3,"WB"],["Assam",7,3,"AS"],["Nagaland",8,3,"NL"],
    ["Gujarat",1,4,"GJ"],["Dadra and Nagar Haveli and Daman and Diu",2,4,"DD"],["Maharashtra",3,4,"MH"],["Telangana",4,4,"TS"],["Odisha",5,4,"OD"],["Meghalaya",7,4,"ML"],
    ["Manipur",8,4,"MN","The NFHS-6 fact sheets in this release have no Manipur sheet, so Awam does not list it."],
    ["Goa",3,5,"GA"],["Andhra Pradesh",4,5,"AP"],["Tripura",7,5,"TR"],["Mizoram",8,5,"MZ"],
    ["Karnataka",3,6,"KA"],["Puducherry",5,6,"PY"],["Lakshadweep",2,7,"LD"],["Kerala",3,7,"KL"],["Tamil Nadu",4,7,"TN"],["Andaman and Nicobar Islands",7,7,"AN"]
  ];
  window.AWAM_GRID = GRID;
  var MAP_MEASURES = [
    { id: "women_with_mobile_they_use", label: "Women with a mobile phone they use themselves", unit: "pct" },
    { id: "women_ever_used_internet", label: "Women who have ever used the internet", unit: "pct" },
    { id: "men_ever_used_internet", label: "Men who have ever used the internet", unit: "pct" },
    { id: "women_10plus_years_schooling", label: "Women with 10 or more years of schooling", unit: "pct" },
    { id: "monthly_per_capita_consumption_without_imputation", label: "Spending per person per month", unit: "inr" },
    { id: "urban_population_share", label: "Share of people living in towns and cities (Census 2011)", unit: "pct", single: true }
  ];
  /* five equal-width steps of one hue; the middle of the lightness range is skipped so the figure on each tile always reads */
  var STEP_L = [0.95, 0.86, 0.76, 0.45, 0.33];
  function stepColor(i) { return "oklch(" + STEP_L[i] + " " + (0.03 + i * 0.022).toFixed(3) + " 190)"; }
  function indiaMap(rows) {
    var host = $("#tiles"); if (!host) return;
    var idx = {}; rows.forEach(function (r) { idx[r.region + "|" + r.measure + "|" + r.area] = r; });
    var m = MAP_MEASURES[0], grp = "urban", tiles = [], view = "map", first = true;
    var covered = GRID.filter(function (g) { return !g[4]; }).length;
    $("#india-lead").textContent = "Figures for " + covered + " of India's " + GRID.length + " states and union territories, from NFHS-6, HCES and Census 2011. Two are left out and shown with a dashed edge, with the reason on hover.";
    host.style.setProperty("--cols", 9);
    GRID.forEach(function (g) {
      var b = el("button", { "class": "tile" + (g[4] ? " off" : ""), type: "button" });
      if (g[4]) b.setAttribute("aria-disabled", "true");
      b.style.gridColumn = g[1] + 1; b.style.gridRow = g[2] + 1;
      b.appendChild(el("span", { "class": "rk", "aria-hidden": "true" })); b.appendChild(el("span", { "class": "tc", text: g[3] })); b.appendChild(el("span", { "class": "tv", text: g[4] ? "–" : "" })); b.appendChild(el("span", { "class": "sr", text: g[4] ? ". " + g[0] + ": no figures. " + g[4] : "" }));
      var rec = { g: g, node: b, home: [g[1] + 1, g[2] + 1] };

      b.addEventListener("mouseenter", function () { read(rec); }); b.addEventListener("focus", function () { read(rec); });
      tiles.push(rec); host.appendChild(b);
    });
    function val(name, area) { var r = idx[name + "|" + m.id + "|" + area]; return r ? r : null; }
    function fmtv(v) { return m.unit === "inr" ? "Rs " + inr(v) : v.toFixed(1) + "%"; }
    function read(rec) {
      var g = rec.g, out = $("#india-read");
      if (g[4]) { out.textContent = g[0] + ": " + g[4]; return; }
      var parts = [];
      if (m.single) { var s = val(g[0], "urban"); parts.push(s ? fmtv(s.value) + " live in towns and cities" : "no figure"); }
      else [["urban", "Town or city"], ["rural", "Village"], ["total", "Whole state"]].forEach(function (a) { var r = val(g[0], a[0]); if (r) parts.push(a[1] + " " + fmtv(r.value) + (r.caution ? " (small sample)" : "")); });
      out.textContent = g[0] + ": " + m.label.toLowerCase() + ". " + parts.join(", ") + ".";
    }
    var COLS = 9, reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
    function place(animate) {
      var before = animate && !reduce ? tiles.map(function (t) { return t.node.getBoundingClientRect(); }) : null;
      var order = null;
      if (view === "rank") {
        order = tiles.slice().sort(function (p, q) {
          if (p.g[4] || q.g[4]) return (p.g[4] ? 1 : 0) - (q.g[4] ? 1 : 0);
          if (p.v == null || q.v == null) return (p.v == null ? 1 : 0) - (q.v == null ? 1 : 0);
          return q.v - p.v;
        });
      }
      tiles.forEach(function (t) {
        var c, r;
        if (order) { var k = order.indexOf(t); c = k % COLS + 1; r = Math.floor(k / COLS) + 1; t.rank = t.g[4] ? null : k + 1; }
        else { c = t.home[0]; r = t.home[1]; t.rank = null; }
        t.node.style.gridColumn = c; t.node.style.gridRow = r;
        $(".rk", t.node).textContent = t.rank ? t.rank : "";
      });
      host.classList.toggle("ranked", view === "rank");
      if (!before) return;
      tiles.forEach(function (t, i) {
        var a = before[i], b = t.node.getBoundingClientRect(), dx = a.left - b.left, dy = a.top - b.top;
        if (!dx && !dy) return;
        t.node.style.transition = "none"; t.node.style.transform = "translate(" + dx + "px," + dy + "px)";
        t.node.getBoundingClientRect();
        var d = 420 + Math.min(300, Math.hypot(dx, dy) * 0.9);
        t.node.style.transition = "transform " + d + "ms cubic-bezier(.2,.7,.2,1)"; t.node.style.transform = "";
      });
      setTimeout(function () { tiles.forEach(function (t) { t.node.style.transition = ""; }); }, 800);
    }
    function paint() {
      var area = m.single ? "urban" : grp, vals = [];
      tiles.forEach(function (t) { if (t.g[4]) return; var r = val(t.g[0], area); t.v = r ? r.value : null; t.caution = r && r.caution; if (r) vals.push(r.value); });
      var lo = Math.min.apply(null, vals), hi = Math.max.apply(null, vals), w = (hi - lo) / 5 || 1;
      tiles.forEach(function (t) {
        if (t.g[4]) return;
        var i = t.v == null ? null : Math.min(4, Math.floor((t.v - lo) / w));
        t.node.style.background = i == null ? "transparent" : stepColor(i);
        t.node.style.color = i == null ? "var(--muted)" : (i < 3 ? "#202020" : "#ffffff");
        $(".tv", t.node).textContent = t.v == null ? "–" : (m.unit === "inr" ? (t.v / 1000).toFixed(1) + "k" : Math.round(t.v));
        $(".sr", t.node).textContent = ". " + t.g[0] + ", " + m.label.toLowerCase() + ": " + (t.v == null ? "no figure" : fmtv(t.v) + (t.caution ? ", small sample" : ""));
      });
      place(!first && view === "rank");
      var key = $("#india-key"); key.replaceChildren();
      key.appendChild(el("span", { text: m.unit === "inr" ? "Rs " + inr(lo) : lo.toFixed(0) + "%" }));
      for (var k = 0; k < 5; k++) { var sw = el("i", {}); sw.style.background = stepColor(k); key.appendChild(sw); }
      key.appendChild(el("span", { text: m.unit === "inr" ? "Rs " + inr(hi) : hi.toFixed(0) + "%" }));
      $("#india-seg").hidden = !!m.single;
      var tb = $$("#india-seg button"); tb.forEach(function (b) { var dis = m.id.indexOf("consumption") > -1 && b.getAttribute("data-g") === "total"; b.disabled = dis; });
      var sources = {}; rows.forEach(function (r) { if (r.measure === m.id) sources[r.source_url] = 1; });
      var u = Object.keys(sources)[0];
      $("#india-src").replaceChildren(document.createTextNode((m.single ? "Census 2011, " : "2023-24, ") + (m.unit === "inr" ? "rupees per person per month, shown in thousands. " : "percent. ") + "Equal-width steps from the lowest to the highest state shown. Tiles are placed roughly where states are; they are not a map of borders. Source: "), el("a", { href: u, target: "_blank", rel: "noopener", text: sourceName(u) }), document.createTextNode(". Small-sample figures are marked on hover."));
    }
    var chips = $("#india-chips");
    MAP_MEASURES.forEach(function (x, k) {
      var b = el("button", { type: "button", "aria-pressed": k === 0 ? "true" : "false", text: x.label.replace(" (Census 2011)", "") });
      b.addEventListener("click", function () {
        m = x; if (m.id.indexOf("consumption") > -1 && grp === "total") { grp = "urban"; $$("#india-seg button").forEach(function (q) { q.setAttribute("aria-pressed", q.getAttribute("data-g") === "urban" ? "true" : "false"); }); }
        $$("button", chips).forEach(function (q) { q.setAttribute("aria-pressed", q === b ? "true" : "false"); }); paint();
      });
      chips.appendChild(b);
    });
    $$("#india-seg button").forEach(function (b) { b.addEventListener("click", function () { if (b.disabled) return; grp = b.getAttribute("data-g"); $$("#india-seg button").forEach(function (q) { q.setAttribute("aria-pressed", q === b ? "true" : "false"); }); paint(); }); });
    $$("#india-view button").forEach(function (b) { b.addEventListener("click", function () { var v = b.getAttribute("data-v"); if (v === view) return; view = v; $$("#india-view button").forEach(function (q) { q.setAttribute("aria-pressed", q === b ? "true" : "false"); }); place(true); $("#india-read").textContent = v === "rank" ? "Ranked from the highest state to the lowest. Hover or focus a tile to read its figures." : "Hover or focus a state to read its figures."; }); });
    paint(); first = false;
    /* entrance: tiles sweep in from the north, once, when the map scrolls into view */
    if (!reduce && "IntersectionObserver" in window) {
      host.classList.add("pre");
      tiles.forEach(function (t) { t.node.style.setProperty("--d", (t.home[1] * 38 + t.home[0] * 14) + "ms"); });
      new IntersectionObserver(function (es, io) { if (es[0].isIntersecting) { host.classList.remove("pre"); io.disconnect(); } }, { threshold: 0.2 }).observe(host);
    }
  }

  /* ---------------------------------------------------------------- plaza */
  function plaza(rows) {
    var cv = $("#plaza"), ctx = cv.getContext("2d");
    var URBAN_SHARE = [0.484, 0.452, 0.223];            // Census 2011, from data/state_facts.csv
    rows.forEach(function (r) {
      if (r.measure === "urban_population_share") URBAN_SHARE[STATES.indexOf(r.region)] = r.value / 100;
    });
    var W = 0, H = 0, dpr = 1, dots = [], colors = {}, start = 0, ripple = null, nextRipple = 0;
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
      var n = W < 520 ? 90 : W < 900 ? 200 : 330;
      var R = Math.min(W / 6 - 12, (H - 60) / 2);
      brand.x = W / 2; brand.y = H - 18;
      dots = [];
      for (var s = 0; s < 3; s++) {
        var rnd = rng(11 + s * 101), cx = W * (2 * s + 1) / 6, cy = (H - 24) / 2;
        for (var k = 0; k < n; k++) {
          var a = rnd() * Math.PI * 2, rad = R * Math.sqrt(rnd());
          dots.push({
            state: s, urban: rnd() < URBAN_SHARE[s],
            hx: cx + Math.cos(a) * rad, hy: cy + Math.sin(a) * rad,
            sx: rnd() * W, sy: rnd() * H, delay: rnd() * 700, phase: rnd() * 6.28, hit: -1e9, react: false
          });
        }
      }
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
      var region = STATES[state], area = urban ? "urban" : "rural", out = [];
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
        el("b", { text: STATES[d.state] + ", " + (d.urban ? "town or city" : "village") }),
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
  get("data/facts.json").then(function (rows) { renderAudiences(rows); gapChart(rows); connChart(rows); indiaMap(rows); plaza(rows); }).catch(function () {});
})();
