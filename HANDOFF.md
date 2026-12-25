# Handoff, 2026-12-25

State of the README, docs and Devpost work on Burnlist. The repository is finished. **The Devpost page still has the
wording from before the corrections below; the owner has to agree before it is changed.** Check against Git and the live
page before relying on this file.

## Corrections of 2026-12-25 (second session), not on Devpost yet

An independent check of the public claims against the code, Git and the session log found wording that said too much, and
one broken step. Fixed in the repository, and the judge guide PDF was rebuilt. To copy from `docs/DEVPOST.md` to the page:

| Field | What changed |
|---|---|
| Story, "Accomplishments" | "every JetBrains Air session, its commits, its review and the mistakes found", not "every AI session" and "every mistake" |
| Testing, part A step 6 | Escape asks first: choose Discard, then New series |
| Technology requirement, first line | v1 was built with Claude Code; Air made every change to the app after it |
| Technology requirement, "How we worked" | Most prompts held two problems, not each (Air 1, 2, 3, 4 and 11 did not) |
| "Upload a File" | The rebuilt `docs/judge-guide/Burnlist-judge-guide.pdf` |

In the README, step 2 started in the wrong folder, so the data landed inside the repository and the build did not run; and
the tour now names a Bo5, because its later steps cannot be done in a Bo3. All tests were run again before this:
49 pytest and 258 Vitest passed, and the web build passed.

## Done in the repository (all on `main`)

| Commit | What |
|---|---|
| `7a3b8b4` | Diagrams, app screenshots without GRID data, example plan, Devpost cover |
| `9b608f4` | README rewrite; user guide, architecture, method and development docs |
| `c9d19ea` | Devpost text (`docs/DEVPOST.md`) and the judge guide PDF |
| `d9c28d9`, `f6fea37` | Devpost testing steps and one gallery caption |

Run on 2026-12-25, before `c9d19ea`: 49 pytest and 258 Vitest tests passed and the web build passed. No app code has
changed since. All 28 external links in the README, docs and Devpost text answered 200 (Devpost's own not included).

## Done on Devpost (submission `1350000-burnlist`)

Status after the last save: SUBMITTED, 5/5 steps. Public page: https://devpost.com/software/burnlist

| Part | State |
|---|---|
| Story, three "Try it out" links, nine gallery images with captions and order | Saved, read back |
| If it existed before, demo URL, testing, technology requirement, methodology, AI tools | Saved, read back by length |
| Judge guide PDF in "Upload a File" | Saved, shown as the current file |
| Thumbnail (`docs/cover/cover.png`), contribution text | Saved, seen on the page |
| Name, tagline, tags, video, repository URL, bonus URL | Left as they were |
| Category, eligibility boxes, survey answers, terms | Not touched |

## Where things are

- Text of every Devpost field: `docs/DEVPOST.md`. Change it and the page together.
- Images: `docs/screenshots/`, `docs/diagrams/png/`, `docs/cover/cover.png`. The 3:2 gallery copies of the diagrams come
  from `python docs/diagrams/build_diagrams.py --gallery <folder>`.
- PDF: `docs/judge-guide/Burnlist-judge-guide.pdf`, built by the script beside it. Commands for all of these:
  `docs/DEVELOPMENT.md`.

## Left, after the Devpost corrections, all optional

1. The owner reads the contribution text on the public page; it was written for them from `AI_SHOWCASE.md`.
2. Try the install steps on macOS or Linux. They have not been run there, and the README says so.
3. If a guide or the story changes: rebuild the PDF, push, and upload it again under Additional info.

## Notes

- The previous Devpost thumbnail could not be downloaded before it was replaced.
- `.impeccable/` may show as untracked: local design-tool settings, not committed. It turns off one headline-size
  warning for `docs/cover/cover.html`; that was the agent's choice, not confirmed by the owner.

## Limits given for this work

- Never commit or publish GRID data or anything derived from it, including app screenshots with real numbers. Run
  `python -m burnlist check` before every commit and stage files by name.
- Invent no tool, test, result or number. Do not put "Made with Claude Agent in JetBrains Air (PyCharm)" on commits made
  elsewhere.
- Run `python -m pytest`, and `npm test` and `npm run build` in `web/`, before calling work done. Never skip a test. Report
  a product bug; fix it only if the fix is small and tested.
- No force push, no deleting data, no spending, no searching for or using API keys.
- The video stays https://youtu.be/Fcey_B5Mzmw; post nothing on YouTube.
- On Devpost, edit only `1350000-burnlist`. Do not withdraw or resubmit, accept terms, change the category or answer
  eligibility questions for the owner. If Cloudflare asks to verify a human, do not click it: ask the owner.
- Entries can be edited until 2027-01-13 02:00 (GMT+7).
