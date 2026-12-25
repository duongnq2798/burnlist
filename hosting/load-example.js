// Puts the example plan where the app keeps the current plan, then opens the app. The app checks it on loading,
// as it does any saved plan. The keys are STORAGE_KEY and PREVIOUS_KEY in web/src/plan/storage.ts.
const CURRENT = "burnlist.series.v1";
const PREVIOUS = "burnlist.series.previous.v1";

/** Whether a saved plan holds something the visitor made (the rule of holdsWork in web/src/plan/model.ts). */
function holdsWork(plan) {
  return plan.played.some((g) => g.source === "manual") || plan.games.some((g) =>
    g.bans.length > 0 || g.expectedOpponent.length > 0 || g.notes.trim() !== "" ||
    Object.values(g.picks).some((p) => p.main !== null || p.backups.length > 0));
}

async function loadExample() {
  const res = await fetch("/example/plan.json");
  if (!res.ok) throw new Error(`plan.json: ${res.status}`);
  const example = JSON.stringify(await res.json());
  const saved = localStorage.getItem(CURRENT);
  if (saved !== null && saved !== example) {
    // Keep the visitor's own plan: the app offers it back with "Bring it back".
    try {
      if (holdsWork(JSON.parse(saved))) localStorage.setItem(PREVIOUS, saved);
    } catch {
      // Not a plan, so there is nothing to keep.
    }
  }
  localStorage.setItem(CURRENT, example);
  location.replace("/#example");
}

loadExample().catch(() => {
  document.getElementById("status").textContent = "The example could not be loaded. Reload the page to try again.";
});
