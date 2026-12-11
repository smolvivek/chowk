"use strict";
// All model and dataset text goes in through textContent, never as HTML.
const $ = id => document.getElementById(id);
const NAME = new URLSearchParams(location.search).get("name") || "";
let R = null;
if (NAME) { document.getElementById("back").href = "/#history"; document.getElementById("back").textContent = "Past runs"; document.getElementById("rep").hidden = true; }
const cv = $("c"), g = cv.getContext("2d");
const INK = "#eeece6", RED = "#ff3d12", GREEN = "#19e38c", BG = "#0a0a0a";
const COL = { pos: GREEN, neg: RED, neu: INK, none: "#7c7a75" };   // none: reacted, but no mood was given
const MONO = '10px "SF Mono",Menlo,monospace', SANS = '"Helvetica Neue",Helvetica,Arial,sans-serif';
const tone = s => s === null ? "none" : s > 0 ? "pos" : s < 0 ? "neg" : "neu";
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const lerp = (a, b, t) => a + (b - a) * t;
const expo = t => t >= 1 ? 1 : 1 - Math.pow(2, -10 * t);
const snap = t => t < .5 ? 8 * t ** 4 : 1 - Math.pow(-2 * t + 2, 4) / 2;

// ---------- people, placed inside their state
const paths = {};
const probe = document.createElement("canvas").getContext("2d");
const P = [], byId = new Map(), crowd = [], roles = [];
function addPeople(rows) {
  for (const [id, kind, state, handle, gender, age, area] of rows) {
    if (byId.has(id)) continue;
    const p = { id, kind, state, handle, gender, age, area, seenAt: null, mood: null, hit: -9, log: [], home: [0, 0], end: [0, 0] };
    if (kind === "persona") {
      const [, box, pt] = R.states[state] || [null, [0, 0, 1, 1], [0, 0]];
      const [x0, y0, w, h] = box;
      let found = null;
      for (let i = 0; i < 300 && !found && paths[state]; i++) {
        const x = x0 + rnd() * w, y = y0 + rnd() * h;
        if (probe.isPointInPath(paths[state], x, y)) found = [x, y];
      }
      p.geo = found || [pt[0] + (rnd() - .5) * 50, pt[1] + (rnd() - .5) * 50];
      p.delay = rnd();
      crowd.push(p);
    } else if (kind !== "brand") roles.push(p);
    P.push(p); byId.set(id, p);
  }
}

// ---------- the script: a saved run is timed in advance, a live one as answers arrive
const T_AD = 3.8, T_FIRST = 6.2, BINS = 96;
let EV = [], ROWS = [], live = false, over = false, T_END = Infinity, T_STOP = Infinity, tail = T_FIRST, bins, span, job = null;
const item = (e, t) => ({ t, r: e[0], who: byId.get(e[1]), act: e[2], to: e[3] === null ? null : byId.get(e[3]), s: e[4], text: e[5], onAd: !!e[6] });
const known = rows => rows.filter(e => byId.has(e[1]));
function timed(rows) {
  EV = [];
  const rounds = [...new Set(rows.map(e => e[0]))].sort((a, b) => a - b);
  const later = Math.min(9, Math.max(1.6, 18 / Math.max(1, rounds.length - 1))), gap = rounds.length > 6 ? .3 : 2;
  let a = T_FIRST, end = T_FIRST;
  rounds.forEach((r, n) => {
    const b = a + (n ? later : 12), bursts = [];
    for (const e of rows.filter(e => e[0] === r)) {
      const st = byId.get(e[1]).state, last = bursts[bursts.length - 1];
      if (last && last.st === st && last.list.length < 10) last.list.push(e); else bursts.push({ st, list: [e] });
    }
    bursts.forEach((burst, i) => {
      const x = i / bursts.length, at = a + (b - a) * (n === 0 ? Math.pow(x, .6) : x);
      burst.list.forEach((e, j) => EV.push(item(e, at + j * .045 + rnd() * .12)));
    });
    end = b; a = b + gap;
  });
  EV.sort((a, b) => a.t - b.t);
  T_END = end + 2; T_STOP = T_END + 7; span = T_END;
}
// Everything not yet shown is spread over the next few seconds, so the screen never falls far behind.
function arrive(rows) {
  if (!rows.length) return;
  for (const e of rows) EV.push(item(e, 0));
  const step = clamp(8 / (EV.length - next), .002, .08);
  let at = Math.max(clock + .05, T_FIRST);
  for (let i = next; i < EV.length; i++, at += step) EV[i].t = at;
  tail = at;
}
function count(e) {
  if (e.s === null) return;
  while (e.t >= span) {
    bins = bins.map((_, i) => { const a = bins[2 * i], b = bins[2 * i + 1];
      return a ? { pos: a.pos + b.pos, neu: a.neu + b.neu, neg: a.neg + b.neg } : { pos: 0, neu: 0, neg: 0 }; });
    span *= 2;
  }
  bins[Math.floor(e.t / span * BINS)][tone(e.s)]++;
}

