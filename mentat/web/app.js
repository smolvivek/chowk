"use strict";
// All model and dataset text goes in through textContent, never as HTML.
const S = { tab: "new", meta: null, run: null, job: { busy: false }, error: "",
            form: { brand_name: "", campaign: "", states: null, crowd: 1000, batch: 10, paid_reach: 50,
                    language: "english", rounds: 3, seed: 7, twin: false,
                    ad_format: "post", audience: "", audience_share: 0, attitudes: true,
                    briefText: "", brief: null, quotes: null, source: null, readNote: "", worldNote: "" },
            replyTo: null, drafts: {}, filter: "", page: 0, people: null, confirmPull: false,
            history: null, past: null, picked: [], compare: null, sort: { key: "negative", down: true } };
const CROWDS = [1000, 10000, 30000, 100000];

const $ = (sel) => document.querySelector(sel);
const num = (n) => Math.round(n).toLocaleString("en-US");

// The form survives a page refresh. It stays in this browser only.
const SAVED = "mentat.form";
function saveForm() {
  try {
    const { readNote, worldNote, ...keep } = S.form;
    localStorage.setItem(SAVED, JSON.stringify(keep));
  } catch { /* storage full or switched off: the form just isn't remembered */ }
}
function restoreForm() {
  try {
    const kept = JSON.parse(localStorage.getItem(SAVED) || "null");
    if (!kept || typeof kept !== "object") return;
    const all = S.meta.available_states || S.meta.states;
    if (Array.isArray(kept.states)) kept.states = kept.states.filter((s) => all.includes(s));
    else delete kept.states;
    Object.assign(S.form, kept);
  } catch { /* unreadable: start fresh */ }
}
function clearForm() {
  try { localStorage.removeItem(SAVED); } catch { /* nothing to clear */ }
  location.reload();
}

function h(tag, attrs, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v === null || v === undefined || v === false) continue;
    if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
    else if (k === "class") el.className = v;
    else if (k === "value") el.value = v;
    else el.setAttribute(k, v === true ? "" : v);
  }
  for (const kid of kids.flat(Infinity)) {
    if (kid === null || kid === undefined || kid === false) continue;
    el.append(kid instanceof Node ? kid : document.createTextNode(String(kid)));
  }
  return el;
}

const link = (url, text) => /^https?:\/\//.test(url || "")
  ? h("a", { href: url, target: "_blank", rel: "noopener noreferrer" }, text) : h("span", {}, text);

