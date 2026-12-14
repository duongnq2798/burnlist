import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import { championList } from "./data/champions";
import { loadStore, type Store, type StoreLoad } from "./data/store";
import { browserDownload, downloadFile, exportFilename } from "./plan/download";
import { clearPlayed, holdsWork, restorePlayed, teamKey, type SeriesPlan } from "./plan/model";
import { clearPrevious, exportPlan, importPlan, loadLocal, loadPrevious, saveLocal, savePrevious } from "./plan/storage";
import type { PlayedGame } from "./rules/types";
import { BurnStrip } from "./ui/BurnStrip";
import { DraftEntry } from "./ui/DraftEntry";
import { addCleared, clearedListNotice, removeCleared } from "./ui/clearedGames";
import { backNotice, keptNotice, noticeCloseButton, replacedNotice, restoredNotice } from "./ui/format";
import { returnFocus, type PopupClose } from "./ui/popupFocus";
import { PlanBoard } from "./ui/PlanBoard";
import { ReplayPicker } from "./ui/ReplayPicker";
import { ScoutingPanel } from "./ui/ScoutingPanel";
import { scoutingKey } from "./ui/scoutWindow";
import { seriesFromStore } from "./ui/series";
import { SeriesSetup } from "./ui/SeriesSetup";

const saved = loadLocal();
const savedPrevious = loadPrevious();

