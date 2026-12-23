# DailyProf

A daily learning site for a computer engineering student.

**20 questions a day**, picked at random and mixed from all the subjects. Work each one out on paper, then pick or type the answer. You can skip and come back. At the end it marks everything, shows the full working and the key points, and brings back what you missed over the next few days.

Subjects: Engineering Maths, Mechanics, Applied Chemistry, Programming in C, Electronics, Logic gates and digital, CPUs GPUs and hardware, Engineering Technology, Communication Skills.

You do not have to finish in one go. It saves your place.

## Put it online

Settings, Pages, Source: **Deploy from a branch**, Branch: **main**, folder **/ (root)**, Save.

On a phone, open the link and choose **Add to Home screen**. After the first visit it also works without internet.

Progress is saved in the browser you use. **Save a backup** at the bottom of the page moves it to another device.

## Add questions

Questions live in `data/`, one file per subject. The format is in [CLAUDE.md](CLAUDE.md). Check everything before you push:

```
node tools/check.mjs
```

It recomputes every number answer and compiles and runs every C question (needs Node and gcc).

Fonts: Archivo, STIX Two Text and IBM Plex Mono, all under the SIL Open Font License (see `fonts/`).
