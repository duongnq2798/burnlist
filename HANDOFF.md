# Handoff, 2026-12-25

State of the README, docs and Devpost work on Burnlist. The repository and the Devpost page are
finished and agree with each other. Check against Git and the live
page before relying on this file.

## Hosted board, 2026-12-25 (third session): built, NOT online yet

- Branch `hosted-demo` (pushed): `hosting/`, the built app unchanged with a bar above it and a link, `/example/`, that
  loads the example series. No file under `web/src/` or `burnlist/` changed, so "Air made every change after v1" holds.
- Branch `hosted-demo-text` (this one, local only): every text that a hosted board changes, with `https://HOSTED-URL`
  where the address goes. Do not push it before the site is live.
- Checked on the build, served by `wrangler dev`: the example, a full draft by keyboard, 30 burned champions, export,
  import and reload, in Chromium at 1366x768 and 375x812, with no console message and no request to another site. 49 pytest,
  258 Vitest and 12 hosting tests passed. `build_site.py` found nothing from the store in the nine files.

After the owner says yes to publishing:

1. `python hosting/build_site.py`, then `npx wrangler deploy -c hosting/wrangler.jsonc`. It makes a new Worker named
   `burnlist` on the owner's Cloudflare account.
2. Open the live address and `/example/`; `/data/store.json` must answer 404.
3. Replace `HOSTED-URL` everywhere (`git grep HOSTED-URL`), run `python docs/judge-guide/build_guide.py`, merge both
   branches into `main` and push.
4. Devpost: the "Try it out" link, demo URL, story, testing, technology requirement, AI tools, the PDF, and the
   `system-architecture` gallery image (it says "Nothing hosted"). Read each back.

## Corrections of 2026-12-25 (second session)

An independent check of the public claims against the code, Git and the session log found wording that said too much, and
one broken step. Fixed in the repository, and the judge guide PDF was rebuilt. Copied to the
Devpost page the same day with the owner's approval, and read back:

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

## Left, all optional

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
