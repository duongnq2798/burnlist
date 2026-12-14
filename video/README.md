# Demo video

The source of the Burnlist demo video: real app captures, an ElevenLabs voice and music, composed with Remotion.
The script it follows is `docs/DEMO_SCRIPT.md`; the narration as read is `narration.json`.

Nothing built from GRID data is kept here. The captures show figures from the store, so `public/captures/`,
`public/audio/` and `out/` are git-ignored. A fresh clone rebuilds them with the steps below.

## Steps

Run from this folder, with the app serving the built store on port 8770
(`python -m burnlist serve --port 8770` from the repository root).

```powershell
npm ci
npm run capture                                         # Playwright in Edge: 17 shots + manifest.json
python scripts/tts.py <file holding an ElevenLabs key>  # one clip per scene, with word timings
python scripts/music.py <file holding an ElevenLabs key>
node scripts/timeline.mjs                               # scene lengths and caption timings from the clips
npm run check                                           # TypeScript
npm run render                                          # out/burnlist-demo.mp4
```

The key is read from a file outside the repository and is never written anywhere else.

## Files

| Path | What |
|---|---|
| `scripts/capture.mjs` | Replays the 2026-10-03 LCS series as Cloud9 Kia and captures every shot, with element positions |
| `scripts/tts.py` | Voice Eric, model eleven_v3; `say` is the spelling sent to the voice where the written form reads wrongly |
| `scripts/music.py` | The instrumental bed, from Eleven Music |
| `scripts/timeline.mjs` | Builds `src/timeline.json`: each scene follows its clip, each caption word its spoken time |
| `src/Demo.tsx` | The nine scenes |
| `src/components.tsx`, `src/lib.ts`, `src/theme.ts` | Window frame, camera, cursor, highlights, captions; the app's colours and fonts |

The pipeline is adapted from the one that made the demo video of Sightline, the owner's Category 1 entry.
