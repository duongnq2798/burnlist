"""Generate the demo's instrumental bed with Eleven Music.

Usage: python scripts/music.py <file holding an ElevenLabs API key>

Writes public/audio/music.mp3 (git-ignored). The key is read from a file outside the
repository and never printed. This is the request the video's music came from.
"""
import json
import sys
import urllib.request
from pathlib import Path

PROMPT = (
    "Instrumental bed for a calm, focused product demo of a strategy tool for esports coaches. Minimal modern "
    "electronic with a light acoustic touch: soft plucked synths, warm felt piano, a gentle steady pulse and "
    "brushed percussion, around 96 BPM, in A minor lifting to C major. Thoughtful and precise, like planning "
    "moves on a board. Starts sparse, builds a little, stays steady and unobtrusive under a voice-over, and ends "
    "on a warm, clean resolution. No vocals, no big drops, no risers that overwhelm speech."
)


def main() -> None:
    key = Path(sys.argv[1]).read_text(encoding="utf-8").strip()
    body = {"prompt": PROMPT, "music_length_ms": 158_000, "model_id": "music_v1", "force_instrumental": True}
    req = urllib.request.Request(
        "https://api.elevenlabs.io/v1/music?output_format=mp3_44100_192",
        data=json.dumps(body).encode(),
        headers={"xi-api-key": key, "Content-Type": "application/json"},
        method="POST",
    )
    out = Path(__file__).resolve().parent.parent / "public" / "audio" / "music.mp3"
    out.parent.mkdir(parents=True, exist_ok=True)
    with urllib.request.urlopen(req, timeout=600) as r:
        out.write_bytes(r.read())
    print("wrote", out, out.stat().st_size, "bytes")


if __name__ == "__main__":
    main()
