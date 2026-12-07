/* Mentat Research scroll motion. Four jobs, none decorative: show where you are on the page, bring each block in as it
   is reached, build the how-to timeline as you read it, and count the headline numbers up once.
   Everything is skipped when the visitor asks for reduced motion. */
(function () {
  "use strict";
  var reduced = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  var root = document.documentElement;

  /* 1. page progress: a thin line under the header that fills as you read */
  var bar = document.createElement("div"); bar.className = "progress"; bar.setAttribute("aria-hidden", "true");
  bar.appendChild(document.createElement("i")); document.body.appendChild(bar);

  /* 2. blocks arrive as they are reached, brothers and sisters one after another */
  var SEL = [".sec-head > *", ".how-step", ".how-foot > div", "#crowd .wrap > h2", "#crowd .wrap > .field-lead", ".plaza", ".stat",
    ".india", ".gap", ".conn", "details.all", ".rule", ".steps", ".decisions-grid > *", "#scale .wrap > *:not(.sec-head)",
    "#control .wrap > *:not(.sec-head)", ".closing .wrap > *", ".who", ".why-row"];
  var seen = [], items = [];
  SEL.forEach(function (s) { $$(s).forEach(function (n) { if (seen.indexOf(n) < 0) { seen.push(n); items.push(n); } }); });
  if (!reduced && "IntersectionObserver" in window) {
    var counts = new Map();
    items.forEach(function (n) {
      if (n.classList.contains("reveal")) return;           /* the cards and why-rows already have their own reveal */
      var p = n.parentNode, k = counts.get(p) || 0; counts.set(p, k + 1);
      n.classList.add("rv"); n.style.setProperty("--rd", Math.min(k, 5));
      if (n.matches(".plaza, .steps, .decisions-grid > *, .how-step")) n.classList.add("big");
    });
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } });
    }, { rootMargin: "0px 0px -9% 0px", threshold: 0 });
    $$(".rv").forEach(function (n) { io.observe(n); });
  }

  /* 3. count the headline numbers up, once, when they are reached */
  function countUp(b) {
    var node = null;
    (function walk(n) { n.childNodes.forEach(function (c) { if (node) return; if (c.nodeType === 3 && /\d/.test(c.textContent)) node = c; else if (c.nodeType === 1) walk(c); }); })(b);
    if (!node) return;
    var m = /(\d[\d,]*)/.exec(node.textContent); if (!m) return;
    var end = parseInt(m[1].replace(/,/g, ""), 10), before = node.textContent.slice(0, m.index), after = node.textContent.slice(m.index + m[1].length), t0 = 0;
    function fmt(v) { return Math.round(v).toLocaleString("en-US"); }
    function tick(t) {
      if (!t0) t0 = t; var p = Math.min(1, (t - t0) / 1300), e = 1 - Math.pow(1 - p, 3);
      node.textContent = before + fmt(end * e) + after;
      if (p < 1) requestAnimationFrame(tick);
    }
    node.textContent = before + "0" + after; requestAnimationFrame(tick);
  }
  if (!reduced && "IntersectionObserver" in window) {
    var cio = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { cio.unobserve(e.target); countUp(e.target); } });
    }, { threshold: 0.6 });
    $$(".stat b").forEach(function (b) { cio.observe(b); });
  }

  /* 4. the how-to timeline: a line that fills down the steps, and each number lights when you reach it */
  var steps = $$(".how-step"), list = $(".how-steps");
  var ticking = false;
  function frame() {
    ticking = false;
    var vh = window.innerHeight, h = root.scrollHeight - vh, y = window.scrollY || window.pageYOffset;
    bar.firstChild.style.transform = "scaleX(" + (h > 0 ? Math.min(1, Math.max(0, y / h)) : 0).toFixed(4) + ")";
    if (list && steps.length > 1) {
      var a = $(".how-n", steps[0]).getBoundingClientRect(), z = $(".how-n", steps[steps.length - 1]).getBoundingClientRect();
      var top = a.top + a.height / 2, len = (z.top + z.height / 2) - top, line = vh * 0.58;
      list.style.setProperty("--hl", len.toFixed(1) + "px");
      list.style.setProperty("--hp", (reduced ? 1 : Math.min(1, Math.max(0, (line - top) / len))).toFixed(4));
      steps.forEach(function (s) { var r = $(".how-n", s).getBoundingClientRect(); s.classList.toggle("reached", reduced || r.top + r.height / 2 < line); });
    }
  }
  function onScroll() { if (!ticking) { ticking = true; requestAnimationFrame(frame); } }
  window.addEventListener("scroll", onScroll, { passive: true }); window.addEventListener("resize", onScroll);
  frame();
})();
