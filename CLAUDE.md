# Working on DailyProf

Static site on GitHub Pages. No build step, no backend, no dependencies. Pushing to `main` updates the live site.

## What the owner asked for
- One page only: Today. No tabs, no practice pages, no mock exams, no exam countdown. This is for daily learning, not exam prep.
- **20 questions a day in total** (`daily` in `data/index.json`), random and mixed so every subject shows up. Not 10 per subject.
- One question at a time with only Next and Skip. No question numbers, no answer sheet. Nothing is marked until the end. Skipped questions come back first, then everything is marked together.
- He works on paper, then picks or types the answer. So only question types the app can check.
- He wants electronics as a whole, flip-flops, gates, CPUs, GPUs and programming, with "Build it" questions based on real projects. Not write-ups of his own class labs.
- Look: dark green chalkboard, chalk white text, yellow only for what you tap and progress. He rejected the pink answer sheet. No cards around the question.

## When he studies something new
1. Read the lesson or notes he sent. Follow the lecturer's method, symbols and order.
2. Add a topic to `data/<subject>.json`: 3 to 6 key points in `notes`, then about 8 to 14 questions. Everything in the files goes into the daily mix.
3. A new subject is a new file, plus its id in `subjects` in `data/index.json`.
4. Add a line to `log` and set `updated` in `data/index.json`.
5. Run `node tools/check.mjs`. Do not push if it fails.
6. Commit with a plain message and push to `main`.

If he pastes results from the app, explain the missed ones, then add new questions on the same idea with different numbers.

## Question types
Every question needs a unique `id` that never changes (progress is saved against it), `q`, and `why` (a list of lines, the working).

- `mcq`: `options`, **the first option is always the right one** (the app shuffles them)
- `number`: `answer`, `check` (a JavaScript sum that recomputes the answer), optional `unit`, `tol` (default 0.02 = 2%), `answerText` (e.g. "12/13")
- `text`: `answer`, optional `accept` list
- `output`: `code` (list of lines) and `answer`; add `"full": true` if the code is a whole program

Text markup: `x^{2}`, `x_{i}`, `[[top // bottom]]` for fractions, `**bold**`, and backticks for code. Figures are in `FIGS` in `app.js`, used with `"fig": "name"`.

## Style
- Plain, short, human sentences. No em dashes, no emoji.
- Degrees first, radians in brackets.
- One step per line, no long chains, nothing skipped. No determinants for cross products.
- Each question must make sense alone, because the order is random. No "same as above".
- Wrong options should be the mistakes people really make, and about as long as the right one.
- If a slide has a mistake, say so in `notes` and give the right answer.

## Keep as is
- The storage key `pasco.v1` in `app.js`. The site was first called Pasco, and changing the key would wipe saved progress.

## Do not commit
Lecture slides, textbooks, names of lecturers, or anyone's marks. This repo is public. Write questions from the notes, never upload the notes.
