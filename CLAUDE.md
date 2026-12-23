# Working on Pasco

Static site on GitHub Pages. No build step, no backend, no dependencies. Pushing to `main` updates the live site.

## When the owner studies something new
1. Read the lesson or notes they sent. Follow the lecturer's method, symbols and order.
2. Add or fill the topic in `data/<course>.json`: 3 to 6 key points in `notes`, then about 8 to 14 questions.
3. Set the topic `status`:
   - `covered`: studied, goes into the daily 10
   - `ready`: questions exist but not studied yet, off until the owner ticks it
   - `soon`: listed only, no questions yet
4. Add a line to `log` and set `updated` in `data/index.json`.
5. Run `node tools/check.mjs`. Do not push if it fails.
6. Commit with a plain message and push to `main`.

If they paste results from the app, explain the missed ones, then add new questions on the same idea with different numbers.

## Question types
Every question needs a unique `id` that never changes (progress is saved against it), `q`, and `why` (a list of lines, the working).

- `mcq`: `options`, **the first option is always the right one** (the app shuffles them)
- `number`: `answer`, `check` (a JavaScript sum that recomputes the answer), optional `unit`, `tol` (default 0.02 = 2%), `answerText` (e.g. "12/13")
- `text`: `answer`, optional `accept` list
- `output`: `code` (list of lines) and `answer`; add `"full": true` if the code is a whole program
- `written`: `answer` is a list of lines. Shown under the topic to recall from memory, never in the daily 10

Long questions with marks go in `data/written.json`. End each scheme line with its marks, like `(1)`, and make them add up to the part's `marks`.

Text markup: `x^{2}`, `x_{i}`, `[[top // bottom]]` for fractions, `**bold**`, and backticks for code. Figures are in `FIGS` in `app.js`, used with `"fig": "name"`.

## Style
- Plain, short, human sentences. No em dashes, no emoji.
- Degrees first, radians in brackets.
- One step per line, no long chains, nothing skipped. No determinants for cross products.
- Each question must make sense alone, because the daily 10 is random. No "same as above".
- Wrong options should be the mistakes people really make, and about as long as the right one.
- If a slide has a mistake, say so in `notes` and give the right answer.

## Do not commit
Lecture slides, textbooks, names of lecturers, or anyone's marks. This repo is public. Write questions from the notes, never upload the notes.
