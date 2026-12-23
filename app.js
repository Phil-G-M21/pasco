"use strict";
{
const KEY = "pasco.v1", VERSION_FILES = "data/";
const $ = (s, r = document) => r.querySelector(s);
const main = $("#main");
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

/* Text markup used in the data files: `code`, **bold**, x^{2}, x_{i}, [[top // bottom]] */
function md(s) {
  const codes = [];
  let h = String(s).replace(/`([^`]*)`/g, (_, c) => (codes.push(c), `\u0001${codes.length - 1}\u0002`));
  h = esc(h).replace(/\*\*(.+?)\*\*/g, "<b>$1</b>")
    .replace(/\^\{([^{}]*)\}/g, "<sup>$1</sup>").replace(/_\{([^{}]*)\}/g, "<sub>$1</sub>")
    .replace(/\[\[(.+?) \/\/ (.+?)\]\]/g, '<span class="fr"><span>$1</span><span>$2</span></span>')
    .replace(/\n/g, "<br>");
  return h.replace(/\u0001(\d+)\u0002/g, (_, i) => `<code>${esc(codes[i])}</code>`);
}
const plain = (s) => String(s).replace(/\[\[(.+?) \/\/ (.+?)\]\]/g, "($1)/($2)").replace(/\*\*|`/g, "").replace(/\^\{([^{}]*)\}/g, "^$1").replace(/_\{([^{}]*)\}/g, "_$1");

const FIGS = {
  bands: `<svg viewBox="0 0 420 250" role="img" aria-label="Energy band diagram with a distance marked X between the two bands"><g font-family="var(--ui)" font-size="16" fill="var(--ink)"><rect x="110" y="16" width="270" height="62" fill="var(--rule)"/><text x="245" y="52" text-anchor="middle">Conduction band</text><rect x="110" y="172" width="270" height="62" fill="var(--rule)"/><text x="245" y="208" text-anchor="middle">Valence band</text><path d="M82 80V170M75 90l7-11 7 11M75 160l7 11 7-11" fill="none" stroke="var(--ink)" stroke-width="2"/><text x="46" y="133" font-size="24" font-weight="700">X</text><path d="M110 78H396M110 172H396" stroke="var(--ink)" stroke-width="2"/><text x="398" y="83" font-size="15">Ec</text><text x="398" y="177" font-size="15">Ev</text><circle cx="340" cy="60" r="7"/><circle cx="340" cy="190" r="7" fill="var(--sheet)" stroke="var(--ink)" stroke-width="2"/></g></svg>`,
  projection: `<svg viewBox="0 0 420 210" role="img" aria-label="Vectors u and v from one point, with the shadow of u on v marked X"><g fill="none" stroke="var(--ink)" stroke-width="3"><path d="M40 150H380M368 142l14 8-14 8"/><path d="M40 150L240 32M224 33l17-1-8 15"/><path d="M240 34V150" stroke-dasharray="6 6" stroke-width="2"/><path d="M226 150v-14h14" stroke-width="2"/><path d="M78 150a40 40 0 0 0-5-20" stroke-width="2"/><path d="M40 166v14H240v-14" stroke="var(--form)"/></g><g font-family="var(--ui)" font-size="20" fill="var(--ink)"><text x="248" y="32">u</text><text x="386" y="140">v</text><text x="86" y="141" font-size="17">θ</text><text x="132" y="204" font-size="22" font-weight="700">X</text></g></svg>`,
};

/* ---------- dates ---------- */
const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const today = () => iso(new Date());
const day = (s) => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); };
const add = (s, n) => { const d = day(s); d.setDate(d.getDate() + n); return iso(d); };
const between = (a, b) => Math.round((day(b) - day(a)) / 864e5);
const long = (s) => day(s).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" });

/* ---------- saved progress ---------- */
const blank = () => ({ cards: {}, days: {}, topics: {}, written: {}, size: 10, exam: "", paper: null, run: null });
let S = blank(), canSave = true;
try { S = Object.assign(blank(), JSON.parse(localStorage.getItem(KEY) || "{}")); } catch { canSave = false; }
function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { canSave = false; } }

/* ---------- questions ---------- */
let INDEX, COURSES = [], WRITTEN = [], Q = new Map(), T = new Map();
async function load() {
  const get = async (f) => { const r = await fetch(VERSION_FILES + f, { cache: "no-cache" }); if (!r.ok) throw new Error(f); return r.json(); };
  INDEX = await get("index.json");
  const [cs, w] = await Promise.all([Promise.all(INDEX.courses.map((c) => get(c + ".json"))), get("written.json")]);
  COURSES = cs; WRITTEN = w.questions;
  for (const c of COURSES) for (const t of c.topics) {
    T.set(t.id, { ...t, course: c });
    for (const q of t.questions) Q.set(q.id, { ...q, topic: t, course: c });
  }
}
const active = (t) => S.topics[t.id] ?? t.status === "covered";
const marked = (q) => q.type !== "written";
const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const item = (q) => ({ id: q.id, order: q.type === "mcq" ? shuffle(q.options.map((_, i) => i)) : null, ans: null, ok: null });

