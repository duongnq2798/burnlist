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
