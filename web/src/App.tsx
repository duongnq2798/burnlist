import { useEffect, useMemo, useRef, useState } from "react";
import { championList } from "./data/champions";
import { loadStore, type Store, type StoreLoad } from "./data/store";
import { browserDownload, downloadFile, exportFilename } from "./plan/download";
import { teamKey, type SeriesPlan } from "./plan/model";
import { exportPlan, importPlan, loadLocal, saveLocal } from "./plan/storage";
import type { PlayedGame } from "./rules/types";
import { BurnStrip } from "./ui/BurnStrip";
import { DraftEntry } from "./ui/DraftEntry";
import { PlanBoard } from "./ui/PlanBoard";
import { ReplayPicker } from "./ui/ReplayPicker";
import { ScoutingPanel } from "./ui/ScoutingPanel";
import { seriesFromStore } from "./ui/series";
import { SeriesSetup } from "./ui/SeriesSetup";

const saved = loadLocal();

export function App() {
  const [load, setLoad] = useState<StoreLoad | undefined>(undefined);
  // undefined while loading, null when there is no usable store.
  const store: Store | null | undefined = load === undefined ? undefined : load.kind === "store" ? load.store : null;
  const [plan, setPlan] = useState<SeriesPlan | null>(saved.plan);
  const [notice, setNotice] = useState<string | null>(saved.error);
  const [setupOpen, setSetupOpen] = useState(false);
  const [replayOpen, setReplayOpen] = useState(false);
  const [queue, setQueue] = useState<PlayedGame[]>([]);
  const [entry, setEntry] = useState<number | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  useEffect(() => { void loadStore().then(setLoad); }, []);
  useEffect(() => { if (plan) saveLocal(plan); }, [plan]);

  const champions = useMemo(() => championList(store ?? null), [store]);
  const nameOf = (t: string) => {
    if (plan && t === teamKey(plan.us)) return plan.us.name;
    if (plan && t === teamKey(plan.them)) return plan.them.name;
    return store?.teams[t] ?? t;
  };

  const startReplay = (seriesId: string, us: string) => {
    if (!store) return;
    const { plan: p, queue: q } = seriesFromStore(store, seriesId, us);
    setPlan(p);
    setQueue(q);
    setReplayOpen(false);
    setNotice(null);
  };
  const nextReplay = plan ? queue.find((g) => !plan.played.some((p) => p.number === g.number)) : undefined;

  const entryGame = (n: number): PlayedGame => {
    const existing = plan!.played.find((g) => g.number === n);
    if (existing) return existing;
    const us = teamKey(plan!.us);
    const them = teamKey(plan!.them);
    const weFirst = plan!.weDraftFirst[n - 1] ?? true;
    return {
      number: n,
      first: weFirst ? us : them,
      second: weFirst ? them : us,
      blue: (plan!.ourSides[n - 1] ?? "blue") === "blue" ? us : them,
      actions: Array(20).fill(null),
      source: "manual",
    };
  };

  const savePlayed = (g: PlayedGame) => {
    setPlan((p) => p && { ...p, played: [...p.played.filter((x) => x.number !== g.number), g].sort((a, b) => a.number - b.number) });
    setEntry(null);
  };

  const download = () => {
    if (!plan) return;
    const blob = new Blob([exportPlan(plan)], { type: "application/json" });
    downloadFile(blob, exportFilename(plan.us.name, plan.them.name), browserDownload);
    setNotice(plan.played.some((g) => g.source === "replay")
      ? "Plan exported. Games replayed from GRID data were left out of the file."
      : "Plan exported.");
  };

  const upload = async (file: File | undefined) => {
    if (!file) return;
    const r = importPlan(await file.text());
    if (r.plan) { setPlan(r.plan); setQueue([]); setNotice(`Imported ${file.name}.`); }
    else setNotice(r.error);
  };

  const showSetup = setupOpen || !plan;

  return (
    <div className="app">
      <header className="top">
        <h1 className="brand">Burnlist</h1>
        {plan && !showSetup && (
          <p className="series-title">
            <span className="side-us">{plan.us.name}</span> vs <span className="side-them">{plan.them.name}</span>
            <span className="muted"> Bo{plan.rules.format}, {plan.rules.fearless === "off" ? "standard draft" : `${plan.rules.fearless} Fearless`}</span>
          </p>
        )}
        <nav className="top-actions" aria-label="Series">
          {store && <button type="button" onClick={() => setReplayOpen(true)}>Replay a real series</button>}
          {plan && <button type="button" onClick={download}>Export plan</button>}
          <button type="button" onClick={() => fileInput.current?.click()}>Import plan</button>
          <button type="button" onClick={() => setSetupOpen(true)}>New series</button>
          <input ref={fileInput} type="file" accept="application/json,.json" hidden
            onChange={(e) => { void upload(e.target.files?.[0]); e.target.value = ""; }} />
        </nav>
      </header>

      {load?.kind === "missing" && (
        <p className="notice">No GRID store found, so scouting and replay are off. The board works by hand. To turn them on, run <code>python -m burnlist build</code> and reload.</p>
      )}
      {load?.kind === "damaged" && (
        <p className="notice">The GRID store could not be read ({load.problem}), so scouting and replay are off. Rebuild it with <code>python -m burnlist build</code> and reload.</p>
      )}
      {notice && <p className="notice" role="status">{notice} <button type="button" className="quiet" onClick={() => setNotice(null)}>Dismiss</button></p>}

      {showSetup ? (
        <SeriesSetup store={store ?? null} onStart={(p) => { setPlan(p); setQueue([]); setSetupOpen(false); }}
          onCancel={plan ? () => setSetupOpen(false) : undefined} />
      ) : plan && (
        <>
          <BurnStrip rules={plan.rules} played={plan.played}
            teams={[{ key: teamKey(plan.us), name: plan.us.name }, { key: teamKey(plan.them), name: plan.them.name }]} />
          <main className={store ? "layout" : "layout solo"}>
            <PlanBoard plan={plan} champions={champions} nameOf={nameOf} onChange={setPlan} onEnterDraft={setEntry}
              nextReplay={nextReplay?.number ?? null} onReplayNext={() => nextReplay && savePlayed(nextReplay)} />
            {store && <ScoutingPanel key={plan.replayOf ? `replay ${plan.replayOf} ${teamKey(plan.us)}` : "plan"} store={store} plan={plan}
              onLineup={(l) => setPlan({ ...plan, opponentLineup: l })} />}
          </main>
        </>
      )}

      {entry !== null && plan && (
        <DraftEntry rules={plan.rules} played={plan.played} initial={entryGame(entry)} champions={champions} nameOf={nameOf}
          onSave={savePlayed} onCancel={() => setEntry(null)} />
      )}
      {replayOpen && store && <ReplayPicker store={store} onPick={startReplay} onCancel={() => setReplayOpen(false)} />}
    </div>
  );
}