// ---------- layout
let W, H, DPR, scale, ox, oy, AD, U, MAP;
function layout() {
  DPR = Math.min(2, devicePixelRatio || 1); W = innerWidth; H = innerHeight;
  cv.width = W * DPR; cv.height = H * DPR; cv.style.width = W + "px"; cv.style.height = H + "px";
  U = clamp(W * .0135, 12, 24);
  const narrow = W <= 860;                       // a phone: the side panels are hidden, so the map takes the width
  MAP = narrow ? { l: U, r: W - U, t: U + 60, b: H - 136 } : { l: W * .2 + U * 2, r: W * .8 - U * 2, t: U + 52, b: H - 136 };
  if (!crowd.length) return;
  const boxes = Object.values(R.states).map(s => s[1]);
  const x0 = Math.min(...boxes.map(b => b[0])), x1 = Math.max(...boxes.map(b => b[0] + b[2]));
  const y0 = Math.min(...boxes.map(b => b[1])), y1 = Math.max(...boxes.map(b => b[1] + b[3]));
  scale = Math.min((MAP.r - MAP.l - 30) / (x1 - x0), (MAP.b - MAP.t - 20) / (y1 - y0));
  ox = (MAP.l + MAP.r) / 2 - (x0 + x1) / 2 * scale; oy = (MAP.t + MAP.b) / 2 - (y0 + y1) / 2 * scale;
  for (const p of crowd) p.home = [p.geo[0] * scale + ox, p.geo[1] * scale + oy];
  AD = [MAP.l + 14, MAP.t + (MAP.b - MAP.t) * .44];
  roles.forEach((p, i) => p.home = [MAP.l + 14 + (i % 6) * 17, MAP.b - 22 + Math.floor(i / 6) * 14]);
  if (byId.has(0)) byId.get(0).home = AD;
  verdictSpots();
}
// where the result starts: below the headline, however short the screen is
const resultTop = () => Math.max(H * .27, U + 52 + 2.2 * clamp(W * .035, 26, 62) + 34);
// the ending: every person becomes one square in a bar chart
function verdictSpots() {
  const first = new Map();
  for (const e of EV) if (e.onAd && e.act && e.who.kind === "persona" && !first.has(e.who.id)) first.set(e.who.id, tone(e.s));
  const groups = { pos: [], neu: [], neg: [], none: [], quiet: [] };
  for (const p of crowd) groups[first.get(p.id) || "quiet"].push(p);
  const colW = (W - U * 4) / 3, floor = H - 212, most = Math.max(groups.pos.length, groups.neu.length, groups.neg.length, 1);
  const room = floor - (resultTop() + Math.min(W * .065, H * .12) + 28);
  let cell = 40, cols;
  for (; cell > 3; cell -= .5) { cols = Math.floor(colW / cell); if (Math.ceil(most / cols) * cell <= room) break; }
  ["pos", "neu", "neg"].forEach((k, c) => groups[k].forEach((p, i) =>
    p.end = [U + c * (colW + U) + (i % cols) * cell + 3, floor - Math.floor(i / cols) * cell]));
  const per = Math.floor((W - U * 2) / 5);
  [...groups.none, ...groups.quiet].forEach((p, i) => p.end = [U + (i % per) * 5 + 2, H - 170 + Math.floor(i / per) * 6]);
  verdictSpots.v = { count: Object.fromEntries(Object.entries(groups).map(([k, v]) => [k, v.length])), colW, floor, cell, cols };
}

