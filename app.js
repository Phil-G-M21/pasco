"use strict";
{
// The saved-progress key keeps its first name so nobody loses their progress.
const KEY = "pasco.v1";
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
  g_and: `<svg viewBox="0 0 240 110" role="img" aria-label="Logic gate symbol"><g fill="none" stroke="var(--ink)" stroke-width="3.5" stroke-linejoin="round"><path d="M14 35H82M14 75H82"/><path d="M80 15H115a40 40 0 0 1 0 80H80Z"/><path d="M155 55H224"/></g></svg>`,
  g_nand: `<svg viewBox="0 0 240 110" role="img" aria-label="Logic gate symbol"><g fill="none" stroke="var(--ink)" stroke-width="3.5" stroke-linejoin="round"><path d="M14 35H82M14 75H82"/><path d="M80 15H115a40 40 0 0 1 0 80H80Z"/><circle cx="162" cy="55" r="7"/><path d="M169 55H224"/></g></svg>`,
  g_or: `<svg viewBox="0 0 240 110" role="img" aria-label="Logic gate symbol"><g fill="none" stroke="var(--ink)" stroke-width="3.5" stroke-linejoin="round"><path d="M14 35H92M14 75H92"/><path d="M78 15q24 40 0 80q62 0 88-40q-26-40-88-40Z"/><path d="M166 55H224"/></g></svg>`,
  g_nor: `<svg viewBox="0 0 240 110" role="img" aria-label="Logic gate symbol"><g fill="none" stroke="var(--ink)" stroke-width="3.5" stroke-linejoin="round"><path d="M14 35H92M14 75H92"/><path d="M78 15q24 40 0 80q62 0 88-40q-26-40-88-40Z"/><circle cx="173" cy="55" r="7"/><path d="M180 55H224"/></g></svg>`,
  g_xor: `<svg viewBox="0 0 240 110" role="img" aria-label="Logic gate symbol"><g fill="none" stroke="var(--ink)" stroke-width="3.5" stroke-linejoin="round"><path d="M14 35H75M14 75H75"/><path d="M64 15q24 40 0 80"/><path d="M78 15q24 40 0 80q62 0 88-40q-26-40-88-40Z"/><path d="M166 55H224"/></g></svg>`,
  g_not: `<svg viewBox="0 0 240 110" role="img" aria-label="Logic gate symbol"><g fill="none" stroke="var(--ink)" stroke-width="3.5" stroke-linejoin="round"><path d="M14 55H80"/><path d="M80 18V92L146 55Z"/><circle cx="153" cy="55" r="7"/><path d="M160 55H224"/></g></svg>`,
  divider: `<svg viewBox="0 0 260 230" role="img" aria-label="Voltage divider: R1 from Vin to the output point, R2 from the output point to ground"><g fill="none" stroke="var(--ink)" stroke-width="3"><path d="M90 22V46M90 96V136M90 186V206"/><rect x="74" y="46" width="32" height="50"/><rect x="74" y="136" width="32" height="50"/><path d="M90 116H180"/><path d="M68 206H112M76 213H104M84 220H96"/></g><circle cx="90" cy="116" r="5" fill="var(--ink)"/><g font-family="var(--ui)" font-size="18" fill="var(--ink)"><text x="104" y="24">V in</text><text x="30" y="77">R1</text><text x="30" y="167">R2</text><text x="188" y="122">V out</text></g></svg>`,
  halfadder: `<svg viewBox="0 0 330 210" role="img" aria-label="Half adder: A and B go to an XOR gate with output X and to an AND gate with output Y"><g fill="none" stroke="var(--ink)" stroke-width="3" stroke-linejoin="round"><path d="M30 36H142M30 72H142"/><path d="M130 20q18 34 0 68"/><path d="M140 20q18 34 0 68q50 0 72-34q-22-34-72-34Z"/><path d="M212 54H280"/><path d="M96 36V136H142M66 72V172H142"/><path d="M142 120H174a34 34 0 0 1 0 68H142Z"/><path d="M208 154H280"/></g><g fill="var(--ink)"><circle cx="96" cy="36" r="5"/><circle cx="66" cy="72" r="5"/><g font-family="var(--ui)" font-size="20"><text x="8" y="43">A</text><text x="8" y="79">B</text><text x="288" y="61" font-weight="700">X</text><text x="288" y="161">Y</text></g></g></svg>`,
};