/* 10 random questions. Up to half are ones you missed or are due to see again, the rest are new, spread over your courses. */
function makePaper() {
  const pool = [...Q.values()].filter((q) => marked(q) && active(q.topic)), t = today(), n = S.size;
  const due = shuffle(pool.filter((q) => S.cards[q.id]?.due <= t)).sort((a, b) => S.cards[a.id].box - S.cards[b.id].box);
  const pick = due.slice(0, Math.ceil(n / 2));
  const fresh = shuffle(COURSES.map((c) => shuffle(pool.filter((q) => q.course === c && !S.cards[q.id]))).filter((l) => l.length));
  while (pick.length < n && fresh.some((l) => l.length)) for (const l of fresh) if (l.length && pick.length < n) pick.push(l.pop());
  const used = new Set(pick);
  for (const q of [...due, ...shuffle(pool.slice())]) if (pick.length < n && !used.has(q)) { used.add(q); pick.push(q); }
  return { kind: "paper", date: t, title: long(t), items: shuffle(pick).map(item), i: 0 };
}
const GAP = [1, 2, 4, 8, 15, 25];
function record(id, ok) {
  const t = today(), c = S.cards[id] || { box: 0, seen: 0, right: 0, last: "" };
  if (!ok) c.box = 0; else if (c.last !== t || !c.seen) c.box = Math.min(5, c.box + 1);
  c.seen++; if (ok) c.right++;
  c.last = t; c.due = add(t, GAP[c.box]); c.ok = ok; S.cards[id] = c;
  const d = (S.days[t] ||= { n: 0, right: 0 }); d.n++; if (ok) d.right++;
}