// ---------- state that builds up as the clock runs
let clock = 0, next = 0, playing = true, speed = 1;
let fx, links, flashes, tally, cards, lastCard, turn, byState, locks, shownText, round, turnedAt;
function reset() {
  clock = 0; next = 0; fx = []; links = []; flashes = {}; cards = []; lastCard = 0; turn = 0; byState = new Map(); locks = []; shownText = null; round = 0; turnedAt = -9;
  tally = { seen: new Set(), reacted: new Set(), said: 0 };
  bins = Array.from({ length: BINS }, () => ({ pos: 0, neu: 0, neg: 0 }));
  for (const p of P) Object.assign(p, { seenAt: null, mood: null, hit: -9, log: [] });
  $("feed").replaceChildren(); $("person").style.display = "none"; $("big").className = "";
  for (const row of $("states").children) row.style.visibility = "hidden";
}
function apply(e) {
  const p = e.who, isP = p.kind === "persona";
  if (e.r > round) { round = e.r; turnedAt = e.t; }
  if (isP && p.seenAt === null) { p.seenAt = e.t; tally.seen.add(p.id); }
  if (!e.act) return;
  const k = tone(e.s);
  p.log.push(e); p.hit = e.t; count(e);
  if (isP) {
    tally.reacted.add(p.id);
    if (e.onAd && p.mood === null) p.mood = k;
    let s = byState.get(p.state);
    if (!s) byState.set(p.state, s = { name: p.state, pos: 0, neu: 0, neg: 0, none: 0, n: 0 });
    s[k]++; s.n++;
    flashes[p.state] = { t: e.t, c: k };
  }
  if (e.text) tally.said++;
  const to = e.onAd ? byId.get(0) : e.to;
  if (to && to !== p && to.home) links.push({ a: p, b: to, t: e.t, c: k, dur: .5 + rnd() * .3, strong: !!e.text });
  fx.push({ p, t: e.t, c: k, big: !!e.text, like: e.act === 1 || e.act === 2 });
  if (isP && e.text && e.text.length < 120 && e.t - lastCard > 1.4 && e.t < T_END - 1.5) card(e);
}
function card(e) {
  const want = ["pos", "neg", "neu", "pos", "neg"][turn % 5], k = tone(e.s);
  if (k !== want && e.t - lastCard < 2.6) return;
  turn++; lastCard = e.t;
  const el = document.createElement("div"); el.className = "say"; el.style.setProperty("--c", COL[k]);
  const meta = document.createElement("div"); meta.className = "k";
  const a = document.createElement("span"); a.textContent = `${String(turn).padStart(3, "0")} · ${e.who.state}, ${e.who.age}`;
  const b = document.createElement("em"); b.textContent = { pos: "+ pos", neu: "= neu", neg: "– neg", none: "no mood" }[k];
  meta.append(a, b);
  const q = document.createElement("p"); q.textContent = e.text;
  el.append(meta, q); $("feed").prepend(el);
  cards.unshift(el); cards.splice(4).forEach(x => x.remove());
  let top = 0; for (const c of cards) { c.style.top = top + "px"; c.style.position = "absolute"; c.style.opacity = 1 - cards.indexOf(c) * .22; top += c.offsetHeight + 16; }
  locks.push({ p: e.who, c: k, t: e.t, n: turn });
}
const describe = p => p.kind === "persona" ? `${p.state} · ${p.gender}, ${p.age}, ${p.area}` : `@${p.handle} · scripted account`;

