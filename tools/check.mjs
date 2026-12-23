// Run before every push:  node tools/check.mjs
// Checks the shape of every question, recomputes every number answer that has a
// "check" sum, and compiles and runs every C "output" question with gcc.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";

const root = path.join(path.dirname(new URL(import.meta.url).pathname), "..");
const read = (f) => JSON.parse(fs.readFileSync(path.join(root, "data", f), "utf8"));
const index = read("index.json");
const bad = [], ids = new Set();
const count = {};
const squash = (s) => s.split("\n").map((l) => l.trim().replace(/\s+/g, " ")).filter(Boolean).join("\n");
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "pasco-"));

for (const cid of index.courses) {
  const course = read(cid + ".json");
  if (course.id !== cid) bad.push(`${cid}.json has id ${course.id}`);
  for (const t of course.topics) {
    if (!["covered", "ready", "soon"].includes(t.status)) bad.push(`${t.id}: status ${t.status}`);
    if (t.status !== "soon" && !t.questions.length) bad.push(`${t.id}: no questions`);
    for (const q of t.questions) {
      const say = (m) => bad.push(`${q.id}: ${m}`);
      count[cid] = (count[cid] || 0) + 1;
      if (ids.has(q.id)) say("id used twice");
      ids.add(q.id);
      if (!q.q || !Array.isArray(q.why) || !q.why.length) say("needs q and why");
      const all = JSON.stringify(q);
      if (/[\u2014\u{1F300}-\u{1FAFF}]/u.test(all)) say("has an em dash or emoji");
      if ((all.match(/\[\[/g) || []).length !== (all.match(/\]\]/g) || []).length) say("fraction brackets do not match");
      if (q.type === "mcq") {
        if (!q.options || q.options.length < 3) say("needs at least 3 options");
        else if (new Set(q.options).size !== q.options.length) say("two options are the same");
      } else if (q.type === "number") {
        if (typeof q.answer !== "number") say("answer must be a number");
        if (!q.check) say("needs a check sum");
        else {
          const v = Function(`return (${q.check})`)();
          const tol = q.tol ?? 0.02;
          if (Math.abs(v - q.answer) > Math.max(Math.abs(q.answer) * tol, 1e-12)) say(`check gives ${v}, answer says ${q.answer}`);
        }
      } else if (q.type === "output") {
        const src = q.full ? q.code.join("\n") : `#include <stdio.h>\nint main(void){\n${q.code.join("\n")}\nreturn 0;}`;
        const c = path.join(tmp, "a.c"), exe = path.join(tmp, "a.out");
        fs.writeFileSync(c, src);
        try {
          execFileSync("gcc", ["-std=c11", "-w", "-o", exe, c], { stdio: "pipe" });
          const out = execFileSync(exe, { timeout: 3000 }).toString();
          if (squash(out) !== squash(q.answer)) say(`really prints ${JSON.stringify(out)}`);
        } catch (e) { say("did not compile or run: " + String(e.stderr || e.message).slice(0, 200)); }
      } else if (q.type === "text") {
        if (typeof q.answer !== "string") say("answer must be text");
      } else if (q.type === "written") {
        if (!Array.isArray(q.answer)) say("answer must be a list of lines");
      } else say("unknown type " + q.type);
    }
  }
}
const written = read("written.json").questions;
for (const q of written) {
  const say = (m) => bad.push(`${q.id}: ${m}`);
  if (ids.has(q.id)) say("id used twice");
  ids.add(q.id);
  if (!index.courses.includes(q.course)) say("unknown course");
  if (/[\u2014\u{1F300}-\u{1FAFF}]/u.test(JSON.stringify(q))) say("has an em dash or emoji");
  for (const [sum, says] of q.verify || []) {
    const v = Function(`return (${sum})`)();
    if (Math.abs(v - says) > Math.max(Math.abs(says) * 0.01, 1e-9)) say(`${sum} gives ${v}, says ${says}`);
  }
  for (const p of q.parts) {
    const given = p.scheme.reduce((n, l) => n + (+(l.match(/\((\d+)\)$/) || [0, 0])[1]), 0);
    if (given !== p.marks && !/^For each/.test(p.scheme[0])) say(`part adds to ${given}, worth ${p.marks}`);
  }
}
count.written = written.length;
console.log(count, "total", ids.size);
if (bad.length) { console.error(bad.join("\n")); process.exit(1); }
console.log("All good.");