/* ---------- dates ---------- */
const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const today = () => iso(new Date());
const day = (s) => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); };
const add = (s, n) => { const d = day(s); d.setDate(d.getDate() + n); return iso(d); };
const between = (a, b) => Math.round((day(b) - day(a)) / 864e5);
const long = (s) => day(s).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" });

/* ---------- saved progress ---------- */
const blank = () => ({ cards: {}, days: {}, paper: null, redo: null });
let S = blank(), canSave = true;
try { S = Object.assign(blank(), JSON.parse(localStorage.getItem(KEY) || "{}")); } catch { canSave = false; }
function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { canSave = false; } }

/* ---------- questions ---------- */
let INDEX, SUBJECTS = [], Q = new Map();
async function load() {
  const get = async (f) => { const r = await fetch("data/" + f, { cache: "no-cache" }); if (!r.ok) throw new Error(f); return r.json(); };
  INDEX = await get("index.json");
  SUBJECTS = await Promise.all(INDEX.subjects.map((c) => get(c + ".json")));
  for (const c of SUBJECTS) for (const t of c.topics) for (const q of t.questions) Q.set(q.id, { ...q, topic: t, course: c });
}
const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const item = (q) => ({ id: q.id, order: q.type === "mcq" ? shuffle(q.options.map((_, i) => i)) : null, ans: null, ok: null });

/* 10 questions a day in total. Goes round the subjects in random order, so each one shows up.
   Up to half are ones you missed or are due to see again, and the rest are new. */