export function App() {
  const [load, setLoad] = useState<StoreLoad | undefined>(undefined);
  // undefined while loading, null when there is no usable store.
  const store: Store | null | undefined = load === undefined ? undefined : load.kind === "store" ? load.store : null;
  const [plan, setPlan] = useState<SeriesPlan | null>(saved.plan);
  // The plan the current one replaced (kept in browser storage), and whether the notice offers it back. A plan
  // kept from before a reload is offered again, so a reload does not take the way back away.
  const [previous, setPrevious] = useState<SeriesPlan | null>(savedPrevious);
  const [offerBack, setOfferBack] = useState(savedPrevious !== null && saved.plan !== null);
  const [notice, setNotice] = useState<string | null>(
    [saved.error, savedPrevious && saved.plan ? keptNotice(savedPrevious) : null].filter(Boolean).join(" ") || null);
  // The played game "Clear game" last took out, while the notice offers to put it back (app state only).
  const [cleared, setCleared] = useState<PlayedGame[]>([]);
  // The game "Undo" just brought back while others are still cleared, named first in the notice.
  const [restored, setRestored] = useState<number | null>(null);
  // A game whose column heading takes focus after the next render ("Clear game" and "Undo" remove or add buttons).
  const [focusGame, setFocusGame] = useState<number | null>(null);
  useEffect(() => {
    if (focusGame === null) return;
    document.querySelector<HTMLElement>(`[data-game-heading="${focusGame}"]`)?.focus();
    setFocusGame(null);
  }, [focusGame]);
  const [setupOpen, setSetupOpen] = useState(false);
  const [replayOpen, setReplayOpen] = useState(false);
  const [queue, setQueue] = useState<PlayedGame[]>([]);
  const [entry, setEntry] = useState<number | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const replayButton = useRef<HTMLButtonElement>(null);
  const topActions = useRef<HTMLElement>(null);
  // The control that opened the current pop-up, and how the last pop-up closed: focus goes back after the render.
  const opener = useRef<HTMLElement | null>(null);
  const [closed, setClosed] = useState<PopupClose | null>(null);
  useEffect(() => {
    if (!closed) return;
    const enterDraft = closed.popup === "draft" ? document.querySelector<HTMLElement>(`[data-enter-draft="${closed.gameNumber}"]`) : null;
    const was = opener.current;
    const target = returnFocus(closed, { openerOnPage: !!was && was !== document.body && was.isConnected, enterDraftOnPage: !!enterDraft });
    const el = target === "opener" ? was
      : target === "enter-draft" ? enterDraft
      : target === "replay-button" ? replayButton.current
      : closed.popup === "draft" ? document.querySelector<HTMLElement>(`[data-game-heading="${closed.gameNumber}"]`) : null;
    el?.focus();
    opener.current = null;
    setClosed(null);
  }, [closed]);
  const remember = () => { opener.current = document.activeElement instanceof HTMLElement ? document.activeElement : null; };
  const openDraft = (n: number) => { remember(); setEntry(n); };
  const openReplay = () => { remember(); setReplayOpen(true); };

  useEffect(() => { void loadStore().then(setLoad); }, []);
  useEffect(() => { if (plan) saveLocal(plan); }, [plan]);

  const champions = useMemo(() => championList(store ?? null), [store]);
  const nameOf = (t: string) => {
    if (plan && t === teamKey(plan.us)) return plan.us.name;
    if (plan && t === teamKey(plan.them)) return plan.them.name;
    return store?.teams[t] ?? t;
  };

  /** Make `next` the plan. A replaced plan that holds work is kept as the previous plan and the notice says so,
   * after `lead` (e.g. "Imported plan.json."); one without work changes nothing from before. */
  const replacePlan = (next: SeriesPlan, nextQueue: PlayedGame[], lead: string | null) => {
    const kept = plan && holdsWork(plan) ? plan : null;
    if (kept) { savePrevious(kept); setPrevious(kept); }
    setPlan(next);
    setQueue(nextQueue);
    setOfferBack(kept !== null);
    setCleared([]); setRestored(null);
    setNotice([lead, kept ? replacedNotice(kept) : null].filter(Boolean).join(" ") || null);
  };
  /** Swap the plan and the previous plan; pressing it twice returns to where you were. */
  const bringBack = () => {
    if (!previous || !plan) return;
    savePrevious(plan);
    setPrevious(plan);
    setPlan(previous);
    setQueue(previous.replayOf && store ? seriesFromStore(store, previous.replayOf, teamKey(previous.us)).queue : []);
    setOfferBack(true);
    setCleared([]); setRestored(null);
    setNotice(backNotice(previous));
  };

  const startReplay = (seriesId: string, us: string) => {
    if (!store) return;
    const { plan: p, queue: q } = seriesFromStore(store, seriesId, us);
    replacePlan(p, q, null);
    setReplayOpen(false);
    setClosed({ popup: "replay", how: "pick" });
  };
  const cancelReplay = () => { setReplayOpen(false); setClosed({ popup: "replay", how: "cancel" }); };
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
  const saveDraft = (g: PlayedGame) => { savePlayed(g); setClosed({ popup: "draft", how: "save", gameNumber: g.number }); };
  const cancelDraft = () => { if (entry !== null) setClosed({ popup: "draft", how: "cancel", gameNumber: entry }); setEntry(null); };

  /** "Clear game": take the played game out and add it to the cleared games the notice offers back. This notice
   * takes the place of any other, including one offering "Bring it back"; the kept plan stays in browser storage and
   * is offered again on reload. */
  const clearGame = (n: number) => {
    if (!plan) return;
    const r = clearPlayed(plan, n);
    if (!r.cleared) return;
    setPlan(r.plan);
    setCleared((list) => addCleared(list, r.cleared!));
    setRestored(null);
    setOfferBack(false);
    setNotice(null);
    setFocusGame(n);
  };
  /** Bring cleared game `n` back; the other cleared games stay offered. */
  const undoClear = (n: number) => {
    const game = cleared.find((g) => g.number === n);
    if (!plan || !game) return;
    const back = restorePlayed(plan, game);
    if (!back) return;
    const rest = removeCleared(cleared, n);
    setPlan(back);
    setCleared(rest);
    setRestored(rest.length > 0 ? n : null);
    setNotice(rest.length > 0 ? null : restoredNotice(n));
    setFocusGame(n);
  };

  const download = () => {
    if (!plan) return;
    const blob = new Blob([exportPlan(plan)], { type: "application/json" });
    downloadFile(blob, exportFilename(plan.us.name, plan.them.name), browserDownload);
    setOfferBack(false);
    setCleared([]); setRestored(null);
    setNotice(plan.played.some((g) => g.source === "replay")
      ? "Plan exported. Games replayed from GRID data were left out of the file."
      : "Plan exported.");
  };

  const upload = async (file: File | undefined) => {
    if (!file) return;
    const r = importPlan(await file.text());
    if (r.plan) replacePlan(r.plan, [], `Imported ${file.name}.`);
    else { setNotice(r.error); setOfferBack(false); setCleared([]); setRestored(null); }
  };

  const showSetup = setupOpen || !plan;
  const offersBack = offerBack && previous !== null && plan !== null;
  const clearedNote = cleared.length > 0 && plan ? clearedListNotice(cleared, plan.played.map((g) => g.number), restored) : null;
  const noticeText = clearedNote?.text ?? notice;
  const closeButton = noticeCloseButton(offersBack);
  /** Hide the notice; "Forget it" also lets the kept plan go, from storage too. The current plan stays. Focus goes
   * to the header's first button, so it does not fall to the page body with the notice. */
  const closeNotice = () => {
    if (closeButton.forgetsKeptPlan) { clearPrevious(); setPrevious(null); }
    setNotice(null);
    setOfferBack(false);
    setCleared([]); setRestored(null);
    topActions.current?.querySelector<HTMLElement>("button")?.focus();
  };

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
        <nav className="top-actions" aria-label="Series" ref={topActions}>
          {store && <button type="button" ref={replayButton} onClick={openReplay}>Replay a real series</button>}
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
      {noticeText && (
        <p className="notice" role="status">
          {noticeText}{" "}
          {offersBack && <button type="button" onClick={bringBack}>Bring it back</button>}
          {clearedNote?.undo.map((u, i) => (
            // A space between the buttons, as between the notice's other buttons, so they do not touch.
            <Fragment key={u.gameNumber}>{i > 0 && " "}<button type="button" onClick={() => undoClear(u.gameNumber)}>{u.label}</button></Fragment>
          ))}{" "}
          <button type="button" className="quiet" onClick={closeNotice}>{closeButton.label}</button>
        </p>
      )}

      {showSetup ? (
        <SeriesSetup store={store ?? null} onStart={(p) => { replacePlan(p, [], null); setSetupOpen(false); }}
          onCancel={plan ? () => setSetupOpen(false) : undefined} />
      ) : plan && (
        <>
          <BurnStrip rules={plan.rules} played={plan.played}
            teams={[{ key: teamKey(plan.us), name: plan.us.name }, { key: teamKey(plan.them), name: plan.them.name }]} />
          <main className={store ? "layout" : "layout solo"}>
            <PlanBoard plan={plan} champions={champions} nameOf={nameOf} onChange={setPlan} onEnterDraft={openDraft} onClearGame={clearGame}
              nextReplay={nextReplay?.number ?? null} onReplayNext={() => nextReplay && savePlayed(nextReplay)} />
            {store && <ScoutingPanel key={scoutingKey(plan)} store={store} plan={plan}
              onLineup={(l) => setPlan({ ...plan, opponentLineup: l })} />}
          </main>
        </>
      )}

      {entry !== null && plan && (
        <DraftEntry rules={plan.rules} played={plan.played} initial={entryGame(entry)} champions={champions} nameOf={nameOf}
          onSave={saveDraft} onCancel={cancelDraft} />
      )}
      {replayOpen && store && <ReplayPicker store={store} onPick={startReplay} onCancel={cancelReplay} />}
    </div>
  );
}