async function api(path, body) {
  const res = await fetch(path, body === undefined ? {} : {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const json = await res.json().catch(() => ({ error: "The server sent an unreadable answer" }));
  if (!res.ok) throw new Error(json.error || `Request failed (${res.status})`);
  return json;
}

async function guard(work) {
  S.error = "";
  try { await work(); } catch (err) { S.error = err.message; }
  render();
}

function take(data) {
  S.run = data.run; S.job = data.job;
  if (!data.job.busy && data.job.error) S.error = data.job.error;
}

const refresh = async () => take(await api("/api/state"));

let polling = false;
// The whole run, animated. With a name, a saved run.
const watch = (name, label) => h("a", { class: "watch", href: name ? `/live?name=${encodeURIComponent(name)}` : "/live" }, label);

async function poll() {
  if (polling) return;
  polling = true;
  try {
    while (S.job.busy) {
      await new Promise((r) => setTimeout(r, 800));
      const before = S.run ? S.run.rounds : -1;
      take(await api("/api/state"));
      // Redraw only when a round lands, so typing in the brand desk is not interrupted.
      if (!S.job.busy || (S.run ? S.run.rounds : -1) !== before) render(); else status();
    }
  } finally { polling = false; }
}

async function startJob(path, body) {
  await api(path, body);
  S.job = { busy: true, label: "Starting", done: 0, total: 0 };
  render();
  await poll();
}

const runRounds = (count) => startJob("/api/round", { rounds: count });

function status() {
  const box = $("#status");
  box.hidden = !(S.job.busy || S.error);
  box.className = "status" + (S.error && !S.job.busy ? " error" : "");
  if (S.job.busy) {
    const text = `${S.job.label}${S.job.total ? `: ${num(S.job.done)} of ${num(S.job.total)}` : "..."}`;
    let stop = box.querySelector("button");
    if (!stop) {
      stop = h("button", { onclick: () => guard(() => api("/api/stop", {})) }, "Stop");
      box.replaceChildren(h("span", {}), h("progress", {}), stop, h("a", { href: "/live" }, "Watch it live ↗"));
    }
    const [label, bar] = box.children;
    label.textContent = text;
    if (S.job.total) { bar.max = S.job.total; bar.value = S.job.done; } else bar.removeAttribute("value");
  } else box.replaceChildren(S.error || "");
}

// ------------------------------------------------------------------ new run
function formBody() {
  const f = S.form;
  return { brand_name: f.brand_name, campaign: f.campaign, states: f.states, crowd: Number(f.crowd),
           batch: Number(f.batch), paid_reach: Number(f.paid_reach), language: f.language,
           rounds: Number(f.rounds), seed: Number(f.seed), brief: f.brief, twin: !!f.twin,
           ad_format: f.ad_format, audience: f.audience, audience_share: Number(f.audience_share) || 0,
           attitudes: !!f.attitudes };
}

// ------------------------------------------------------------------ brief
const LISTS = [["competitors", "Rival brands named in the brief"], ["claims", "What the campaign claims"],
               ["risks", "What people could doubt or object to"]];

const EMPTY_WORLD = () => ({ entities: [], relations: [] });
const PASTE_LIMIT = 20000;

async function upload(file) {
  const res = await fetch(`/api/upload?name=${encodeURIComponent(file.name)}`, {
    method: "POST", headers: { "Content-Type": "application/octet-stream" }, body: file });
  const json = await res.json().catch(() => ({ error: "The server sent an unreadable answer" }));
  if (!res.ok) throw new Error(json.error || `Upload failed (${res.status})`);
  return json;
}

const sizeNote = (got) => got.chunks > 1
  ? `Read in ${got.chunks} pieces, ${num(got.read_chars)} of ${num(got.total_chars)} characters${got.read_chars < got.total_chars ? ". The rest was not read. Paste the key pages to cover it" : ""}${got.failed ? `. ${got.failed} piece${got.failed === 1 ? "" : "s"} failed and ${got.failed === 1 ? "is" : "are"} missing` : ""}.`
  : "";

function briefEditor() {
  const f = S.form, demo = S.meta.backend.demo;
  const body = () => (f.source ? { use_source: true } : { text: f.briefText });
  const ready = () => !!(f.source || f.briefText.trim());
  const has = ready();
  const text = h("textarea", { rows: 5, "aria-label": "Brief",
    placeholder: "Paste the brief, or load a .txt, .md, .pdf or .docx file, or read a web page. Optional." });
  text.value = f.briefText;
  text.addEventListener("input", () => {
    f.briefText = text.value;
    document.querySelectorAll("[data-needs-brief]").forEach((x) => { x.disabled = demo || S.job.busy || !ready(); });
    // Too long to send as typed text: keep all of it by treating it as a file.
    if (text.value.length > PASTE_LIMIT) guard(async () => {
      f.source = await upload(new File([text.value], "pasted-brief.txt", { type: "text/plain" }));
      f.briefText = "";
    });
  });
  const pick = h("input", { type: "file", accept: ".txt,.md,.pdf,.docx", "aria-label": "Load a brief file" });
  pick.addEventListener("change", () => guard(async () => {
    const file = pick.files[0];
    if (!file) return;
    f.source = await upload(file);
    f.briefText = "";
  }));
  const address = h("input", { type: "url", placeholder: "https://... a public web page or PDF", "aria-label": "Web address" });
  const fetchPage = h("button", { disabled: S.job.busy, onclick: () => guard(async () => {
    fetchPage.disabled = true;
    f.source = await api("/api/source", { url: address.value });
    f.briefText = "";
  }) }, "Read the page");
  const loaded = f.source && h("div", { class: "card stack" },
    h("div", { class: "row" }, h("strong", {}, f.source.label),
      h("span", { class: "muted" }, `${num(f.source.chars)} characters${f.source.pages ? `, ${f.source.pages} of ${f.source.pages_total} pages` : ""}${f.source.cut ? ". Only the first 400,000 characters were kept" : ""}`),
      h("button", { class: "link", onclick: () => { f.source = null; render(); } }, "Remove")),
    h("div", { class: "muted", style: "white-space:pre-wrap;max-height:9em;overflow:auto" }, f.source.preview));
  const note = h("p", { class: "muted" }, demo
    ? "Reading a brief needs a real model, and demo mode has none. You can fill the lists below by hand."
    : "The model lists what the brief says, with the exact words it relied on. Anything whose words are not in the brief is dropped. A long document is read in pieces. Check and edit the lists before you run.");
  const read = h("button", { "data-needs-brief": true, disabled: demo || S.job.busy || !has, onclick: () => guard(async () => {
    read.disabled = true;
    const got = await api("/api/brief", body());
    const values = (k) => got[k].map((x) => x.value);
    f.brief = { category: got.category ? got.category.value : "", audience: got.audience ? got.audience.value : "",
                competitors: values("competitors"), claims: values("claims"), risks: values("risks"), links: [],
                world: (f.brief && f.brief.world) || EMPTY_WORLD() };
    f.quotes = got;
    f.readNote = sizeNote(got);
    if (!f.brand_name && got.brand) f.brand_name = got.brand.value;
    if (got.dropped) S.error = `${got.dropped} item${got.dropped === 1 ? "" : "s"} the model listed could not be matched to the brief and ${got.dropped === 1 ? "was" : "were"} left out.`;
  }) }, "Read the brief");
  const b = f.brief || (f.brief = { category: "", audience: "", competitors: [], claims: [], risks: [], links: [], world: EMPTY_WORLD() });
  b.links = b.links || [];
  b.world = b.world || EMPTY_WORLD();
  const line = (label, key) => {
    const el = h("input", { "aria-label": label });
    el.value = b[key];
    el.addEventListener("input", () => { b[key] = el.value; });
    return [h("label", {}, label), el];
  };
  const list = ([key, label]) => {
    const el = h("textarea", { rows: 3, "aria-label": label, placeholder: "One per line" });
    el.value = b[key].join("\n");
    el.addEventListener("input", () => { b[key] = el.value.split("\n"); });
    return [h("label", {}, label), el];
  };
  const q = f.quotes;
  const why = q && [].concat(q.competitors, q.claims, q.risks).length > 0 && h("details", {},
    h("summary", {}, "Where these came from"),
    LISTS.flatMap(([key]) => q[key].map((x) => h("p", { class: "muted" }, h("strong", {}, `${x.value}: `), `"${x.quote}"`))));
  return h("details", { open: !!(has || b.claims.length) },
    h("summary", {}, "Brief (optional)"),
    loaded || text,
    h("div", { class: "row" }, pick, read), h("div", { class: "row" }, address, fetchPage),
    note, f.readNote && h("p", { class: "muted" }, f.readNote),
    line("Category", "category"), line("Aimed at", "audience"), LISTS.map(list), why,
    relationships(b, body, has, demo),
    worldMap(b, body, has, demo, f),
    h("p", { class: "muted" }, "These lines go into every model call, and the rival, claims and sore-point accounts use them."));
}

// ---------------------------------------- who and what the document is about
const TYPE_NAMES = { brand: "Brands", rival: "Rivals", product: "Products", claim: "Claims", audience: "Audiences",
                     person: "People", place: "Places", event: "Events", media: "Media", other: "Other" };

function worldMap(b, body, has, demo, f) {
  const w = b.world;
  const find = h("button", { "data-needs-brief": true, disabled: demo || S.job.busy || !has, onclick: () => guard(async () => {
    find.disabled = true;
    const got = await api("/api/ontology", body());
    b.world = { entities: got.entities, relations: got.relations };
    f.worldNote = `${sizeNote(got) || "Read in one piece."}${got.dropped ? ` ${got.dropped} item${got.dropped === 1 ? "" : "s"} without matching words in the text ${got.dropped === 1 ? "was" : "were"} left out.` : ""}`;
  }) }, w.entities.length ? "Map it again" : "Map who and what it is about");
  const byType = {};
  w.entities.forEach((e) => (byType[e.type] = byType[e.type] || []).push(e));
  const drop = (e) => { w.entities = w.entities.filter((x) => x !== e);
    w.relations = w.relations.filter((r) => r.a !== e.name && r.b !== e.name); render(); };
  return h("div", { class: "stack" },
    h("h3", {}, "Who and what the document is about"),
    h("p", { class: "muted" }, demo ? "Mapping a document needs a real model, and demo mode has none."
      : "The model lists the brands, people, places and events in the text and how they connect. Each one must come with words copied from the text. Remove anything that does not belong. The connections go into every model call."),
    h("div", {}, find),
    f.worldNote && h("p", { class: "muted" }, f.worldNote),
    w.entities.length > 0 && h("details", { open: true },
      h("summary", {}, `${w.entities.length} things, ${w.relations.length} connections`),
      Object.entries(byType).map(([type, list]) => h("div", { class: "reply" },
        h("strong", {}, TYPE_NAMES[type] || type), " ",
        list.map((e) => h("span", { class: "chip", title: e.quote ? `The text says: "${e.quote}"` : "" }, e.name, " ",
          h("button", { class: "link", "aria-label": `Remove ${e.name}`, onclick: () => drop(e) }, "×"), " ")))),
      w.relations.map((r) => h("div", { class: "reply" },
        h("div", { class: "row" }, h("span", {}, `${r.a} ${r.relation} ${r.b}`),
          h("button", { class: "link", "aria-label": `Remove: ${r.a} ${r.relation} ${r.b}`, onclick: () => {
            w.relations = w.relations.filter((x) => x !== r); render(); } }, "Remove")),
        r.quote && h("div", { class: "muted" }, `The text says: "${r.quote}"`)))));
}

// ------------------------------------------------- relationship map
const KIND_WORDS = { challenges: "challenges", exploits: "could use against the brand", undercuts: "makes harder to believe" };
const KIND_ENDS = { challenges: ["competitors", "claims"], exploits: ["competitors", "risks"], undercuts: ["risks", "claims"] };
const SVG = "http://www.w3.org/2000/svg";

function svg(tag, attrs, ...kids) {
  const el = document.createElementNS(SVG, tag);
  for (const [k, v] of Object.entries(attrs || {})) el.setAttribute(k, v);
  for (const kid of kids) if (kid != null) el.append(typeof kid === "string" ? document.createTextNode(kid) : kid);
  return el;
}

const clip = (t, n) => (t.length > n ? t.slice(0, n - 1) + "…" : t);

// A link only shows while both of its ends are still in the lists.
const liveLinks = (b) => (b.links || []).filter((l) => {
  const [from, to] = KIND_ENDS[l.kind] || [];
  return from && b[from].map((x) => x.trim()).includes(l.a) && b[to].map((x) => x.trim()).includes(l.b);
});

function relationMap(b, links) {
  const cols = [["competitors", "Rival brands"], ["claims", "Claims"], ["risks", "Sore points"]];
  const items = cols.map(([key]) => b[key].map((x) => x.trim()).filter(Boolean));
  const rows = Math.max(1, ...items.map((i) => i.length)), W = 470, boxW = 136, top = 34, step = 42;
  const x = (c) => 10 + c * ((W - 20 - boxW) / 2), y = (i) => top + i * step;
  const spot = {};
  items.forEach((list, c) => list.forEach((t, i) => { spot[`${c}:${t}`] = [x(c), y(i)]; }));
  const edges = links.map((l) => {
    const [from, to] = KIND_ENDS[l.kind].map((k) => cols.findIndex((c) => c[0] === k));
    const [x1, y1] = spot[`${from}:${l.a}`], [x2, y2] = spot[`${to}:${l.b}`];
    const sx = x1 + boxW, sy = y1 + 16, ex = x2, ey = y2 + 16, bow = to - from > 1 ? -top + 12 : 0;
    return svg("path", { class: `edge ${l.kind}`, d: `M${sx},${sy} C${sx + 50},${sy + bow} ${ex - 50},${ey + bow} ${ex},${ey}` },
      svg("title", {}, `${l.a} ${KIND_WORDS[l.kind]}: ${l.b}`));
  });
  const nodes = items.flatMap((list, c) => list.map((t, i) => svg("g", {},
    svg("rect", { x: x(c), y: y(i), width: boxW, height: 32, rx: 8, class: "node" }),
    svg("text", { x: x(c) + 10, y: y(i) + 21 }, clip(t, 17)), svg("title", {}, t))));
  const heads = cols.map(([, label], c) => svg("text", { x: x(c), y: 18, class: "head" }, label));
  return svg("svg", { viewBox: `0 0 ${W} ${top + rows * step}`, class: "map", role: "img",
    "aria-label": `Relationship map with ${links.length} link${links.length === 1 ? "" : "s"}. The same links are listed below.` },
    ...heads, ...edges, ...nodes);
}

function relationships(b, body, has, demo) {
  const links = liveLinks(b);
  const have = ["competitors", "claims", "risks"].some((k) => b[k].some((x) => x.trim()));
  if (!have) return null;
  const find = h("button", { "data-needs-brief": true, disabled: demo || S.job.busy || !has, onclick: () => guard(async () => {
    find.disabled = true;
    const got = await api("/api/graph", { ...body(), brief: { ...b, links: [] } });
    b.links = got.links;
    if (got.dropped) S.error = `${got.dropped} link${got.dropped === 1 ? "" : "s"} the model listed could not be matched to the brief and ${got.dropped === 1 ? "was" : "were"} left out.`;
  }) }, links.length ? "Find tensions again" : "Find tensions");
  return h("div", { class: "stack" },
    h("h3", {}, "How these pull against each other"),
    h("p", { class: "muted" }, demo
      ? "Finding tensions needs a real model, and demo mode has none."
      : !has ? "Paste the brief above to find which rival, claim and sore point pull against each other. Only links the brief supports are kept."
      : "The model links a rival to a claim it disputes, a rival to a sore point it could use, and a sore point to a claim it weakens. Each link must come with words from the brief. Remove any you disagree with."),
    h("div", {}, find),
    links.length > 0 && [h("div", { class: "table" }, relationMap(b, links)),
      links.map((l) => h("div", { class: "reply" },
        h("div", { class: "row" }, h("span", { class: `chip ${l.kind}` }, l.kind),
          h("span", {}, `${l.a} ${KIND_WORDS[l.kind]}: ${l.b}`),
          h("button", { class: "link", "aria-label": `Remove link: ${l.a} to ${l.b}`, onclick: () => {
            b.links = b.links.filter((x) => x !== l); render(); } }, "Remove")),
        l.quote && h("div", { class: "muted" }, `The brief says: "${l.quote}"`)))]);
}

function minutes(m) {
  if (m < 1) return "under a minute";
  return m < 90 ? `about ${num(m)} minutes` : `about ${(m / 60).toFixed(1)} hours`;
}

async function estimate() {
  const out = $("#estimate");
  if (!out) return;
  if (!S.form.states.length) { out.textContent = "Pick at least one state."; return; }
  try {
    const p = await api("/api/preview", formBody());
    const b = S.meta.backend;
    if (b.demo) {
      out.textContent = `${num(p.people)} people. Demo mode costs nothing. With a real model this would be roughly ${num(p.calls)} calls.`;
      return;
    }
    const parts = [`${num(p.people)} people. Roughly ${num(p.calls)} model calls, ${num(p.tokens_in)} tokens in and ${num(p.tokens_out)} out.`];
    if (p.minutes) parts.push(`At ${b.per_minute} calls a minute that is at least ${minutes(p.minutes)}.`);
    if (p.rupees) parts.push(`At Sarvam's introductory price (6 Dec 2026), roughly Rs ${num(p.rupees)} before GST.`);
    parts.push("These are estimates; your provider's bill is the real figure.");
    out.textContent = parts.join(" ");
  } catch (err) { out.textContent = err.message; }
}

function field(label, key, el) {
  el.id = `f-${key}`;
  el.value = S.form[key];
  el.addEventListener("input", () => { S.form[key] = el.value; });
  el.addEventListener("change", estimate);
  return [h("label", { for: el.id }, label), el];
}

function leaningsBox() {
  const box = h("input", { type: "checkbox", id: "f-attitudes", checked: !!S.form.attitudes });
  box.addEventListener("change", () => { S.form.attitudes = box.checked; });
  return h("div", {}, h("label", { for: "f-attitudes" }, box, "Give each person two mild leanings about ads"),
    h("p", { class: "muted" }, "Leanings such as enjoying a joke or watching the price. They are our assumption. Run once with this off to see how much they change the result."));
}

function twinBox() {
  const box = h("input", { type: "checkbox", id: "f-twin", checked: !!S.form.twin });
  box.addEventListener("change", () => { S.form.twin = box.checked; estimate(); });
  return h("div", {}, h("label", { for: "f-twin" }, box, "Also run a second, independent copy"),
    h("p", { class: "muted" }, "Draws different people from the same data and repeats every round and brand move. The report then says where the two copies agree. It doubles the model cost."));
}

function viewNew() {
  const b = S.meta.backend;
  const paidText = h("span", {}, `${S.form.paid_reach}%`);
  const paid = h("input", { type: "range", min: 0, max: 100, step: 5 });
  paid.addEventListener("input", () => { paidText.textContent = `${paid.value}%`; });
  const crowd = field("How many people", "crowd", h("input", { type: "number", min: 3, max: S.meta.max_crowd, step: 1 }));
  const presets = h("div", { class: "row pills" }, CROWDS.map((n) => h("button", {
    class: Number(S.form.crowd) === n ? "on" : "",
    onclick: (ev) => {
      S.form.crowd = n; crowd[1].value = n;
      ev.target.parentNode.querySelectorAll("button").forEach((x) => x.classList.toggle("on", x === ev.target));
      estimate();
    } }, num(n))));
  const start = h("button", { class: "primary", disabled: S.job.busy, onclick: () => guard(async () => {
    start.disabled = true;
    await api("/api/start", formBody());
    // With rounds to run, go straight to the live screen and watch them.
    if (Number(S.form.rounds) > 0) { saveForm(); location.assign("/live"); return; }
    S.run = null; S.people = null; S.page = 0; S.filter = ""; S.confirmPull = false; S.tab = "feed";
    S.job = { busy: true, label: "Starting", done: 0, total: 0 };
    render();
    await poll();
    // Nothing ran at all: go back to the form, with the reason, instead of an empty feed.
    if (S.job.error && !(S.run && S.run.rounds)) S.tab = "new";
  }) }, "Run the rehearsal");
  const all = S.meta.available_states || S.meta.states;
  const choose = (list) => { S.form.states = [...list]; render(); };
  setTimeout(estimate);
  return h("div", { class: "split" },
    h("div", {},
      h("h1", {}, "What happens after your ad goes out?"),
      h("p", {}, "A rehearsal with a simulated crowd from the states you pick. Watch who reacts, who stays silent and what crosses over. Then answer as the brand."),
      h("p", { class: "muted" }, "This is a learning tool. It does not score your ad and it does not forecast what real people will do."),
      h("div", { class: "card" }, h("h3", {}, "Voices"),
        b.demo ? h("div", {}, "Demo mode: no model is connected. Actions are dice rolls and text is placeholder. Add a model in the .env file (see README).")
               : h("div", {}, `${b.provider} / ${b.model}. Your campaign text and the simulated facts are sent to this model.`))),
    h("div", { class: "card" },
      field("Brand name", "brand_name", h("input", { maxlength: 60, placeholder: "Your brand" })),
      field("The ad, script or post", "campaign", h("textarea", { rows: 6, maxlength: 4000, placeholder: "Write it as people would see it. For a film, describe what happens and the lines." })),
      briefEditor(),
      field("How people see it", "ad_format", h("select", {},
        h("option", { value: "post" }, "As a social media post"),
        h("option", { value: "film" }, "As a TV or video ad they watched"),
        h("option", { value: "print" }, "As a print or outdoor ad"),
        h("option", { value: "audio" }, "As a radio or audio ad"))),
      field("Who is it aimed at? (optional)", "audience", h("input", { maxlength: 200, placeholder: "For example: parents of school-age children" })),
      field("Share of the crowd that is that audience (%)", "audience_share", h("input", { type: "number", min: 0, max: 100 })),
      h("p", { class: "muted" }, "0 means no split. Above 0, that share of people are told they are this audience, and the report compares them with everyone else. If the box above is empty, the brief's audience is used."),
      h("label", {}, "States"),
      h("div", { class: "row" },
        h("button", { onclick: () => choose(all) }, `All of India (${all.length})`),
        h("button", { onclick: () => choose(S.meta.states) }, "Just the default three"),
        h("button", { onclick: () => choose([]) }, "Clear states")),
      h("div", { class: "row pills", style: "margin-top:10px" }, all.map((name) => {
        const box = h("input", { type: "checkbox", checked: S.form.states.includes(name) });
        box.addEventListener("change", () => {
          S.form.states = (S.meta.available_states || S.meta.states).filter((s) => s === name ? box.checked : S.form.states.includes(s));
          estimate();
        });
        return h("label", {}, box, name);
      })),
      crowd, presets,
      h("p", { class: "muted" }, "Shared equally between the states; the report's total weights each state by its online population. Each person is a separate account with its own feed and choices."),
      h("label", { for: "f-paid_reach" }, "Paid reach: share of people pushed the ad ", paidText),
      field("", "paid_reach", paid).slice(1),
      field("Language of replies", "language", h("select", {},
        h("option", { value: "english" }, "Plain English"),
        h("option", { value: "own" }, "However each person would type"))),
      field("Rounds to run first", "rounds", h("input", { type: "number", min: 0, max: 60 })),
      h("details", {}, h("summary", {}, "More settings"),
        field("People voiced per model call (1 to 25)", "batch", h("input", { type: "number", min: 1, max: 25 })),
        h("p", { class: "muted" }, "Higher is faster and cheaper. Lower keeps people further apart."),
        field("Seed (same seed, same crowd)", "seed", h("input", { type: "number" })),
        leaningsBox(),
        twinBox()),
      h("p", { id: "estimate", class: "muted" }, ""),
      S.error && h("p", { class: "error-note", role: "alert" }, S.error),
      h("div", { class: "row" }, start, h("button", { class: "link", onclick: clearForm }, "Clear the form")),
      S.run && h("p", { class: "muted" }, "Starting again replaces the run on screen. Earlier runs stay saved in the runs folder.")));
}

// ------------------------------------------------------------------ people
function factList(member, used) {
  return member.facts.map((f) => h("div", { class: "fact" + (used.has(f.key) ? " used" : "") },
    h("div", {}, h("strong", {}, `${f.label}: `), f.value),
    h("div", { class: "muted" }, h("span", { class: "chip" }, f.status), " ",
      f.source ? link(f.url, `${f.source}${f.year ? `, ${f.year}` : ""}`) : "", f.note ? ` ${f.note}` : "")));
}

function interviewBox(member) {
  if (!S.run || S.run.model.demo || member.kind === "brand" || !S.run.rounds) return null;
  const q = h("textarea", { rows: 2, maxlength: 500, "aria-label": "Question for this account",
    placeholder: "Ask this simulated account why it reacted that way" });
  const out = h("div", { class: "reply", hidden: true });
  const ask = h("button", { onclick: async () => {
    ask.disabled = true; out.hidden = false; out.textContent = "Thinking...";
    try {
      const got = await api("/api/ask", { id: member.agent_id, question: q.value });
      out.replaceChildren(h("div", { class: "muted" }, "Simulated answer. No real person said this."), h("div", {}, got.answer));
    } catch (err) { out.textContent = err.message; }
    ask.disabled = false;
  } }, "Ask");
  return h("div", { class: "stack" }, h("h3", {}, "Interview"), q, h("div", {}, ask), out);
}

function showPerson(member, events, match) {
  const d = $("#drawer");
  const event = match && events.find(match);
  const used = new Set(event ? event.used_facts : []);
  d.replaceChildren(...[
    h("div", { class: "row" }, h("h3", {}, `@${member.handle}`), h("span", { class: "chip" }, member.state || member.kind)),
    h("p", { class: "muted" }, member.kind === "persona" ? "A simulated person. Each line says where it came from." : "An account we scripted."),
    event && h("p", {}, `In round ${event.round}: ${event.action}${event.topic ? `, about "${event.topic}"` : ""}.`,
      used.size ? " Highlighted facts are the ones the model says it used. That is its own claim." : ""),
    factList(member, used),
    interviewBox(member),
    h("p", {}, h("button", { onclick: () => d.close() }, "Close")),
  ].flat().filter(Boolean));
  d.showModal();
}

const openPerson = (id, match) => guard(async () => {
  const data = await api(`/api/person?id=${Number(id)}`);
  showPerson(data.member, data.events, match);
});

// `item` is a post or reply as the server sends it.
function who(item, match) {
  return h("span", {},
    h("button", { class: "link", onclick: () => openPerson(item.author, match) }, `@${item.handle}`), " ",
    item.state && h("span", { class: "chip" }, item.state),
    item.kind === "role" && h("span", { class: "chip" }, "scripted role"),
    item.kind === "brand" && h("span", { class: "chip strong" }, "brand"));
}

// ------------------------------------------------------------------ feed
const counts = (p) => `${num(p.likes)} likes · ${num(p.shares)} reposts and quotes · ${num(p.reply_count)} replies`;

function brandSend(kind, text, postId) {
  return guard(async () => {
    take(await api("/api/brand", { kind, text, post_id: postId }));
    if (postId !== undefined) { S.replyTo = null; delete S.drafts[postId]; }
    else S.drafts.desk = "";
  });
}

function draftBox(key, placeholder) {
  const box = h("textarea", { rows: 3, maxlength: 800, placeholder, "aria-label": placeholder });
  box.value = S.drafts[key] || "";
  box.addEventListener("input", () => { S.drafts[key] = box.value; });
  return box;
}

const WORLD_KINDS = [["rival_move", "A rival brand does something"], ["news", "A news account reports something"],
                     ["influencer", "A creator posts about it"]];

function worldDesk(run, busy) {
  const w = S.world || (S.world = { kind: "rival_move", name: "", text: "", reach: 30 });
  const kind = h("select", { "aria-label": "What kind of event" },
    WORLD_KINDS.map(([v, label]) => h("option", { value: v, selected: v === w.kind }, label)));
  kind.addEventListener("change", () => { w.kind = kind.value; });
  const name = h("input", { maxlength: 40, placeholder: "Who (optional)", "aria-label": "Who posts it" });
  name.value = w.name;
  name.addEventListener("input", () => { w.name = name.value; });
  const text = h("textarea", { rows: 3, maxlength: 800, placeholder: "What they post", "aria-label": "What they post" });
  text.value = w.text;
  text.addEventListener("input", () => { w.text = text.value; });
  const reach = h("input", { type: "number", min: 1, max: 100, "aria-label": "Percent of people who see it" });
  reach.value = w.reach;
  reach.addEventListener("input", () => { w.reach = Number(reach.value); });
  return h("div", { class: "card stack" }, h("h3", {}, "World event"),
    h("div", { class: "muted" }, "Something outside your control happens. A new account posts it, and the share of people you choose see it next time they are online. Run another round to see what follows."),
    kind, name, text,
    h("label", {}, "Percent of people who see it"), reach,
    h("div", {}, h("button", { disabled: busy, onclick: () => guard(async () => {
      take(await api("/api/world", w)); w.text = ""; }) }, "Add the event")));
}

function postCard(p) {
  const busy = S.job.busy;
  const hidden = p.reply_count - p.replies.length;
  return h("article", { class: "card post" + (p.pulled ? " pulled" : "") },
    h("div", { class: "row" }, who(p, (e) => e.new_post === p.id),
      p.label && h("span", { class: "chip strong" }, p.label.replace("_", " ")),
      p.pulled && h("span", { class: "chip" }, "pulled by the brand")),
    h("div", { class: "text" }, p.text),
    p.quoted_text && h("div", { class: "quoted" }, p.quoted_text),
    h("div", { class: "muted" }, counts(p)),
    hidden > 0 && h("div", { class: "muted reply" }, `Showing the latest ${num(p.replies.length)} replies. ${num(hidden)} earlier ones are in the download.`),
    p.replies.map((r) => h("div", { class: "reply" + (r.kind === "brand" ? " brand" : "") },
      who(r, (e) => e.action === "reply" && e.target === p.id && e.text === r.text),
      h("div", {}, r.text))),
    !p.pulled && (S.replyTo === p.id
      ? h("div", { class: "stack reply" }, draftBox(p.id, "Reply as the brand"),
          h("div", { class: "row" },
            h("button", { disabled: busy, onclick: () => brandSend("reply", S.drafts[p.id] || "", p.id) }, "Send reply"),
            h("button", { onclick: () => { S.replyTo = null; render(); } }, "Cancel")))
      : h("div", { class: "reply" }, h("button", { disabled: busy, onclick: () => { S.replyTo = p.id; render(); } }, "Reply as brand"))));
}

const waiting = () => h("p", {}, S.job.busy
  ? "Building the crowd. Progress is shown above."
  : "No run yet. Start one under New run.");

function viewFeed() {
  const run = S.run;
  if (!run) return waiting();
  const busy = S.job.busy;
  const move = (kind, label) => h("button", { disabled: busy || (kind === "pull_ad" && run.pulled),
    onclick: () => brandSend(kind, S.drafts.desk || "") }, label);
  return h("div", { class: "feed" },
    h("div", { class: "stack" },
      h("div", { class: "row" }, h("h2", { style: "margin:0" }, `After round ${run.rounds}`),
        h("button", { class: "primary", disabled: busy, onclick: () => guard(() => runRounds(1)) }, "Next round"),
        h("button", { disabled: busy, onclick: () => guard(() => runRounds(3)) }, "Run 3 rounds"),
        h("button", { disabled: busy, onclick: () => guard(() => runRounds(10)) }, "Run 10 rounds"),
        run.rounds > 0 && watch("", busy ? "Watch it live" : "Watch the replay")),
      h("div", { class: "muted" }, `${num(run.people)} people. ${num(run.post_total)} posts so far; the campaign, brand posts, the busiest and the newest are shown.`),
      !run.model.demo && h("div", { class: "muted" }, `${num(run.model_calls)} model calls so far. Roughly ${num(run.next_calls)} more per round.`),
      run.posts.map(postCard)),
    h("aside", { class: "stack side" },
      h("div", { class: "card stack" }, h("h3", {}, "Brand desk"),
        h("div", { class: "muted" }, "Choose a move, then run the next round to see what follows."),
        draftBox("desk", "What the brand says"),
        h("div", { class: "row" }, move("statement", "Post statement"), move("apology", "Apologise"),
          move("joke", "Joke back"), move("quiet", "Stay quiet"),
          h("button", { disabled: busy || run.pulled, onclick: () => { S.confirmPull = true; render(); } }, "Pull the ad")),
        S.confirmPull && !run.pulled && h("div", { class: "card stack error-note" },
          h("div", {}, "Pull the ad from this run? This cannot be undone."),
          h("div", { class: "row" },
            h("button", { disabled: busy, onclick: () => { S.confirmPull = false; brandSend("pull_ad", S.drafts.desk || ""); } }, "Yes, pull it"),
            h("button", { onclick: () => { S.confirmPull = false; render(); } }, "Keep it up"))),
        run.pulled && h("div", { class: "muted" }, "The ad is pulled. Quotes of it by others stay up.")),
      worldDesk(run, busy),
      h("div", { class: "card" }, h("h3", {}, "Moves so far"),
        run.moves.length ? run.moves.map((m) => h("div", { class: "reply" },
          h("strong", {}, `After round ${m.after_round}: ${m.world ? `${m.name} (${m.reach}% of people)` : m.kind.replace("_", " ")}`), h("div", {}, m.text)))
        : h("div", { class: "muted" }, "None yet."))));
}

// ------------------------------------------------------------------ report
function moodBar(mood) {
  const total = Object.values(mood).reduce((a, b) => a + b, 0);
  const names = Object.keys(mood).filter((k) => mood[k]);
  return [h("div", { class: "bar", role: "img", "aria-label": names.map((k) => `${mood[k]} ${k}`).join(", ") || "no reactions" },
      names.map((k) => h("div", { class: k, style: `width:${(mood[k] / total) * 100}%` }))),
    h("div", { class: "muted key" }, names.length ? names.map((k) => h("span", {}, h("i", { class: k }), `${num(mood[k])} ${k}`)) : "No reactions.")];
}

function reportQuestion() {
  const q = h("textarea", { rows: 2, maxlength: 500, "aria-label": "Question about this run",
    placeholder: "For example: why did Maharashtra turn negative in round 2?" });
  const out = h("div", { class: "stack", hidden: true });
  const ask = h("button", { disabled: S.job.busy, onclick: async () => {
    ask.disabled = true; out.hidden = false; out.replaceChildren(h("p", { class: "muted" }, "Reading the run..."));
    try {
      const got = await api("/api/question", { question: q.value });
      out.replaceChildren(...[
        h("div", { class: "muted" }, "Simulated answer, written from this run's counts and a selection of its reactions. No real person said any of it."),
        (got.unverified_numbers || []).length > 0 && h("p", { class: "error-note", role: "alert" },
          `Check before using: ${got.unverified_numbers.join(", ")} ${got.unverified_numbers.length === 1 ? "is" : "are"} not in this run's counts.`),
        h("div", { style: "white-space:pre-wrap" }, got.answer),
        h("h3", {}, "The actual counts"),
        h("p", { class: "muted" }, "Counted by the app, not written by the model. Where the answer disagrees, these are right."),
        h("div", { class: "table" }, h("table", {},
          h("thead", {}, h("tr", {}, ["Round", "Reactions", "Positive", "Neutral", "Negative"].map((t) => h("th", {}, t)))),
          h("tbody", {}, got.rounds.map((x) => h("tr", {}, [x.round, x.reactions, x.mood.positive, x.mood.neutral, x.mood.negative]
            .map((v) => h("td", {}, num(v)))))))),
        got.removed_citations > 0 && h("p", { class: "muted" }, `${got.removed_citations} citation${got.removed_citations === 1 ? "" : "s"} pointed at reactions that were not in the material and ${got.removed_citations === 1 ? "was" : "were"} removed.`),
        got.evidence.length
          ? [h("h3", {}, "Reactions it cited"), got.evidence.map((e) => h("div", { class: "reply" },
              h("div", { class: "muted" }, `#${e.id}, @${e.handle}${e.state ? `, ${e.state}` : ""}, round ${e.round}, ${e.action}`),
              h("div", {}, e.text)))]
          : h("p", { class: "muted" }, "It cited no reactions, so read this as a restatement of the counts only."),
      ].flat(Infinity).filter(Boolean));
    } catch (err) { out.replaceChildren(h("p", {}, err.message)); }
    ask.disabled = false;
  } }, "Ask");
  return [h("h2", {}, "Ask about this run"),
    h("div", { class: "card stack" },
      h("div", { class: "muted" }, "One model call. It sees the counts above and up to 40 written reactions chosen for your question, and has to cite them by number. Numbers come only from the counts."),
      q, h("div", {}, ask), out)];
}

const pct = (x) => `${Math.round(x * 100)}%`;

function agreementCard(a) {
  return [h("h2", {}, "Do two independent copies agree?"),
    h("div", { class: "card stack" }, h("ul", { class: "summary" }, a.summary.map((t) => h("li", {}, t))),
      a.states.length > 0 && h("div", { class: "table" }, h("table", {},
        h("thead", {}, h("tr", {}, ["State", "Reacted (1st / 2nd)", "Share who reacted", "Negative share", "Verdict"].map((t) => h("th", {}, t)))),
        h("tbody", {}, a.states.map((x) => h("tr", {},
          h("td", {}, x.state), h("td", {}, `${num(x.reacted[0])} / ${num(x.reacted[1])}`),
          h("td", {}, `${pct(x.rate[0])} / ${pct(x.rate[1])}`), h("td", {}, `${pct(x.negative[0])} / ${pct(x.negative[1])}`),
          h("td", {}, h("span", { class: "chip" }, x.verdict))))))))];
}

const share = (part, whole) => (whole ? part / whole : null);
const asPct = (x) => (x === null || x === undefined ? "-" : `${Math.round(x * 100)}%`);
const labelled = (m) => m.positive + m.neutral + m.negative;

function stateTable(r) {
  const weights = r.weighted ? r.weighted.weights : {};
  const rows = r.states.map((s) => ({ state: s.state, saw: s.reached, reacted: share(s.reacted, s.reached),
    positive: share(s.mood.positive, labelled(s.mood)), negative: share(s.mood.negative, labelled(s.mood)),
    weight: weights[s.state] === undefined ? null : weights[s.state] }));
  const { key, down } = S.sort;
  rows.sort((a, b) => (key === "state" ? a.state.localeCompare(b.state) : (a[key] ?? -1) - (b[key] ?? -1)) * (down ? -1 : 1));
  const cols = [["state", "State"], ["saw", "Saw it"], ["reacted", "Reacted"], ["positive", "Positive"],
                ["negative", "Negative"], ["weight", "Weight in total"]];
  return h("div", { class: "table" }, h("table", {},
    h("thead", {}, h("tr", {}, cols.map(([k, label]) => h("th", {}, h("button", { class: "link",
      onclick: () => { S.sort = { key: k, down: S.sort.key === k ? !S.sort.down : k !== "state" }; render(); } },
      `${label}${key === k ? (down ? " ↓" : " ↑") : ""}`))))),
    h("tbody", {}, rows.map((x) => h("tr", {}, h("td", {}, x.state), h("td", {}, num(x.saw)), h("td", {}, asPct(x.reacted)),
      h("td", {}, asPct(x.positive)), h("td", {}, asPct(x.negative)),
      h("td", {}, x.weight === null ? "-" : `${(x.weight * 100).toFixed(1)}%`))))));
}

function audienceCard(a) {
  return [h("h2", {}, "Target audience"), h("p", { class: "muted" }, `Aimed at: ${a.label}`),
    h("div", { class: "cards" }, a.groups.map((g) => h("div", { class: "card" }, h("h3", {}, g.name),
      h("div", { class: "big" }, `${num(g.reacted)} of ${num(g.reached)}`), h("div", {}, "who saw something reacted"),
      moodBar(g.mood))))];
}

function checksCard(c) {
  return [h("h2", {}, "Checks on this run"), h("div", { class: "card stack" },
    h("div", {}, `${num(c.unique)} of ${num(c.written)} written reactions are different from each other.`),
    c.leanings.length ? [h("div", { class: "muted" }, "Leanings are assigned at random. If their negative shares are far apart, they are shaping the result more than your ad is."),
      h("div", { class: "table" }, h("table", {},
        h("thead", {}, h("tr", {}, ["Assigned leaning", "Reactions", "Negative"].map((t) => h("th", {}, t)))),
        h("tbody", {}, c.leanings.map((x) => h("tr", {}, h("td", {}, x.leaning), h("td", {}, num(x.reactions)), h("td", {}, asPct(x.negative)))))))]
    : h("div", { class: "muted" }, "This run gave people no leanings."))];
}

// With `past` set (a saved run's folder name) the report is read only.
function viewReport(run = S.run, past = null) {
  if (!run) return waiting();
  const r = run.report;
  const bad = r.problems.invalid + r.problems.error + r.problems.refused;
  const w = r.weighted;
  return h("div", {},
    h("h1", {}, past ? `Saved report: ${run.config.brand_name}` : "Simulated report"),
    past ? h("div", { class: "row" }, watch(past, "Watch the replay"), h("a", { href: `/api/run.md?name=${encodeURIComponent(past)}` }, "Download report"))
    : S.job.busy ? h("p", { class: "muted" }, "Downloads open when the current work finishes.")
      : h("div", { class: "row" },
          run.rounds > 0 && watch("", "Watch the replay"),
          h("a", { href: "/api/report.md" }, "Download report"),
          h("a", { href: "/api/report.json" }, "Download all data")),
    h("h2", {}, "In plain English"),
    h("div", { class: "card" }, h("ul", { class: "summary" }, r.summary.map((s) => h("li", {}, s)))),
    w && h("div", { class: "cards", style: "margin-top:16px" },
      h("div", { class: "card" }, h("div", { class: "big" }, asPct(w.reacted)), h("div", {}, "of people who saw it reacted (weighted by online population)")),
      w.mood && h("div", { class: "card" }, h("div", { class: "big" }, asPct(w.mood.negative)), h("div", {}, "negative about the ad itself (first reaction per person, weighted)")),
      w.mood && h("div", { class: "card" }, h("div", { class: "big" }, asPct(w.mood.positive)), h("div", {}, "positive about the ad itself (first reaction per person, weighted)"))),
    r.audience && audienceCard(r.audience),
    run.agreement && agreementCard(run.agreement),
    h("h2", {}, "State by state"),
    h("p", { class: "muted" }, "Mood here counts all reactions, including replies to each other."),
    r.states.length > 5 ? stateTable(r) : h("div", { class: "cards" }, r.states.map((s) => h("div", { class: "card" },
      h("h3", {}, s.state),
      h("div", { class: "big" }, `${num(s.reacted)} of ${num(s.reached)}`),
      h("div", {}, "who saw something reacted"),
      moodBar(s.mood),
      h("p", { class: "muted" }, `${num(s.silent)} stayed silent. ${num(s.actions.like)} likes, ${num(s.actions.repost)} reposts, ${num(s.actions.quote)} quotes, ${num(s.actions.reply)} replies, ${num(s.actions.post)} new posts.`)))),
    r.moves.length > 0 && [h("h2", {}, "Around each move"),
      h("div", { class: "cards" }, r.moves.map((m) => h("div", { class: "card" },
        h("h3", {}, `${m.kinds.join(" + ")} after round ${m.after_round}`),
        h("strong", {}, `Round before: ${num(m.before.reactions)} reactions`), moodBar(m.before.mood),
        m.has_after ? [h("strong", {}, `Round after: ${num(m.after.reactions)} reactions`), moodBar(m.after.mood)]
                    : h("p", { class: "muted" }, "Run another round to see what follows."))))],
    h("h2", {}, "What drew the most"),
    h("div", { class: "stack" }, r.top_posts.length ? r.top_posts.map((p) => h("div", { class: "card post" },
      h("div", { class: "row" }, past ? h("strong", {}, `@${p.handle}`) : who(p)), h("div", { class: "text" }, p.text),
      h("div", { class: "muted" }, counts(p))))
      : h("p", {}, "Nothing drew a response yet.")),
    r.checks && checksCard(r.checks),
    past && run.themes && [h("h2", {}, "Themes"), h("div", { class: "card", style: "white-space:pre-wrap" }, run.themes)],
    !past && !run.model.demo && [h("h2", {}, "Themes"),
      h("div", { class: "card stack" },
        h("div", { class: "muted" }, "One extra model call on a sample of up to 150 written replies. The model writes it, so check it against the posts."),
        run.themes ? h("div", { style: "white-space:pre-wrap" }, run.themes) : null,
        h("div", {}, h("button", { disabled: S.job.busy, onclick: () => guard(async () => {
          await api("/api/summary", {}); await refresh(); }) }, "Summarise the written replies")))],
    !past && !run.model.demo && run.rounds > 0 && reportQuestion(),
    h("h2", {}, "What to keep in mind"),
    h("div", { class: "card" }, h("ul", {}, r.limits.map((s) => h("li", {}, s))),
      h("p", { class: "muted" }, `Scripted roles are counted separately from people: ${Object.entries(r.roles).map(([k, v]) => `${k} ${num(v)}`).join(", ") || "no activity"}.`),
      bad > 0 && h("p", { class: "muted" }, `${num(r.problems.error)} failed answers, ${num(r.problems.invalid)} unusable answers, ${num(r.problems.refused)} repeat actions the platform refused.`)));
}

// ------------------------------------------------------------------ data
const MEASURES = {
  women_10plus_years_schooling: "Women with 10+ years of school",
  women_ever_used_internet: "Women who ever used the internet",
  men_ever_used_internet: "Men who ever used the internet",
  women_with_mobile_they_use: "Women with a mobile they use",
  monthly_per_capita_consumption_without_imputation: "Monthly spending per person",
  wireless_connections: "Wireless connections (not people)",
  urban_population_share: "Urban share of population",
  projected_population: "Projected population, thousands",
};

async function loadPeople() {
  S.people = await api(`/api/people?state=${encodeURIComponent(S.filter)}&page=${S.page}`);
  S.page = S.people.page;
}

function audience() {
  const p = S.people;
  if (!p) return h("p", { class: "muted" }, "Loading...");
  const pick = h("select", { "aria-label": "Filter by state" },
    h("option", { value: "" }, "All accounts"),
    (p.sample || !S.run ? S.meta.states : S.run.config.states).map((s) => h("option", { value: s }, s)));
  pick.value = S.filter;
  pick.addEventListener("change", () => guard(async () => { S.filter = pick.value; S.page = 0; await loadPeople(); }));
  const turn = (step) => guard(async () => { S.page += step; await loadPeople(); });
  const get = (m, key) => (m.facts.find((f) => f.key === key) || {}).value || "";
  return [
    h("p", { class: "muted" }, p.sample ? "A small sample of how people are built. Start a run to see its whole crowd."
      : `The crowd in this run.${S.run ? ` ${num(S.run.report.profiles)} different fact sheets among ${num(S.run.people)} people.` : ""}`),
    h("div", { class: "row controls" }, h("div", { style: "width:260px" }, pick),
      h("button", { disabled: p.page === 0, onclick: () => turn(-1) }, "Previous"),
      h("span", { class: "muted" }, `Page ${num(p.page + 1)} of ${num(p.pages)} · ${num(p.total)} accounts`),
      h("button", { disabled: p.page + 1 >= p.pages, onclick: () => turn(1) }, "Next")),
    h("div", { class: "table" }, h("table", {},
      h("thead", {}, h("tr", {}, ["Account", "State", "Gender", "Age", "Lives in", "Habit"].map((t) => h("th", {}, t)))),
      h("tbody", {}, p.rows.map((m) => h("tr", {},
        h("td", {}, h("button", { class: "link", onclick: () => showPerson(m, []) }, `@${m.handle}`)),
        h("td", {}, m.state || "scripted role"),
        ["gender", "age", "area", "habit"].map((k) => h("td", {}, get(m, k))))))))];
}

// A long table is only built once its section is opened.
function lazy(title, make) {
  const box = h("details", {}, h("summary", {}, title));
  box.addEventListener("toggle", () => { if (box.open && box.children.length === 1) box.append(make()); });
  return box;
}

function viewPeople() {
  const meta = S.meta;
  const haveRows = Object.values(meta.dataset_rows).some((n) => n > 0);
  return h("div", {},
    h("h1", {}, "People and data"),
    h("p", {}, "Click an account to see where each fact came from."),
    h("div", { class: "card" },
      h("div", {}, haveRows ? `Synthetic persona rows on this computer: ${Object.entries(meta.dataset_rows).map(([s, n]) => `${s} ${num(n)}`).join(", ")}.`
        : "No synthetic persona file found, so people are built from published state figures and stated assumptions only. Large crowds will repeat the same combinations. Run scripts/fetch_personas.py to add detail."),
      h("div", {}, meta.notes.used ? `${meta.notes.used} community notes in use.` : "No community notes yet. Nothing is made up to fill the gap.",
        meta.notes.skipped ? ` ${meta.notes.skipped} incomplete notes were left out.` : "")),
    h("h2", {}, "Audience"),
    audience(),
    h("h2", {}, "Where the numbers come from"),
    lazy(`Published figures (${num(meta.facts.length)} rows)`, () => h("div", { class: "table" }, h("table", {},
      h("thead", {}, h("tr", {}, ["Region", "Measure", "Area", "Value", "Period", "Source"].map((t) => h("th", {}, t)))),
      h("tbody", {}, meta.facts.map((f) => h("tr", {},
        h("td", {}, f.region), h("td", {}, MEASURES[f.measure] || f.measure), h("td", {}, f.area),
        h("td", {}, f.unit === "percent" ? `${f.value}%` : f.unit === "INR" ? `Rs ${Number(f.value).toLocaleString("en-IN")}` : Number(f.value).toLocaleString("en-IN")),
        h("td", {}, f.period), h("td", {}, link(f.source_url, "open")))))))),
    lazy("Sources and terms", () => h("div", { class: "table" }, h("table", {},
      h("thead", {}, h("tr", {}, ["Source", "Period", "Licence or access", "In this download"].map((t) => h("th", {}, t)))),
      h("tbody", {}, meta.sources.map((s) => h("tr", {},
        h("td", {}, link(s.url, s.dataset)), h("td", {}, s.period), h("td", {}, s.licence_or_access), h("td", {}, s.in_this_pack))))))));
}

// ------------------------------------------------------------------ past runs
const when = (name) => `${name.slice(6, 8)}.${name.slice(4, 6)}.${name.slice(0, 4)} ${name.slice(9, 11)}:${name.slice(11, 13)}`;

async function loadHistory() {
  S.history = (await api("/api/runs")).runs;
  S.picked = S.picked.filter((n) => S.history.some((x) => x.name === n));
}

const openRun = (name) => guard(async () => {
  S.past = { name, data: await api(`/api/run?name=${encodeURIComponent(name)}`) };
  S.compare = null; window.scrollTo(0, 0);
});

const compareRuns = () => guard(async () => {
  const names = [...S.picked].sort();
  S.compare = await Promise.all(names.map(async (name) => ({ name, data: await api(`/api/run?name=${encodeURIComponent(name)}`) })));
  S.past = null; window.scrollTo(0, 0);
});

const countsAdMood = (r) => r.states.every((s) => s.ad_mood);

// onAd: both runs being compared count the ad itself. Older saved runs only count all reactions.
function totals(r, weighted, onAd) {
  if (weighted) {
    const mood = onAd ? r.weighted.mood : r.weighted.conversation || r.weighted.mood;
    return { reacted: r.weighted.reacted, positive: mood.positive, negative: mood.negative };
  }
  const sum = (f) => r.states.reduce((n, s) => n + f(s), 0);
  const ad = (s) => (onAd ? s.ad_mood : s.mood);
  const moods = sum((s) => labelled(ad(s)));
  return { reacted: share(sum((s) => s.reacted), sum((s) => s.reached)),
           positive: share(sum((s) => ad(s).positive), moods), negative: share(sum((s) => ad(s).negative), moods) };
}

function viewCompare([a, b]) {
  const A = a.data, B = b.data;
  const same = [["states", "states"], ["crowd", "crowd size"], ["seed", "seed"], ["paid_reach", "paid reach"],
                ["language", "reply language"], ["attitudes", "leanings setting"], ["ad_format", "how it is seen"],
                ["audience_share", "target audience share"], ["batch", "people per call"]];
  const differs = same.filter(([k]) => JSON.stringify(A.config[k]) !== JSON.stringify(B.config[k])).map(([, label]) => label);
  if (A.rounds !== B.rounds) differs.push("number of rounds");
  if (A.model.model !== B.model.model) differs.push("model");
  const both = !!(A.report.weighted?.mood && B.report.weighted?.mood);
  const onAd = countsAdMood(A.report) && countsAdMood(B.report);
  const ta = totals(A.report, both, onAd), tb = totals(B.report, both, onAd);
  const gap = (x, y) => (x === null || y === null ? "-" : `${y - x >= 0 ? "+" : ""}${Math.round((y - x) * 100)} points`);
  const table = (heads, rows) => h("div", { class: "table" }, h("table", {},
    h("thead", {}, h("tr", {}, heads.map((t) => h("th", {}, t)))),
    h("tbody", {}, rows.map((row) => h("tr", {}, row.map((c) => h("td", {}, c)))))));
  const other = new Map(B.report.states.map((s) => [s.state, s]));
  return h("div", {},
    h("button", { onclick: () => { S.compare = null; render(); } }, "Back to past runs"),
    h("h1", {}, "Compare two runs"),
    (A.model.demo || B.model.demo) && h("p", { class: "error-note" }, "At least one of these is a demo run, so the comparison means nothing."),
    differs.length > 0 && h("p", { class: "error-note" }, `These runs differ in more than the ad: ${differs.join(", ")}. The gap below may come from that.`),
    h("div", { class: "cards" }, [a, b].map((x, i) => h("div", { class: "card" }, h("h3", {}, `${i ? "B" : "A"}: ${x.data.config.brand_name}`),
      h("div", { class: "muted" }, `${when(x.name)}, ${num(x.data.people)} people, ${x.data.rounds} rounds`),
      h("p", { style: "white-space:pre-wrap" }, x.data.config.campaign)))),
    h("h2", {}, "Totals"),
    h("p", { class: "muted" }, onAd ? "Mood is about the ad itself: the first reaction of each person."
      : "Mood counts all reactions, including replies to each other, because at least one of these runs was saved without the ad-only count."),
    table(["", "A", "B", "B compared with A"], [["Reacted", "reacted"], ["Positive", "positive"], ["Negative", "negative"]]
      .map(([label, k]) => [label, asPct(ta[k]), asPct(tb[k]), gap(ta[k], tb[k])])),
    h("h2", {}, "Negative share by state (all reactions)"),
    table(["State", "A", "B", "B compared with A"], A.report.states.filter((s) => other.has(s.state)).map((s) => {
      const x = share(s.mood.negative, labelled(s.mood)), y = share(other.get(s.state).mood.negative, labelled(other.get(s.state).mood));
      return [s.state, asPct(x), asPct(y), gap(x, y)];
    })),
    h("p", { class: "muted" }, "One run each. Differences of a few points are likely chance. Repeat with another seed before trusting a gap."));
}

function viewHistory() {
  if (S.compare) return viewCompare(S.compare);
  if (S.past) return h("div", {}, h("button", { onclick: () => { S.past = null; render(); } }, "Back to past runs"),
    viewReport(S.past.data, S.past.name));
  if (!S.history) return h("p", { class: "muted" }, "Loading...");
  const pick = (name) => {
    const box = h("input", { type: "checkbox", checked: S.picked.includes(name), "aria-label": `Compare the run from ${when(name)}` });
    box.addEventListener("change", () => {
      S.picked = box.checked ? [...S.picked, name].slice(-2) : S.picked.filter((n) => n !== name);
      render();
    });
    return box;
  };
  return h("div", {},
    h("h1", {}, "Past runs"),
    h("p", {}, "Open a saved report, or tick two and compare them. Saved runs cannot be continued."),
    h("p", { class: "muted" }, "To test one ad against another: run the first, change only the ad on New run, run again, then compare. A plain or deliberately weak ad makes a good control: if it scores as well as yours, do not trust the difference between your ideas."),
    h("div", { class: "row controls" }, h("button", { class: "primary", disabled: S.picked.length !== 2, onclick: compareRuns }, "Compare the two ticked")),
    S.history.length === 0 ? h("p", {}, "No saved runs yet.") : h("div", { class: "table" }, h("table", {},
      h("thead", {}, h("tr", {}, ["Compare", "When", "Brand", "Ad", "People", "States", "Rounds", ""].map((t) => h("th", {}, t)))),
      h("tbody", {}, S.history.map((x) => h("tr", {}, h("td", {}, pick(x.name)), h("td", {}, when(x.name)),
        h("td", {}, x.brand, x.demo ? [" ", h("span", { class: "chip" }, "demo")] : null),
        h("td", {}, clip(x.campaign, 70)), h("td", {}, num(x.people)), h("td", {}, num(x.states)), h("td", {}, num(x.rounds)),
        h("td", {}, h("div", { class: "row" }, h("button", { onclick: () => openRun(x.name) }, "Open"),
          x.rounds > 0 && watch(x.name, "Watch")))))))));
}

// ------------------------------------------------------------------ shell
function render() {
  status();
  if (!S.meta) return;
  saveForm();
  document.querySelectorAll("#tabs button").forEach((b) => b.classList.toggle("on", b.dataset.tab === S.tab));
  const demo = S.meta.backend.demo;
  $("#banner").className = "banner" + (demo ? " demo" : "");
  $("#banner").textContent = demo
    ? "DEMO MODE: actions are dice rolls and text is placeholder. Nothing here is about your campaign."
    : "Everything here is simulated. No real person said any of it.";
  const view = { new: viewNew, feed: viewFeed, report: () => viewReport(), people: viewPeople, history: viewHistory }[S.tab];
  $("#main").replaceChildren(view());
}

document.querySelectorAll("#tabs button").forEach((b) =>
  b.addEventListener("click", () => guard(async () => {
    S.tab = b.dataset.tab; window.scrollTo(0, 0);
    if (S.tab === "people") { render(); await loadPeople(); }
    if (S.tab === "history") { S.past = null; S.compare = null; render(); await loadHistory(); }
  })));

guard(async () => {
  S.meta = await api("/api/meta");
  S.form.states = [...S.meta.states];
  restoreForm();
  document.addEventListener("input", saveForm);
  document.addEventListener("change", saveForm);
  await refresh();
  if (S.run || S.job.busy) S.tab = "feed";
  // Links back from the live screen name the tab they want.
  const wanted = location.hash.slice(1);
  if (["new", "feed", "report", "history"].includes(wanted)) S.tab = wanted;
  if (S.tab === "history") await loadHistory();
  if (S.job.busy) { render(); await poll(); }
});