function headline(text) {
  if (shownText === text) return;
  shownText = text;
  const b = $("big"); b.classList.remove("on");
  if (!text) return;
  b.replaceChildren(...text.split("|").flatMap(line => { const s = document.createElement("span"); s.textContent = line; return [s, document.createElement("br")]; }));
  void b.offsetWidth; b.classList.add("on");
}
function story(t) {
  const done = t >= T_END;
  if (t > .4 && t < 3.4) headline(`${R.total.toLocaleString()} people.|Simulated.`);
  else if (t >= T_AD && t < 6.4) headline("Ad released.");
  else if (t >= T_END + .5) headline("First reaction|to the ad.");
  else if (!done && t - turnedAt < 2.2 && (round === 2 || round === 3)) headline(round === 2 ? "They start|replying." : "It spreads.");
  else headline("");
  let phase = t < T_AD ? "Standby" : done ? "Result" : round ? `Round ${round}` : "Release";
  if (live && !over && job && job.busy) phase = `${job.label}${job.total ? ` ${job.done.toLocaleString()} of ${job.total.toLocaleString()}` : ""}`;
  $("phase").textContent = phase;
  $("mode").textContent = R.demo ? "Demo — dice rolls and placeholder text" : live ? "Simulated — live" : "Simulated — replay of a saved run";
  $("stop").hidden = !(live && !over);
  document.body.classList.toggle("verdict", done);
}

