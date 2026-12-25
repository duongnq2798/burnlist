// The app asks its local server for the GRID store. The hosted version has none, so the page answers "not found"
// itself: the app goes to its board-only mode, and that request never leaves the browser.
const realFetch = window.fetch;
window.fetch = (input, init) =>
  input === "/data/store.json" ? Promise.resolve(new Response(null, { status: 404 })) : realFetch(input, init);