function makePaper(keep = []) {
  const t = today(), n = INDEX.daily - keep.length, pick = [], had = new Set(keep.map((x) => x.id)), card = (q) => S.cards[q.id];
  const piles = shuffle(SUBJECTS.map((c) => {
    const pool = shuffle([...Q.values()].filter((q) => q.course === c && !had.has(q.id)));
    return {
      due: pool.filter((q) => card(q)?.due <= t).sort((a, b) => card(a).box - card(b).box),
      fresh: pool.filter((q) => !card(q)),
      rest: pool.filter((q) => card(q) && card(q).due > t).sort((a, b) => (card(a).last < card(b).last ? -1 : 1)),
    };
  }));
  let back = Math.floor(n / 2);
  piles.sort((a, b) => (card(a.due[0] || {})?.box ?? 9) - (card(b.due[0] || {})?.box ?? 9));
  while (pick.length < n && piles.some((p) => p.due.length + p.fresh.length + p.rest.length)) for (const p of piles) {
    if (pick.length === n) break;
    const q = (back > 0 && p.due.length && back-- && p.due.shift()) || p.fresh.shift() || p.due.shift() || p.rest.shift();
    if (q) pick.push(q);
  }
  return { v: 3, once: true, kind: "paper", date: t, title: long(t), items: [...keep, ...shuffle(pick).map(item)], i: 0 };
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

/* ---------- today ---------- */
let R = null;
const L = "ABCD";
const open = (x) => x.ans === null;
const doneOf = (r) => r.items.filter((x) => !open(x)).length;
function valid(r) { r.items = r.items.filter((x) => Q.has(x.id) && (!x.order || x.order.length === Q.get(x.id).options.length)); return r.items.length ? r : null; }
function show() {
  if (S.redo?.date !== today() || !valid(S.redo)) S.redo = null;
  if (S.paper?.v !== 3 || S.paper.date !== today() || !valid(S.paper)) { S.paper = makePaper(); save(); }
  if (S.paper.items.length < INDEX.daily) { const p = makePaper(S.paper.items), n = p.items.findIndex((x) => x.ok === null); p.i = Math.max(0, n); p.once = S.paper.once; S.paper = p; save(); }
  for (const p of [S.paper, S.redo]) if (p && !p.over) { for (const x of p.items) if (x.ok === null && x.ans !== null && !x.dunno && !p.once) x.ans = null; p.once = true; }
  runView(S.redo || S.paper);
}
/* One question at a time. Nothing is marked until every question has an answer. */
function runView(r) {
  R = r; header();
  if (r.over) return endView(r);
  if (!r.items[r.i] || !open(r.items[r.i])) { const n = after(r, -1); if (n < 0) return finish(r); r.i = n; }
  const it = r.items[r.i], q = Q.get(it.id), left = r.items.filter(open).length, back = it.skip;
  main.innerHTML = `<div class="run">
  <h1>${esc(r.title)}</h1>
  <p class="lede">${back ? "You skipped this one. Answer what you skipped, then everything gets marked." : r.kind === "paper" ? "Work it out on paper, then pick or type your answer. Everything is marked at the end." : "The ones you got wrong. Work them out again on paper."}</p>
  <section class="sheet q">
    <div class="meta"><span>${esc(q.course.name)}</span></div>
    ${asked(q)}
    <form id="f">${field(q, it, false)}
    <div class="row"><button class="main">${left === 1 ? "See your results" : "Next"}</button><button type="button" ${back ? 'class="plain" data-act="dunno">I don\'t know this one' : 'data-act="skip">Skip'}</button></div></form>
  </section>${foot()}</div>`;
  const box = $("#ans"); if (box && matchMedia("(hover:hover)").matches) box.focus({ preventScroll: true });
}
const asked = (q) => `<div class="ask">${md(q.q)}</div>
  ${q.fig ? `<div class="fig ${q.fig.startsWith("g_") ? "small" : ""}">${FIGS[q.fig]}</div>` : ""}
  ${q.code ? `<pre><code>${esc(q.code.join("\n"))}</code></pre>` : ""}`;
const foot = () => `<p class="foot">${canSave ? "Your progress is saved in this browser only." : "This browser is not letting DailyProf save, so progress will be lost when you close it."} ${self === top ? '<button class="plain" data-act="backup">Save a backup</button>' : ""}<button class="plain" data-act="restore">Load a backup</button><input type="file" id="file" accept=".json" hidden></p>`;
/* Next unanswered question: the ones not seen yet first, then the skipped ones. */
function after(r, i) {
  let n = r.items.findIndex((x, k) => k > i && open(x) && !x.skip);
  if (n < 0) n = r.items.findIndex((x) => open(x) && !x.skip);
  if (n < 0) n = r.items.findIndex((x, k) => k > i && open(x));
  return n < 0 ? r.items.findIndex(open) : n;
}
function go(r) {
  const was = r.items[r.i].skip, n = after(r, r.i);
  if (n < 0) return finish(r);
  r.i = n; save(); runView(r); scrollTo(0, 0);
  if (r.items[n].skip && !was) { const k = r.items.filter(open).length; toast(k === 1 ? "You skipped one. Answer it to see your results." : `You skipped ${k}. Answer them to see your results.`); }
}
function finish(r) {
  for (const x of r.items) if (x.ok === null) { x.ok = !x.dunno && check(Q.get(x.id), x.ans); record(x.id, x.ok); }
  r.over = true; save(); toast(""); runView(r); scrollTo(0, 0);
}
function field(q, it) {
  if (q.type === "mcq") return `<ul class="opts">${it.order.map((o, k) => `<li><button type="button" class="opt" data-pick="${o}" aria-pressed="false"><span class="bub">${L[k]}</span><span>${md(q.options[o])}</span></button></li>`).join("")}</ul>`;
  if (q.type === "output") return `<div class="enter"><label class="hint" for="ans" style="width:100%;margin:0">Type exactly what is printed</label><textarea id="ans" spellcheck="false" autocapitalize="off" autocomplete="off"></textarea></div><p class="hint" id="msg"></p>`;
  return `<div class="enter"><label class="hint" for="ans" style="width:100%;margin:0">Your answer</label><input id="ans" autocomplete="off" autocapitalize="off" spellcheck="false">${q.unit ? `<span class="unit">${md(q.unit)}</span>` : ""}</div>
  <p class="hint" id="msg">${q.type === "number" ? "3/4, 0.75 and 1.5x10^10 all work. Small rounding differences are fine." : ""}</p>`;
}
const said = (q, x) => x.dunno ? "" : q.type === "mcq" ? md(q.options[x.ans]) : q.type === "output" ? `<pre><code>${esc(x.ans)}</code></pre>` : esc(x.ans) + (q.unit ? " " + md(q.unit) : "");
function review(x) {
  const q = Q.get(x.id), tip = x.ok || x.dunno ? "" : near(q, String(x.ans));
  const right = q.type === "output" ? `<pre><code>${esc(q.answer)}</code></pre>` : `<b>${md(rightText(q))}</b>`;
  return `<details class="rev"><summary><span class="bub ${x.ok ? "ok" : "no"}" role="img" aria-label="${x.ok ? "Right" : "Wrong"}"><svg width="13" height="13" viewBox="0 0 13 13" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="${x.ok ? "M2 7l3 3.500L11 3" : "M2.500 2.500l8 8M10.500 2.500l-8 8"}"/></svg></span><span>${md(q.q.split("\n")[0])}<small>${esc(q.course.name)}</small></span></summary>
  <div class="why">${q.fig || q.code ? asked({ ...q, q: "" }) : ""}
  <div class="given">${x.ok ? "" : `<p>${x.dunno ? "You did not know this one." : `You said: ${said(q, x)}`}</p>`}<p>Answer: ${right}</p>${tip ? `<p>${tip}</p>` : ""}</div>
  <ol>${q.why.map((w) => `<li>${md(w)}</li>`).join("")}</ol>
  <details class="key"><summary>Key points: ${esc(q.topic.name)}</summary><ul class="notes">${q.topic.notes.map((n) => `<li>${md(n)}</li>`).join("")}</ul></details></div></details>`;
}
function read(q, it) {
  const m = $("#msg"), fail = (t) => { if (m) { m.textContent = t; m.className = "hint err"; } else toast(t); return false; };
  if (q.type === "mcq") { const p = $('.opt[aria-pressed="true"]'); if (!p) return fail("Pick an answer, or skip it."); it.ans = +p.dataset.pick; return true; }
  const v = $("#ans").value;
  if (!v.trim()) return fail("Type an answer, or skip it.");
  if (q.type === "number" && !Number.isFinite(toNumber(v))) return fail("That is not a number I can read. Try 3/4, 0.75 or 1.5x10^10.");
  it.ans = v.trimEnd(); return true;
}
function submit() { const it = R.items[R.i]; if (read(Q.get(it.id), it)) go(R); }
function choose(o) { for (const b of main.querySelectorAll(".opt")) { const on = b.dataset.pick === String(o); b.setAttribute("aria-pressed", on); b.classList.toggle("on", on); } }
function endView(r) {
  const right = r.items.filter((x) => x.ok).length, n = r.items.length, miss = r.items.filter((x) => !x.ok);
  const by = SUBJECTS.map((c) => { const l = r.items.filter((x) => Q.get(x.id).course === c); return [c.name, l.filter((x) => x.ok).length, l.length]; }).filter((x) => x[2]);
  main.innerHTML = `<h1>${esc(r.title)}</h1><div class="two res"><section class="sheet pad">
  <p class="score">${right}/${n}</p>
  <p>${miss.length ? "The ones you missed will come back in the next few days." : "All of them right."} ${r.kind === "paper" ? `Your next ${n} are ready after midnight.` : ""}</p>
  ${by.map(([c, a, b]) => `<div class="prow"><span>${esc(c)}</span><span class="bar"><b style="width:${100 * a / b}%"></b></span><span>${a}/${b}</span></div>`).join("")}
  <div class="row" style="margin-top:22px">${miss.length ? '<button class="main" data-act="redo">Redo the ones you missed</button>' : ""}${r.kind === "paper" ? "" : `<button ${miss.length ? "" : 'class="main"'} data-act="back">Back to today</button>`}<button data-act="copy">Copy results for Claude</button></div></section>
  <section class="sheet pad"><p class="hint">Tap a question to see the working.</p>${miss.length ? `<h2>What you missed</h2>${miss.map(review).join("")}` : ""}${right ? `<h2 ${miss.length ? 'style="margin-top:28px"' : ""}>What you got right</h2>${r.items.filter((x) => x.ok).map(review).join("")}` : ""}</section></div>${foot()}`;
  scrollTo(0, 0);
}
function header() {
  const p = S.paper; if (!p) return;
  const t = today(); let run = 0; for (let d = S.days[t] ? t : add(t, -1); S.days[d]; d = add(d, -1)) run++;
  $("#count").innerHTML = run > 1 ? `<b>${run}</b> days in a row` : "";
  const r = R && !R.over ? R : null; $("#bar").style.width = r ? 100 * doneOf(r) / r.items.length + "%" : "0";
}
function report(items) {
  const miss = items.filter((x) => !x.ok);
  const out = [`My DailyProf results, ${long(today())}`, `${items.length - miss.length} right out of ${items.length}`, "", miss.length ? "Missed:" : "Missed nothing."];
  for (const x of miss) { const q = Q.get(x.id); out.push(`- [${q.id}] ${plain(q.q).replace(/\n/g, " ")} | I said: ${plain(x.dunno ? "I don't know" : q.type === "mcq" ? q.options[x.ans] : x.ans).replace(/\n/g, " / ")}`); }
  if (miss.length) out.push("", "Explain these simply, then add new questions like them to my DailyProf repo.");
  return out.join("\n");
}
let tt; function toast(m) { const t = $("#toast"); t.textContent = m; clearTimeout(tt); tt = setTimeout(() => (t.textContent = ""), 3200); }
async function copy(s) {
  try { await navigator.clipboard.writeText(s); } catch { const a = document.createElement("textarea"); a.value = s; document.body.append(a); a.select(); document.execCommand("copy"); a.remove(); }
  toast("Copied. Paste it into Claude.");
}

/* ---------- events ---------- */
main.addEventListener("click", (e) => {
  const b = e.target.closest("[data-pick],[data-act]"); if (!b) return;
  const d = b.dataset, r = R;
  if (d.pick !== undefined) return choose(d.pick);
  if (d.act === "skip") { r.items[r.i].skip = true; go(r); }
  if (d.act === "dunno") { const x = r.items[r.i]; x.dunno = true; x.ans = x.order ? -1 : ""; go(r); }
  if (d.act === "redo") { S.redo = { once: true, kind: "redo", date: today(), title: "Try these again", items: shuffle(r.items.filter((x) => !x.ok).map((x) => item(Q.get(x.id)))), i: 0 }; save(); runView(S.redo); scrollTo(0, 0); }
  if (d.act === "back") { S.redo = null; save(); show(); scrollTo(0, 0); }
  if (d.act === "copy") copy(report(r.items));
  if (d.act === "backup") { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([JSON.stringify(S)], { type: "application/json" })); a.download = `dailyprof-backup-${today()}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5e3); }
  if (d.act === "restore") $("#file").click();
});
main.addEventListener("submit", (e) => { e.preventDefault(); submit(); });
main.addEventListener("change", async (e) => {
  const t = e.target; if (t.id !== "file" || !t.files[0]) return;
  try { const o = JSON.parse(await t.files[0].text()); if (!o.cards || !o.days) throw 0; S = Object.assign(blank(), o); save(); show(); toast("Backup loaded."); } catch { toast("That file is not a DailyProf backup."); }
});
addEventListener("keydown", (e) => {
  if (!R || R.over || e.ctrlKey || e.metaKey || e.altKey || /INPUT|TEXTAREA/.test(e.target.tagName)) return;
  const k = "abcd".indexOf(e.key.toLowerCase()), o = R.items[R.i]?.order?.[k];
  if (o !== undefined) { choose(o); $("#f .main").focus({ preventScroll: true }); }
});
document.addEventListener("visibilitychange", () => { if (!document.hidden && INDEX && S.paper?.date !== today()) show(); });

load().then(show).catch(() => { main.innerHTML = `<h1>The questions did not load</h1><p>Check your connection and reload. If you opened the file straight from a folder, it has to run from a website such as GitHub Pages.</p><button class="main" onclick="location.reload()">Reload</button>`; });
if ("serviceWorker" in navigator && /^https?:$/.test(location.protocol)) navigator.serviceWorker.register("sw.js").catch(() => {});
globalThis.__pasco = { run: runView, show, toNumber, check, md, Q, get R() { return R; }, get S() { return S; } };
}