// ---------- drawing
function where(p, t) {
  if (p.kind !== "persona") return p.home;
  // boot: people slide in along rows, then columns, and lock onto their coordinates
  const k = clamp((t - .15 - p.delay * 1.3) / 1.4);
  const sx = MAP.l + ((p.id * 37) % 61) / 60 * (MAP.r - MAP.l), sy = MAP.t + ((p.id * 17) % 43) / 42 * (MAP.b - MAP.t);
  let x = lerp(sx, p.home[0], snap(clamp(k * 1.7))), y = lerp(sy, p.home[1], snap(clamp(k * 1.7 - .7)));
  if (t > T_END) {
    const m = clamp((t - T_END - p.delay * 1.2) / 1.5);
    x = lerp(x, p.end[0], snap(clamp(m * 1.6))); y = lerp(y, p.end[1], snap(clamp(m * 1.6 - .6)));
  }
  return [x, y];
}
const sq = (x, y, s) => g.fillRect(x - s / 2, y - s / 2, s, s);
function line(x1, y1, x2, y2) { g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); }
function draw(t) {
  g.setTransform(DPR, 0, 0, DPR, 0, 0);
  g.globalAlpha = 1; g.fillStyle = BG; g.fillRect(0, 0, W, H);
  const mapA = 1 - clamp((t - T_END) / .6);

  // measuring grid
  if (mapA > 0) {
    g.strokeStyle = INK; g.lineWidth = 1; g.font = MONO; g.fillStyle = INK;
    const cw = (MAP.r - MAP.l) / 6, rh = (MAP.b - MAP.t) / 6, grow = expo(clamp(t / 1.4));
    for (let i = 0; i <= 6; i++) {
      g.globalAlpha = .08 * mapA;
      line(MAP.l + i * cw, MAP.t, MAP.l + i * cw, MAP.t + (MAP.b - MAP.t) * grow);
      line(MAP.l, MAP.t + i * rh, MAP.l + (MAP.r - MAP.l) * grow, MAP.t + i * rh);
      if (i < 6) { g.globalAlpha = .35 * mapA; g.fillText("ABCDEF"[i], MAP.l + i * cw + 4, MAP.t + 13); g.fillText("0" + (i + 1), MAP.r - 16, MAP.t + i * rh + 26); }
    }
    // the map: hairlines; a state that speaks is hatched in its colour
    g.save(); g.translate(ox, oy); g.scale(scale, scale);
    for (const [n, path] of Object.entries(paths)) {
      const f = flashes[n], k = f ? clamp(1 - (t - f.t) / .7) : 0;
      if (k) { g.globalAlpha = k * .3 * mapA; g.fillStyle = COL[f.c]; g.fill(path); }
      g.globalAlpha = (k ? .35 + k * .65 : .26) * mapA * clamp((t - 1.2) / .8);
      g.strokeStyle = k ? COL[f.c] : INK; g.lineWidth = (k ? 1.5 : .7) / scale; g.stroke(path);
    }
    g.restore();
  }

  // release: a scan bar crosses the country, with straight lines to the first viewers
  const scan = (t - T_AD) / 2;
  const scanX = lerp(MAP.l, MAP.r, snap(clamp(scan)));
  if (t >= T_AD && t < T_END) {
    const k = expo(clamp((t - T_AD) / .5));
    g.globalAlpha = 1; g.fillStyle = INK; sq(AD[0], AD[1], 18 * k);
    g.strokeStyle = INK; g.lineWidth = 1; g.strokeRect(AD[0] - 16 * k, AD[1] - 16 * k, 32 * k, 32 * k);
    g.font = MONO; g.fillText("THE AD", AD[0] - 16, AD[1] + 32);
    g.globalAlpha = .5; g.fillText("SCRIPTED ACCOUNTS", MAP.l + 10, MAP.b - 34);
    for (const p of roles) { g.globalAlpha = t - p.hit < .6 ? 1 : .4; g.fillStyle = INK; sq(...p.home, t - p.hit < .6 ? 11 : 6); }
  }
  if (scan > 0 && scan < 1) {
    g.globalAlpha = 1; g.strokeStyle = RED; g.lineWidth = 2; line(scanX, MAP.t, scanX, MAP.b);
    for (let i = 1; i < 30; i++) { g.globalAlpha = .3 * (1 - i / 30); line(scanX - i * 3, MAP.t, scanX - i * 3, MAP.b); }
    g.globalAlpha = .45; g.lineWidth = .7; g.strokeStyle = INK;
    crowd.forEach((p, i) => { if (i % 7 === 0 && Math.abs(p.home[0] - scanX) < 60) line(AD[0], AD[1], ...p.home); });
  }

  // replies: right-angled traces that draw, then retract
  links = links.filter(l => t - l.t < l.dur + .35);
  for (const l of links) {
    const a = where(l.a, t), b = where(l.b, t);
    const horiz = Math.abs(b[0] - a[0]), vert = Math.abs(b[1] - a[1]), total = horiz + vert || 1;
    const at = u => { const d = u * total; return d <= horiz ? [a[0] + Math.sign(b[0] - a[0]) * d, a[1]] : [b[0], a[1] + Math.sign(b[1] - a[1]) * (d - horiz)]; };
    const head = snap(clamp((t - l.t) / l.dur)), tail = snap(clamp((t - l.t - .3) / l.dur)), corner = horiz / total;
    g.globalAlpha = (l.strong ? .75 : .35) * mapA; g.strokeStyle = COL[l.c]; g.lineWidth = 1;
    g.beginPath(); g.moveTo(...at(tail)); if (tail < corner && head > corner) g.lineTo(...at(corner)); g.lineTo(...at(head)); g.stroke();
    g.globalAlpha = mapA; g.fillStyle = COL[l.c]; if (head < 1) sq(...at(head), l.strong ? 4 : 3);
  }

  // the crowd: one square per person
  const base = Math.max(2, Math.min(W, H) * .0036);
  for (const p of crowd) {
    const [x, y] = where(p, t);
    const since = t - p.hit, pop = since < .35 ? 1 - expo(since / .35) : 0;
    const scanned = scan > 0 && scan < 1 && Math.abs(p.home[0] - scanX) < 14;
    let size = p.mood ? base * 2 : p.seenAt !== null ? base * 1.3 : base;
    if (t > T_END) size = lerp(size, p.mood && p.mood !== "none" ? Math.max(3, verdictSpots.v.cell - 2.5) : 3, clamp((t - T_END - 1) / 1));
    g.globalAlpha = p.mood ? 1 : p.seenAt !== null ? .75 : .32;
    g.fillStyle = scanned ? RED : p.mood ? COL[p.mood] : INK;
    sq(x, y, size + pop * 12 + (scanned ? 4 : 0));
  }

  // hits: a frame that snaps shut around the person
  fx = fx.filter(f => t - f.t < .7);
  for (const f of fx) {
    const u = (t - f.t) / .5; if (u >= 1 || t > T_END) continue;
    const [x, y] = where(f.p, t), r = lerp(f.big ? 26 : 14, 5, expo(u));
    g.globalAlpha = 1 - u * u; g.strokeStyle = COL[f.c]; g.lineWidth = 1;
    g.strokeRect(x - r, y - r, r * 2, r * 2);
    if (f.like) { g.fillStyle = COL[f.c]; g.font = MONO; g.fillText("+1", x + 7, y - 6 - u * 16); }
  }

  // target lock on whoever is being quoted, tied to the feed by a hairline
  locks = locks.filter(l => t - l.t < 1.4);
  const lock = locks[locks.length - 1];
  if (lock && t < T_END) {
    const [x, y] = where(lock.p, t), u = expo(clamp((t - lock.t) / .5)), out = 1 - clamp((t - lock.t - 1.1) / .3);
    const r = lerp(70, 12, u), top = $("feed").getBoundingClientRect().top + 6, fx0 = W - U - W * .2;
    g.globalAlpha = out; g.strokeStyle = COL[lock.c]; g.lineWidth = 1.5;
    for (const [dx, dy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      g.beginPath(); g.moveTo(x + dx * r, y + dy * (r - 7)); g.lineTo(x + dx * r, y + dy * r); g.lineTo(x + dx * (r - 7), y + dy * r); g.stroke();
    }
    g.lineWidth = 1; g.globalAlpha = .22 * out;
    line(MAP.l, y, lerp(MAP.l, MAP.r, u), y); line(x, MAP.t, x, lerp(MAP.t, MAP.b, u));
    g.globalAlpha = .8 * out; const elbow = MAP.r - 6;
    g.beginPath(); g.moveTo(x + r, y); g.lineTo(lerp(x + r, elbow, u), y); if (u > .9) { g.lineTo(fx0 - 10, top); g.lineTo(fx0 - 3, top); } g.stroke();
    g.fillStyle = COL[lock.c]; g.font = MONO; g.fillText(`${String(lock.n).padStart(3, "0")} ${lock.p.state.toUpperCase()}`, x + r + 4, y - r + 3);
  }

  // result: the percentages are the report's own when it has them
  if (t > T_END + 1.4) {
    const v = verdictSpots.v, grow = expo(clamp((t - T_END - 1.4) / 1.6));
    const total = v.count.pos + v.count.neu + v.count.neg;
    const sampled = crowd.length < R.total ? ` OF ${crowd.length.toLocaleString()} SHOWN` : "";
    if (!total) {
      g.globalAlpha = 1; g.fillStyle = INK; g.font = `700 ${Math.round(Math.min(W * .035, H * .06))}px ${SANS}`;
      g.fillText("No mood labels in this run.", U, H * .4);
    } else [["pos", "Positive", "positive"], ["neu", "Neutral", "neutral"], ["neg", "Negative", "negative"]].forEach(([k, label, long], c) => {
      const x = U + c * (v.colW + U), y = resultTop(), part = R.verdict ? R.verdict[long] : v.count[k] / total;
      g.globalAlpha = 1; g.fillStyle = COL[k]; g.fillRect(x, y, v.colW * expo(clamp((t - T_END - 1.4 - c * .15) / .7)), 3);
      g.font = `700 ${Math.round(Math.min(W * .065, H * .12))}px ${SANS}`;
      g.fillText(`${Math.round(part * 100 * grow)}%`, x, y + Math.min(W * .065, H * .12));
      g.fillStyle = INK; g.font = MONO; g.fillText(W <= 860 ? label.toUpperCase() : `${label.toUpperCase()} — ${v.count[k]} PEOPLE${sampled}`, x, y - 10);
    });
    g.globalAlpha = .6; g.fillStyle = INK; g.font = MONO;
    g.fillText(`${!total ? "" : R.verdict ? "WEIGHTED BY ONLINE POPULATION, AS IN THE REPORT · " : "UNWEIGHTED COUNT · "}${v.count.none ? `REACTED WITHOUT A MOOD — ${v.count.none} · ` : ""}NO REACTION TO THE AD ITSELF — ${v.count.quiet}${sampled}${R.demo ? " · DEMO: DICE ROLLS" : ""}`, U, H - 184);
  }

  // timeline strip
  const x1 = W - U, y1 = H - U;
  const sx = document.querySelector("footer").children[3].getBoundingClientRect().left;
  const sw = (x1 - sx) / BINS, nowBin = Math.min(BINS, t / span * BINS);
  const binMax = Math.max(1, ...bins.map(b => b.pos + b.neu + b.neg));
  for (let i = 0; i < BINS && sx; i++) {        // no strip on a phone
    g.globalAlpha = .18; g.fillStyle = INK; g.fillRect(sx + i * sw, y1 - 2, sw - 1.5, 2);
    let y = y1 - 3; g.globalAlpha = 1;
    for (const k of ["neg", "neu", "pos"]) { const h = bins[i][k] / binMax * 58; g.fillStyle = COL[k]; g.fillRect(sx + i * sw, y - h, Math.max(1, sw - 1.5), h); y -= h; }
  }
  if (t < T_END && sx) { g.fillStyle = RED; g.globalAlpha = 1; g.fillRect(sx + nowBin * sw, y1 - 68, 1.5, 68); }
  g.globalAlpha = 1;
}

const digits = (el, n) => { const s = String(n), pad = "0".repeat(Math.max(0, 4 - s.length)); if (el.dataset.v !== s) { el.dataset.v = s; el.innerHTML = `<s>${pad}</s>${s}`; } };
let ranked = 0;
for (let i = 0; i < 8; i++) {
  const el = document.createElement("div"); el.className = "row"; el.style.top = i * 25 + "px"; el.style.visibility = "hidden";
  el.innerHTML = `<span class="mono">0${i + 1}</span><span></span><span class="split"><i style="background:var(--green)"></i><i style="background:var(--ink)"></i><i style="background:var(--red)"></i></span><span class="mono"></span>`;
  $("states").append(el);
}
function hud(t) {
  digits($("seen"), tally.seen.size); digits($("reacted"), tally.reacted.size); digits($("said"), tally.said);
  const m = Math.floor(t / 60);
  $("clock").textContent = `${String(m).padStart(2, "0")}:${(t % 60).toFixed(2).padStart(5, "0")}`;
  if (Math.abs(t - ranked) < .6) return;
  ranked = t;
  const top = [...byState.values()].sort((a, b) => b.n - a.n).slice(0, 8);
  [...$("states").children].forEach((el, i) => {
    const s = top[i];
    el.style.visibility = s ? "visible" : "hidden";
    if (!s) return;
    el.children[1].textContent = s.name;
    el.children[3].textContent = s.n;
    [...el.children[2].children].forEach((bar, j) => bar.style.width = [s.pos, s.neu, s.neg][j] / s.n * 100 + "%");
  });
}
function step(dt) {
  clock = Math.min(T_STOP, clock + dt);
  while (next < EV.length && EV[next].t <= clock) apply(EV[next++]);
  if (live && over && T_END === Infinity && next >= EV.length && clock > tail + 1.5) {
    T_END = clock + .3; T_STOP = T_END + 7; verdictSpots();
  }
  story(clock); draw(clock); hud(clock);
}
let last = null;
function frame(now) {
  const dt = last === null ? 0 : Math.min(.05, (now - last) / 1000); last = now;
  if (playing) step(dt * speed); else draw(clock);
  requestAnimationFrame(frame);
}

// ---------- controls
$("play").onclick = () => { playing = !playing; $("play").textContent = playing ? "Pause" : "Play"; };
$("speed").onclick = () => { speed = speed === 1 ? 2 : speed === 2 ? .5 : 1; $("speed").textContent = speed + "×"; };
$("again").onclick = () => {
  if (!R || (live && !over)) return;
  live = false; reset(); timed(known(ROWS)); layout(); ranked = 0; playing = true; $("play").textContent = "Pause";
};
$("stop").onclick = () => fetch("/api/stop", { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" });
addEventListener("keydown", e => { if (e.code === "Space" && e.target.tagName !== "BUTTON") { e.preventDefault(); $("play").click(); } });
cv.onclick = e => {
  let best = null, d = 16;
  for (const p of crowd) { const [x, y] = where(p, clock); const k = Math.hypot(x - e.clientX, y - e.clientY); if (k < d) { d = k; best = p; } }
  const box = $("person");
  if (!best) { box.style.display = "none"; return; }
  box.replaceChildren(); box.style.display = "block";
  const h = document.createElement("div"); h.className = "k"; h.textContent = describe(best); box.append(h);
  const mine = best.log.filter(x => x.text);
  for (const x of mine) { const q = document.createElement("p"); q.textContent = x.text; box.append(q); }
  if (!mine.length) { const q = document.createElement("p"); q.textContent = "Has not written anything so far."; box.append(q); }
};

// ---------- getting the run
const sleep = ms => new Promise(r => setTimeout(r, ms));
const FILE = document.documentElement.dataset.src;        // on the website: one run, saved as a file
async function get(have, since) {
  if (FILE) return (await fetch(FILE)).json();
  const res = await fetch(`/api/live?${new URLSearchParams(NAME ? { name: NAME } : { have, since })}`);
  const json = await res.json();
  if (!res.ok) throw new Error(json.error || `Request failed (${res.status})`);
  return json;
}
function note(text) { $("note").textContent = text; $("note").hidden = !text; }
async function main() {
  let d;
  for (;;) {
    d = await get("", 0);
    if (d.head) break;
    if (!d.job.busy) return note(d.job.error || "No run yet. Start one under New run.");
    note(`${d.job.label}…`);
    await sleep(500);
  }
  note("");
  R = d.head; R.verdict = d.verdict; job = d.job;
  for (const [n, [path]] of Object.entries(R.states)) paths[n] = new Path2D(path);
  addPeople(R.people);
  ROWS = d.events; live = !NAME && d.job.busy; over = !live;
  $("brandname").textContent = R.brand;
  $("adtext").textContent = R.ad;
  if (R.people.filter(p => p[1] === "persona").length < R.total) $("shown").textContent = `Map and counts show a sample of ${crowd.length.toLocaleString()} of ${R.total.toLocaleString()}`;
  if (!live && !ROWS.length) return note(d.job.error || "No rounds have run yet.");
  reset();
  if (live) { span = 40; EV = []; arrive(known(ROWS)); } else timed(known(ROWS));
  layout();
  addEventListener("resize", layout);
  requestAnimationFrame(frame);
  let since = d.next;
  while (live && !over) {
    await sleep(700);
    try { d = await get(R.id, since); } catch { continue; }
    if (d.head || d.waiting) return location.reload();        // a different run has started
    since = d.next; job = d.job; R.verdict = d.verdict;
    ROWS.push(...d.events); arrive(known(d.events));
    if (!job.busy) { over = true; if (job.error) note(job.error); }
  }
}
main().catch(err => note(err.message));