/* ---------- marking ---------- */
function toNumber(raw) {
  let s = raw.toLowerCase().replace(/[−–]/g, "-").replace(/\s+/g, "").replace(/,(?=\d{3}(\D|$))/g, "").replace(/,/g, ".")
    .replace(/^=/, "").replace(/(^|[+\-/(])10\^/g, "$11x10^").replace(/[x×*]10\^?\(?([-+]?\d+)\)?/g, "e$1");
  const num = "(?:\\d+\\.?\\d*|\\.\\d+)(?:e[-+]?\\d+)?", one = `(?:${num})?(?:√|sqrt)\\(?(?:${num})\\)?|${num}`;
  const m = s.match(new RegExp(`^([-+]?)\\(?(${one})\\)?(?:/\\(?([-+]?)(${one})\\)?)?(.*)$`));
  if (!m || /^(?:[\d.^*]|\/[\d.(√])/.test(m[5])) return NaN;
  const val = (p) => { const r = p.match(/^(.*?)(?:√|sqrt)\(?(.*?)\)?$/); return r ? (r[1] ? +r[1] : 1) * Math.sqrt(+r[2]) : +p; };
  let v = val(m[2]); if (m[4]) v /= (m[3] === "-" ? -1 : 1) * val(m[4]);
  return m[1] === "-" ? -v : v;
}
const lines = (s) => s.split("\n").map((l) => l.trim().replace(/\s+/g, " ")).filter(Boolean).join("\n");
const tight = (s) => s.toLowerCase().replace(/\s+/g, "").replace(/^0[xb]/, "").replace(/^0+(?=\w)/, "");
function check(q, ans) {
  if (q.type === "mcq") return ans === 0;
  if (q.type === "output") return lines(ans) === lines(q.answer);
  if (q.type === "text") return [q.answer, ...(q.accept || [])].some((a) => tight(a) === tight(ans));
  const v = toNumber(ans), tol = q.tol ?? 0.02;
  return Math.abs(v - q.answer) <= Math.max(Math.abs(q.answer) * tol, 1e-12);
}
function near(q, ans) {
  if (q.type !== "number" || !q.answer) return "";
  const r = toNumber(ans) / q.answer;
  if (Math.abs(r + 1) < 0.02) return "Your number is right but the sign is wrong.";
  const p = Math.log10(Math.abs(r));
  if (r > 0 && Math.abs(p) > 0.5 && Math.abs(p - Math.round(p)) < 0.01) return "Your digits are right but the power of ten is off. Check the units.";
  return "";
}
const sci = (n) => { const a = Math.abs(n); if (n && (a >= 1e6 || a < 1e-3)) { const e = Math.floor(Math.log10(a) + 1e-12); return `${+(n / 10 ** e).toPrecision(4)} × 10^{${e}}`.replace("-", "−"); } return String(+n.toPrecision(5)).replace("-", "−"); };
const rightText = (q) => q.type === "mcq" ? q.options[0] : q.type === "number" ? `${q.answerText || sci(q.answer)}${q.unit ? (q.unit === "°" || q.unit === "%" ? "" : " ") + q.unit : ""}` : q.answer;

/* ---------- running a paper ---------- */
let R = null, timer = null;
const L = "ABCD";
const doneOf = (r) => r.items.filter((x) => x.ok !== null || (r.mock && !r.over && x.ans !== null)).length;
function valid(r) { r.items = r.items.filter((x) => Q.has(x.id) && (!x.order || x.order.length === Q.get(x.id).options.length)); return r.items.length ? r : null; }
function start(r) { S.run = r; save(); if (location.hash === "#run") route(); else location.hash = "run"; }
function practice(title, qs) { if (!qs.length) return toast("Nothing to practise there yet."); start({ kind: "practice", title, items: qs.map(item), i: 0 }); }

function runView(r) {
  R = r; clearInterval(timer);
  const total = r.items.length, live = r.mock && !r.over;
  if (r.i >= total) return endView(r);
  const it = r.items[r.i], q = Q.get(it.id), shown = it.ok !== null && !live;
  const strip = r.items.map((x, i) => `<li><button data-go="${i}" ${i === r.i ? 'aria-current="true"' : ""} aria-label="Question ${i + 1}${state(x, live)}"><span class="bub ${cls(x, live)}">${i + 1}</span></button></li>`).join("");
  main.innerHTML = `
  <h1>${esc(r.title)}</h1>
  <p class="lede">${r.kind === "paper" ? `Answer all ${total} questions. Work on paper first, then pick or type your answer.` : live ? `${total} questions. Nothing is marked until you finish. <b id="clock"></b>` : `${total} question${total > 1 ? "s" : ""}. Work on paper first, then pick or type your answer.`}</p>
  <ol class="strip ${total > 12 ? "many" : ""}">${strip}</ol>
  <div class="exam">
    <section class="sheet q" aria-label="Question ${r.i + 1}">
      <div class="meta"><span>Question ${r.i + 1} of ${total}</span><span>${esc(q.course.name)}</span></div>
      <div class="ask">${md(q.q)}</div>
      ${q.fig ? `<div class="fig">${FIGS[q.fig]}</div>` : ""}
      ${q.code ? `<pre><code>${esc(q.code.join("\n"))}</code></pre>` : ""}
      <form id="f">${field(q, it, shown)}${shown ? result(q, it) : ""}
      <div class="row">${buttons(r, it, shown, live)}</div></form>
    </section>
    <aside class="sheet card"><h2>Answer sheet</h2><ol class="lines">${r.items.map((x, i) => line(x, i, r, live)).join("")}</ol>
    <p class="hint">${live ? "You can change any answer before you finish." : "Click a number to go back to it."}</p></aside>
  </div>`;
  if (live) { tick(r); timer = setInterval(() => tick(r), 1000); }
  const box = $("#ans"); if (box && !shown && matchMedia("(hover:hover)").matches) box.focus({ preventScroll: true });
}
const state = (x, live) => live ? (x.ans !== null ? ", answered" : "") : x.ok === null ? "" : x.ok ? ", right" : ", wrong";
const cls = (x, live) => live ? (x.ans !== null ? "on" : "") : x.ok === null ? "" : x.ok ? "ok" : "no on";
function line(x, i, r, live) {
  const q = Q.get(x.id), shown = x.ok !== null && !live;
  const cell = q.type === "mcq"
    ? `<span class="bs">${x.order.map((o, k) => `<span class="bub ${x.ans === o ? "on" : ""} ${shown && o === 0 ? "ok" : ""}" ${i === r.i && !shown ? `data-pick="${o}"` : ""}>${L[k]}</span>`).join("")}</span>`
    : `<span class="slot ${shown ? (x.ok ? "ok" : "no") : ""}">${x.ans === null ? "" : esc(String(x.ans).split("\n").join(" "))}</span>`;
  return `<li><button class="line" data-go="${i}" ${i === r.i ? 'aria-current="true"' : ""} aria-label="Question ${i + 1}${state(x, live)}"><i></i><span class="n">${i + 1}</span>${cell}</button></li>`;
}
function field(q, it, shown) {
  if (q.type === "mcq") return `<ul class="opts">${it.order.map((o, k) => {
    const c = [it.ans === o ? "on" : "", shown && o === 0 ? "ok" : "", shown && it.ans === o && o ? "no" : ""].join(" ");
    return `<li><button type="button" class="opt ${c}" data-pick="${o}" aria-pressed="${it.ans === o}" ${shown ? "disabled" : ""}><span class="bub">${L[k]}</span><span>${md(q.options[o])}${shown && o === 0 ? '<span class="tag">Right answer</span>' : ""}${shown && it.ans === o && o ? '<span class="tag">You picked this</span>' : ""}</span></button></li>`;
  }).join("")}</ul>`;
  const v = it.ans === null ? "" : esc(it.ans), dis = shown ? "disabled" : "";
  if (q.type === "output") return `<div class="enter"><label class="hint" for="ans" style="width:100%;margin:0">Type exactly what is printed</label><textarea id="ans" spellcheck="false" autocapitalize="off" autocomplete="off" ${dis}>${v}</textarea></div><p class="hint" id="msg"></p>`;
  return `<div class="enter"><label class="hint" for="ans" style="width:100%;margin:0">Your answer</label><input id="ans" autocomplete="off" autocapitalize="off" spellcheck="false" ${dis} value="${v}">${q.unit ? `<span class="unit">${md(q.unit)}</span>` : ""}</div>
  <p class="hint" id="msg">${q.type === "number" && !shown ? "3/4, 0.75 and 1.5x10^10 all work. Small rounding differences are fine." : ""}</p>`;
}
function result(q, it) {
  const tip = it.ok ? "" : near(q, String(it.ans));
  return `<section class="why" id="why"><h2 class="${it.ok ? "r" : "w"}">${it.ok ? "Right" : "Not this time"}</h2>
  ${it.ok || q.type === "mcq" ? "" : `${tip ? `<p class="given">${tip}</p>` : ""}<div class="given" style="margin-bottom:12px">Answer: ${q.type === "output" ? `<pre style="margin:6px 0 0"><code>${esc(q.answer)}</code></pre>` : `<b>${md(rightText(q))}</b>`}</div>`}
  <ol>${q.why.map((w) => `<li>${md(w)}</li>`).join("")}</ol></section>`;
}
function buttons(r, it, shown, live) {
  const last = r.i === r.items.length - 1;
  if (live) return `<button class="main">${last ? "Save answer" : "Save and go on"}</button><button type="button" data-act="finish">Finish and mark</button>`;
  if (shown) return `<button class="main">${doneOf(r) === r.items.length ? "See your score" : "Next question"}</button>`;
  return `<button class="main">Check answer</button>${last ? "" : `<button type="button" class="plain" data-act="skip">Skip for now</button>`}`;
}
function tick(r) {
  const left = Math.max(0, Math.round((r.ends - Date.now()) / 1000)), c = $("#clock");
  if (c) c.textContent = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")} left`;
  if (!left) { toast("Time is up."); finishMock(r); }
}
function finishMock(r) {
  clearInterval(timer);
  if (r.over) return;
  r.over = true;
  for (const x of r.items) { x.ok = x.ans !== null && check(Q.get(x.id), x.ans); if (x.ans === null) x.ans = Q.get(x.id).type === "mcq" ? -1 : ""; record(x.id, x.ok); }
  r.i = r.items.length; save(); runView(r); scrollTo(0, 0);
}
function read(q, it) {
  const m = $("#msg"), fail = (t) => { if (m) { m.textContent = t; m.className = "hint err"; } else toast(t); return false; };
  if (q.type === "mcq") return it.ans === null ? fail("Pick an answer first.") : true;
  const v = $("#ans").value;
  if (!v.trim()) return fail("Type an answer first.");
  if (q.type === "number" && !Number.isFinite(toNumber(v))) return fail("That is not a number I can read. Try 3/4, 0.75 or 1.5x10^10.");
  it.ans = v.trimEnd(); return true;
}
function advance(r) {
  const open = (x) => r.mock && !r.over ? x.ans === null : x.ok === null;
  let n = r.items.findIndex((x, i) => i > r.i && open(x));
  if (n < 0) n = r.items.findIndex(open);
  r.i = n < 0 ? (r.mock && !r.over ? r.i : r.items.length) : n;
}
function submit() {
  const r = R, it = r.items[r.i], q = Q.get(it.id), live = r.mock && !r.over;
  if (it.ok !== null && !live) { advance(r); save(); runView(r); scrollTo(0, 0); return; }
  if (!read(q, it)) return;
  if (live) { const at = r.i; advance(r); save(); runView(r); if (r.i === at) toast("All answered. Finish when you are ready."); return; }
  it.ok = check(q, it.ans); record(it.id, it.ok); save(); header(); runView(r);
  const w = $("#why"); if (w && w.getBoundingClientRect().bottom > innerHeight) w.scrollIntoView({ block: "center" });
  $("#f .main").focus({ preventScroll: true });
}
function endView(r) {
  const right = r.items.filter((x) => x.ok).length, n = r.items.length, miss = r.items.filter((x) => !x.ok);
  const by = new Map(); for (const x of r.items) { const c = Q.get(x.id).course.name, o = by.get(c) || [0, 0]; o[1]++; if (x.ok) o[0]++; by.set(c, o); }
  main.innerHTML = `<h1>${esc(r.title)}</h1><div class="two" style="margin-top:20px"><section class="sheet pad">
  <p class="score">${right}/${n}</p>
  <p>${right === n ? "Full marks." : miss.length === 1 ? "One to look at again. It will come back tomorrow." : `${miss.length} to look at again. They will come back tomorrow.`}${r.kind === "paper" ? " Your next 10 are ready after midnight.".replace("10", S.size) : ""}</p>
  ${[...by].map(([c, [a, b]]) => `<div class="prow"><span>${esc(c)}</span><span class="bar"><b style="width:${100 * a / b}%"></b></span><span>${a}/${b}</span></div>`).join("")}
  <div class="row" style="margin-top:22px">${miss.length ? '<button class="main" data-act="redo">Redo the ones you missed</button>' : ""}<button data-act="copy">Copy results for Claude</button><a class="btn" href="#practice">Practise a topic</a></div></section>
  <section class="sheet pad"><h2>${miss.length ? "What you missed" : "Look back"}</h2><ol class="missed">${r.items.map((x, i) => (miss.length && x.ok) ? "" : `<li><button data-go="${i}">${md(Q.get(x.id).q.split("\n")[0])}</button></li>`).join("")}</ol></section></div>`;
}

/* ---------- pages ---------- */
function header() {
  const e = S.exam || INDEX.exam.date, n = between(today(), e);
  $("#count").innerHTML = n > 1 ? `<b>${n}</b> days to exams` : n === 1 ? "<b>Exams start tomorrow</b>" : n === 0 ? "<b>Exams start today</b>" : "";
  const h = location.hash.slice(1).split("-")[0] || "today";
  for (const a of document.querySelectorAll("nav a")) a.hash === "#" + (h === "run" ? "practice" : h) ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current");
}
function todayPage() {
  if (S.paper?.date !== today() || !valid(S.paper)) { S.paper = makePaper(); save(); }
  if (!S.paper.items.length) { main.innerHTML = `<h1>No questions to set</h1><p>Every topic is switched off. Open Practice and tick at least one topic for your daily questions.</p><a class="btn main" href="#practice">Open Practice</a>`; return; }
  runView(S.paper);
}
const stat = (qs) => { let k = 0, s = 0; for (const q of qs) { const c = S.cards[q.id]; if (c) (c.box >= 3 ? k++ : s++); } return [k, s, qs.length]; };
const bar = ([k, s, n]) => `<span class="bar" role="img" aria-label="${k} of ${n} known, ${s} still learning"><b style="width:${100 * k / n}%"></b><u style="width:${100 * s / n}%"></u></span>`;
function practicePage(open) {
  main.innerHTML = `<h1>Practice</h1><p class="lede">Open a topic for its key points and all its questions. Ticked topics feed your daily questions, so tick a new one when you finish studying it.</p>` + COURSES.map((c) => {
    return `<section class="sheet course" id="c-${c.id}"><div class="head"><h2>${esc(c.name)}</h2><button data-mock="${c.id}">Mock exam, 20 questions in 30 min</button></div>` + c.topics.map((t) => {
      if (t.status === "soon") return `<div class="soon"><span>${esc(t.name)}</span><span>Not added yet</span></div>`;
      const qs = t.questions.filter(marked), rec = t.questions.filter((q) => !marked(q)), st = stat(qs), miss = qs.filter((q) => S.cards[q.id] && S.cards[q.id].ok === false).length;
      return `<details ${open === t.id ? "open" : ""} data-t="${t.id}"><summary><span>${esc(t.name)}</span>${bar(st)}<span class="st">${active(t) ? "Daily" : "Off"}</span></summary><div class="in">
      <ul class="notes">${t.notes.map((n) => `<li>${md(n)}</li>`).join("")}</ul>
      <label class="sw"><input type="checkbox" id="on-${t.id}" data-topic="${t.id}" ${active(t) ? "checked" : ""}> Use in my daily questions</label>
      <div class="row" style="margin-top:10px"><button class="main" data-prac="${t.id}">Practise all ${qs.length}</button>${miss ? `<button data-miss="${t.id}">Only the ${miss} I missed</button>` : ""}</div>${rec.length ? `<h3 style="margin-top:22px">Write these out from memory, then check</h3>${rec.map((q) => `<details class="rec"><summary>${md(q.q)}</summary><ul class="scheme">${q.answer.map((a) => `<li>${md(a)}</li>`).join("")}${q.why.map((a) => `<li class="hint">${md(a)}</li>`).join("")}</ul></details>`).join("")}` : ""}</div></details>`;
    }).join("") + `</section>`;
  }).join("");
  if (open) $(`[data-t="${open}"]`)?.scrollIntoView({ block: "center" });
}
function writtenPage(id) {
  const total = (w) => w.parts.reduce((n, p) => n + p.marks, 0), w = WRITTEN.find((x) => x.id === id);
  if (!w) {
    main.innerHTML = `<h1>Written questions</h1><p class="lede">Long exam-style questions. Solve one on paper, then open the marking scheme and give yourself the marks you earned.</p>` + COURSES.map((c) => {
      const l = WRITTEN.filter((x) => x.course === c.id); if (!l.length) return "";
      return `<section class="sheet course"><div class="head"><h2>${esc(c.name)}</h2></div>${l.map((x) => { const g = S.written[x.id]; return `<a class="soon" style="color:var(--ink);text-decoration:none" href="#written-${x.id}"><span>${esc(x.title)}</span><span style="white-space:nowrap">${g ? `<b>${g.m}/${total(x)}</b>` : `${total(x)} marks`}</span></a>`; }).join("")}</section>`;
    }).join(""); return;
  }
  const n = total(w), g = S.written[id];
  main.innerHTML = `<p><a href="#written">All written questions</a></p><h1>${esc(w.title)}</h1><p class="lede">${n} marks. Give yourself about ${Math.round(n * 1.5)} minutes.</p>
  <section class="sheet pad"><div class="ask">${md(w.intro)}</div>${w.parts.map((p, i) => `<div class="part"><div>(${"abcdefg"[i]}) ${md(p.q)}</div><div class="mk">${p.marks} mark${p.marks > 1 ? "s" : ""}</div></div><ul class="scheme" hidden>${p.scheme.map((s) => `<li>${md(s)}</li>`).join("")}</ul>`).join("")}
  ${w.code ? `<div class="model" hidden><h3>One way to write it</h3><pre><code>${esc(w.code)}</code></pre></div>` : ""}
  <div class="row"><button class="main" data-act="scheme">I have finished, show the marking scheme</button></div>
  <form id="wm" hidden class="row"><label for="got">Marks you earned out of ${n}</label><input id="got" type="number" min="0" max="${n}" step="1" inputmode="numeric" style="width:100px" value="${g ? g.m : ""}"><button class="main">Save my mark</button></form></section>`;
}
function progressPage() {
  const all = [...Q.values()].filter(marked), [k, s, n] = stat(all), t = today();
  const days = Array.from({ length: 14 }, (_, i) => add(t, i - 13)), top = Math.max(10, ...days.map((d) => S.days[d]?.n || 0));
  let streak = 0; for (let d = S.days[t] ? t : add(t, -1); S.days[d]; d = add(d, -1)) streak++;
  const weak = [...T.values()].map((x) => { const c = x.questions.map((q) => S.cards[q.id]).filter(Boolean); const a = c.reduce((m, y) => m + y.seen, 0), b = c.reduce((m, y) => m + y.right, 0); return { x, a, r: a ? b / a : 1 }; }).filter((y) => y.a >= 3 && y.r < 0.75).sort((a, b) => a.r - b.r).slice(0, 5);
  main.innerHTML = `<h1>${k + s ? `You know ${k} of ${n} questions` : "Nothing answered yet"}</h1>
  <p class="lede">${k + s ? `${s} more are still being learned. A question counts as known after you get it right on three separate days. ${streak > 1 ? `You have practised ${streak} days in a row.` : ""}` : "Answer today's questions and your progress shows up here."}</p>
  <div class="two"><section class="sheet pad"><h2>By course</h2>${COURSES.map((c) => { const st = stat([...Q.values()].filter((q) => q.course === c && marked(q))); return `<div class="prow"><span>${esc(c.name)}</span>${bar(st)}<span>${st[0]}/${st[2]}</span></div>`; }).join("")}
  <h2 style="margin-top:28px">Last 14 days</h2><div class="days" role="img" aria-label="Questions answered each day">${days.map((d) => { const x = S.days[d]; return `<div style="height:${x ? 100 * x.n / top : 0}%" title="${long(d)}: ${x ? `${x.right} right of ${x.n}` : "none"}">${x ? `<b style="height:${100 * x.right / x.n}%"></b>` : ""}</div>`; }).join("")}</div><p class="hint">Full bar: questions answered. Dark part: right first time that day or on a redo.</p></section>
  <div><section class="sheet pad" style="margin-bottom:26px"><h2>Weakest topics</h2>${weak.length ? weak.map((y) => `<div class="prow" style="grid-template-columns:minmax(0,1fr) auto"><span>${esc(y.x.name)}<br><span class="hint">${esc(y.x.course.name)}, ${Math.round(y.r * 100)}% right</span></span><button data-prac="${y.x.id}">Practise</button></div>`).join("") : "<p>None yet. A topic shows here when you get less than 75% of it right.</p>"}
  <p style="margin-top:16px">Paste your results into Claude and ask for more questions on what you keep missing.</p><button data-act="copyall">Copy results for Claude</button></section>
  <section class="sheet pad set"><h2>Settings</h2>
  <label>Questions a day <select id="size">${[5, 10, 15, 20].map((x) => `<option ${x === S.size ? "selected" : ""}>${x}</option>`).join("")}</select></label>
  <label>First exam <input type="date" id="exam" value="${S.exam || INDEX.exam.date}"></label>
  <p class="hint" style="margin:0">${canSave ? "Progress is saved in this browser only. Save a backup to move it to another phone or laptop." : "This browser is not letting Pasco save, so progress will be lost when you close it."}</p>
  <div class="row">${self === top ? '<button data-act="backup">Save a backup</button>' : ""}<button data-act="restore">Load a backup</button><input type="file" id="file" accept=".json" hidden></div>
  <button class="plain" data-act="erase">Erase my progress</button><p class="hint" style="margin:0">Questions last updated ${long(INDEX.updated)}.</p></section></div></div>`;
}
function report(items) {
  const miss = items ? items.filter((x) => !x.ok) : null;
  const out = [`My Pasco results, ${long(today())}`];
  if (items) out.push(`Score: ${items.length - miss.length}/${items.length}`);
  else for (const c of COURSES) { const st = stat([...Q.values()].filter((q) => q.course === c && marked(q))); out.push(`${c.name}: ${st[0]} known, ${st[1]} learning, ${st[2]} total`); }
  const l = items ? miss.map((x) => [Q.get(x.id), x.ans]) : Object.entries(S.cards).filter(([id, c]) => c.ok === false && Q.has(id)).slice(0, 40).map(([id]) => [Q.get(id)]);
  out.push("", l.length ? "Missed:" : "Missed nothing.");
  for (const [q, a] of l) { const said = a === undefined || a === null || a === "" || a === -1 ? "" : ` | I said: ${plain(q.type === "mcq" ? q.options[a] : a).replace(/\n/g, " / ")}`; out.push(`- [${q.id}] ${plain(q.q).replace(/\n/g, " ")}${said}`); }
  if (l.length) out.push("", "Explain these simply, then add new questions like them to my Pasco repo.");
  return out.join("\n");
}
function twice(b, t) { if (b.dataset.sure) return true; b.dataset.sure = 1; b.textContent = t; return false; }
let tt; function toast(m) { const t = $("#toast"); t.textContent = m; clearTimeout(tt); tt = setTimeout(() => (t.textContent = ""), 3200); }
async function copy(s) {
  try { await navigator.clipboard.writeText(s); } catch { const a = document.createElement("textarea"); a.value = s; document.body.append(a); a.select(); document.execCommand("copy"); a.remove(); }
  toast("Copied. Paste it into Claude.");
}

/* ---------- events ---------- */
function route() {
  clearInterval(timer); R = null;
  const [h, ...rest] = location.hash.slice(1).split("-"), id = rest.join("-");
  header();
  if (h === "practice") practicePage(id);
  else if (h === "written") writtenPage(id);
  else if (h === "progress") progressPage();
  else if (h === "run" && S.run && valid(S.run)) runView(S.run);
  else todayPage();
  scrollTo(0, 0);
}
main.addEventListener("click", (e) => {
  const b = e.target.closest("[data-pick],[data-go],[data-act],[data-prac],[data-miss],[data-mock]"); if (!b) return;
  const d = b.dataset;
  if (d.pick !== undefined) { const it = R.items[R.i]; if (it.ok === null) { keepScroll(() => { it.ans = +d.pick; save(); runView(R); }, d.pick); } return; }
  if (d.go !== undefined) { R.i = +d.go; save(); runView(R); return; }
  if (d.prac) return practice(T.get(d.prac).name, shuffle(T.get(d.prac).questions.filter(marked)));
  if (d.miss) return practice(T.get(d.miss).name, T.get(d.miss).questions.filter((q) => S.cards[q.id]?.ok === false));
  if (d.mock) {
    const c = COURSES.find((x) => x.id === d.mock), n = 20, qs = shuffle(c.topics.flatMap((t) => t.questions).filter(marked)).slice(0, n);
    return start({ kind: "practice", mock: true, over: false, title: `${c.name} mock exam`, items: qs.map(item), i: 0, ends: Date.now() + qs.length * 90e3 });
  }
  if (d.act === "skip") { const r = R; let n = r.i; do n = (n + 1) % r.items.length; while (r.items[n].ok !== null && n !== r.i); r.i = n; save(); runView(r); }
  if (d.act === "finish") { const l = R.items.filter((x) => x.ans === null).length, it = R.items[R.i], a = $("#ans"); if (a?.value.trim() && it.ans === null) read(Q.get(it.id), it); if (!l || twice(b, `${l} not answered. Tap again to finish`)) finishMock(R); }
  if (d.act === "redo") practice("The ones you missed", R.items.filter((x) => !x.ok).map((x) => Q.get(x.id)));
  if (d.act === "copy") copy(report(R.items));
  if (d.act === "copyall") copy(report());
  if (d.act === "scheme") { for (const x of main.querySelectorAll(".scheme,.model,#wm")) x.hidden = false; b.remove(); }
  if (d.act === "backup") { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([JSON.stringify(S)], { type: "application/json" })); a.download = `pasco-backup-${today()}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5e3); }
  if (d.act === "restore") $("#file").click();
  if (d.act === "erase" && twice(b, "Tap again to erase everything. This cannot be undone")) { S = blank(); save(); route(); }
});
function keepScroll(f, pick) { const y = scrollY; f(); scrollTo(0, y); $(`.opt[data-pick="${pick}"]`)?.focus({ preventScroll: true }); }
main.addEventListener("submit", (e) => {
  e.preventDefault();
  if (e.target.id === "wm") { const v = +$("#got").value, id = location.hash.slice(9), n = +$("#got").max; if ($("#got").value === "" || v < 0 || v > n) return toast(`Enter a mark from 0 to ${n}.`); S.written[id] = { m: v, d: today() }; save(); toast("Mark saved."); location.hash = "written"; return; }
  submit();
});
main.addEventListener("change", async (e) => {
  const t = e.target;
  if (t.dataset.topic) { S.topics[t.dataset.topic] = t.checked; const p = S.paper; if (p && !doneOf(p)) S.paper = null; save(); t.closest("details").querySelector(".st").textContent = t.checked ? "Daily" : "Off"; }
  if (t.id === "size") { S.size = +t.value; if (S.paper && !doneOf(S.paper)) S.paper = null; save(); toast(S.paper ? "Starts with tomorrow's questions." : "Done. Today's questions are updated."); }
  if (t.id === "exam" && t.value) { S.exam = t.value; save(); header(); }
  if (t.id === "file" && t.files[0]) { try { const o = JSON.parse(await t.files[0].text()); if (!o.cards || !o.days) throw 0; S = Object.assign(blank(), o); save(); route(); toast("Backup loaded."); } catch { toast("That file is not a Pasco backup."); } }
});
addEventListener("keydown", (e) => {
  if (!R || e.ctrlKey || e.metaKey || e.altKey || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
  const it = R.items[R.i]; if (!it) return;
  const k = "abcd".indexOf(e.key.toLowerCase());
  if (k >= 0 && it.order?.[k] !== undefined && it.ok === null) { keepScroll(() => { it.ans = it.order[k]; save(); runView(R); }, it.order[k]); $("#f .main").focus({ preventScroll: true }); }
});
addEventListener("hashchange", route);
document.addEventListener("visibilitychange", () => { if (!document.hidden && INDEX && S.paper?.date !== today() && (location.hash || "#today") === "#today") route(); });

load().then(route).catch(() => { main.innerHTML = `<h1>The questions did not load</h1><p>Check your connection and reload. If you opened the file straight from a folder, it has to run from a website such as GitHub Pages.</p><button class="main" onclick="location.reload()">Reload</button>`; });
if ("serviceWorker" in navigator && /^https?:$/.test(location.protocol)) navigator.serviceWorker.register("sw.js").catch(() => {});
globalThis.__pasco = { toNumber, check, md, Q, get S() { return S; } };
}
