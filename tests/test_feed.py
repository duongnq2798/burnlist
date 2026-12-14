from burnlist.feed import final_states
from tests import feedkit as fk


def test_final_states_splits_sessions(tmp_path):
    early = fk.full_state("S-1", [], valid=True)
    late1 = fk.full_state("S-1", [{"id": "G-1"}], valid=True)
    second = fk.full_state("S-1", [{"id": "G-9"}], valid=False)
    path = fk.write_feed(tmp_path / "f.jsonl.zst", [fk.session("S-1", [early, late1]), fk.session("S-1", [second])])

    states = final_states(path)

    assert len(states) == 2
    assert states[0]["games"] == [{"id": "G-1"}]
    assert states[1]["valid"] is False


def test_session_without_full_state_is_omitted(tmp_path):
    path = fk.write_feed(tmp_path / "f.jsonl.zst", [fk.session("S-1", [])])
    assert final_states(path) == []


# --- malformed feeds (issue 2) ---

import pytest
from compression import zstd

from burnlist.feed import FeedUnreadable, read_feed


def _feed_with_broken_line(tmp_path, broken: str):
    """A good feed, decompressed, with one broken line put between its envelopes, compressed again."""
    good = fk.write_feed(tmp_path / "good.jsonl.zst", [fk.session("S-1", [fk.full_state("S-1", [{"id": "G-1"}])])])
    with zstd.open(good, "rt", encoding="utf-8") as f:
        lines = f.read().splitlines()
    lines.insert(1, broken)
    path = tmp_path / "broken.jsonl.zst"
    with zstd.open(path, "wt", encoding="utf-8") as f:
        f.write("\n".join(lines) + "\n")
    return path


def test_bad_json_line_is_skipped_and_counted(tmp_path):
    path = _feed_with_broken_line(tmp_path, '{"id": "env-x", "events": [')
    states, bad = read_feed(path)
    assert bad == 1
    assert states[0]["games"] == [{"id": "G-1"}]


def test_json_that_is_not_an_envelope_is_a_bad_line(tmp_path):
    path = _feed_with_broken_line(tmp_path, "[1, 2, 3]")
    states, bad = read_feed(path)
    assert bad == 1 and len(states) == 1


def test_corrupt_zstd_bytes_make_the_feed_unreadable(tmp_path):
    good = fk.write_feed(tmp_path / "good.jsonl.zst", [fk.session("S-1", [fk.full_state("S-1", [{"id": "G-1"}])])])
    raw = bytearray(good.read_bytes())
    raw[len(raw) // 2:] = b"\x00" * (len(raw) - len(raw) // 2)
    path = tmp_path / "corrupt.jsonl.zst"
    path.write_bytes(bytes(raw))
    with pytest.raises(FeedUnreadable):
        read_feed(path)


def test_bytes_that_are_not_zstd_make_the_feed_unreadable(tmp_path):
    path = tmp_path / "plain.jsonl.zst"
    path.write_bytes(b"this is not a zstd frame\n")
    with pytest.raises(FeedUnreadable):
        read_feed(path)
