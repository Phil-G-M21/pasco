# Pasco

Daily exam practice for first-year computer engineering at GCTU.

**10 random questions a day.** Work each one out on paper, then pick or type the answer. It marks you straight away and shows the full working. Questions you miss come back the next day.

| Page | What it does |
|---|---|
| Today | 10 random questions from the topics you have ticked |
| Practice | Key points and every question for each topic, plus a timed mock exam per course |
| Written | Long exam-style questions with a marking scheme |
| Progress | What you know, your weakest topics, settings and backup |

Courses: Engineering Maths I, Mechanics I, Applied Chemistry, C Programming, Engineering Technology, Communication Skills, Digital Electronics.

The questions are written for practice. They are not real past papers.

## Put it online

Settings, Pages, Source: **Deploy from a branch**, Branch: **main**, folder **/ (root)**, Save. After a minute or two it is live at `https://<username>.github.io/<repo>/`.

On a phone, open the link and choose **Add to Home screen**. After the first visit it also works without internet.

Progress is saved in the browser you use. Use **Progress, Save a backup** to move it to another device.

## Add questions

Questions live in `data/`, one file per course. The format is in [CLAUDE.md](CLAUDE.md). Check everything before you push:

```
node tools/check.mjs
```

It recomputes every number answer and compiles and runs every C question (needs Node and gcc).

Fonts: Archivo, STIX Two Text and IBM Plex Mono, all under the SIL Open Font License (see `fonts/`).
