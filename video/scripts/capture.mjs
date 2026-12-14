// Drive the real Burnlist app (http://127.0.0.1:8770, real store) through the demo's path and capture every shot.
// Screenshots are 1440x900 CSS px at deviceScaleFactor 2, so zooms stay sharp. For each shot the bounding boxes of
// the elements the video points at are saved to public/captures/manifest.json (CSS px, in the viewport).
// The captures show numbers derived from GRID data, so public/captures/ is git-ignored and never committed.
// The browser starts with an empty profile, so no saved plan of anyone's is touched.
import { chromium } from 'playwright-core'
import { copyFileSync, mkdirSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const OUT = new URL('../public/captures/', import.meta.url)
mkdirSync(OUT, { recursive: true })
const APP = process.env.BURNLIST_URL ?? 'http://127.0.0.1:8770/'
const manifest = { viewport: { width: 1440, height: 900 }, scale: 2, shots: {} }

const browser = await chromium.launch({ channel: 'msedge', headless: true })
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2, colorScheme: 'light', acceptDownloads: true })
const page = await ctx.newPage()

const box = async (loc) => {
  const b = await loc.first().boundingBox()
  return b ? [Math.round(b.x), Math.round(b.y), Math.round(b.width), Math.round(b.height)] : null
}
const shot = async (id, boxes = {}) => {
  await page.waitForTimeout(350)
  const file = `${id}.png`
  await page.screenshot({ path: fileURLToPath(new URL(file, OUT)) })
  const b = {}
  for (const [k, loc] of Object.entries(boxes)) b[k] = await box(loc)
  manifest.shots[id] = { file: `captures/${file}`, boxes: b }
  console.log('shot', id, Object.entries(b).filter(([, v]) => !v).map(([k]) => `MISSING ${k}`).join(' '))
}
const top = () => page.evaluate(() => { window.scrollTo(0, 0); const a = document.querySelector('aside.scout'); if (a) a.scrollTop = 0 })
/** The scouting panel scrolls on its own: bring the element to its top, with the page at the top. */
const scoutTo = async (loc) => {
  await top()
  await loc.first().evaluate((el) => { const a = el.closest('aside.scout'); a.scrollTop += el.getBoundingClientRect().top - a.getBoundingClientRect().top - 12 })
}
/** Scroll so the element's top sits `y` px below the top of the window. */
const scrollTo = (loc, y = 90) => loc.first().evaluate((el, y) => window.scrollBy(0, el.getBoundingClientRect().top - y), y)
const btn = (name) => page.getByRole('button', { name, exact: true })
const game = (n) => page.locator(`article[aria-label="Game ${n}"]`)
const scout = page.locator('aside.scout')
const block = (title) => scout.locator('.scout-block', { has: page.locator('h3', { hasText: title }) })
const rateRow = (title, champ) => block(title).locator('tr', { has: page.locator('th', { hasText: new RegExp(`^${champ}$`) }) })
const pool = scout.locator('.pool').first()

await page.goto(APP)
await page.waitForLoadState('networkidle')
await page.waitForTimeout(600)

// The replay picker, filtered to Cloud9
await btn('Replay a real series').click()
const dialog = page.locator('[role=dialog]')
await dialog.waitFor()
const filter = dialog.locator('input').first()
await filter.fill('')
await filter.pressSequentially('Cloud9', { delay: 40 })
const row = dialog.locator('li', { hasText: '2026-10-03' })
await shot('picker', { dialog, filter, row, pick: row.getByRole('button', { name: 'as Cloud9 Kia' }) })
await row.getByRole('button', { name: 'as Cloud9 Kia' }).click()
await dialog.waitFor({ state: 'detached' })
await page.waitForTimeout(600)
await top()

// The board as the replay starts: nothing played yet
await shot('board', {
  title: page.locator('.series-title'), strip: page.locator('.burn-strip'), board: game(1), scout,
  window: scout.locator('.replay-window'), summary: scout.locator('details.window summary'),
  show1: btn('Show the real game 1'),
})

// Scouting: bans when drafting second, first picks
await scrollTo(block('Bans when drafting first'), 70)
await shot('scout', {
  window: scout.locator('.replay-window'), summary: scout.locator('details.window summary'),
  bansFirst: block('Bans when drafting first'), bansSecond: block('Bans when drafting second'),
  varusBan: rateRow('Bans when drafting second', 'Varus'), varusBanBar: rateRow('Bans when drafting second', 'Varus').locator('td.interval'),
  firstPick: block('First pick of the draft'), varusFP: rateRow('First pick of the draft', 'Varus'),
  rumbleFP: rateRow('First pick of the draft', 'Rumble'), fineFP: block('First pick of the draft').locator('p.fine'),
})
await scoutTo(pool)
await shot('pool0', { pool, head: pool.locator('.pool-head'), list: pool.locator('.pool-list') })

// Games 1 to 3, one after the other
for (const n of [1, 2, 3]) {
  await top()
  await btn(`Show the real game ${n}`).click()
  await page.waitForTimeout(500)
  await top()
  await shot(`g${n}`, { strip: page.locator('.burn-strip'), played: game(n), next: n < 3 ? btn(`Show the real game ${n + 1}`) : game(4), title: page.locator('.series-title') })
}
await scoutTo(pool)
await shot('pool3', {
  pool, head: pool.locator('.pool-head'), list: pool.locator('.pool-list'),
  lucian: pool.locator('li', { hasText: 'Lucian' }), yunara: pool.locator('li', { hasText: 'Yunara' }),
})

// Planning game 4 and 5 by keyboard
await scrollTo(game(4), 80)
const bot4 = page.getByRole('combobox', { name: 'game 4 bot pick' })
const mid4 = page.getByRole('combobox', { name: 'game 4 mid pick' })
const mid5 = page.getByRole('combobox', { name: 'game 5 mid pick' })
await shot('plan0', { g4: game(4), g5: game(5), bot4, mid4, mid5 })
await bot4.click()
await page.keyboard.type('Ezreal', { delay: 60 })
await shot('plan_typing', { g4: game(4), bot4, list: page.getByRole('listbox', { name: 'Suggestions for game 4 bot pick' }) })
await page.keyboard.press('Enter')
await page.waitForTimeout(300)
await scrollTo(game(4), 80)
await shot('plan_ezreal', { g4: game(4), conflict: game(4).locator('.conflicts'), bot4: game(4).locator('.role-row', { hasText: 'Bot' }) })
for (const box of [mid4, mid5]) {
  await box.click()
  await page.keyboard.type('Azir', { delay: 60 })
  await page.keyboard.press('Enter')
  await page.waitForTimeout(250)
}
await scrollTo(game(4), 80)
await shot('plan_azir', {
  g4: game(4), g5: game(5), conflict5: game(5).locator('.conflicts'),
  mid4: game(4).locator('.role-row', { hasText: 'Mid' }), mid5: game(5).locator('.role-row', { hasText: 'Mid' }),
})

// Game 4 played: our plan stays under the real draft
await btn('Show the real game 4').click()
await page.waitForTimeout(500)
await scrollTo(game(4), 80)
await shot('g4_played', { g4: game(4), played: game(4).locator('.played'), plan: game(4).locator('.plan-block.planned'), g5: game(5) })

// Keyboard draft entry for game 5
await btn('Enter game 5 draft').click()
const draft = page.locator('[role=dialog]')
await draft.waitFor()
await page.waitForTimeout(300)
await shot('draft0', { dialog: draft, input: draft.locator('.draft-input') })
await page.keyboard.type('Luc', { delay: 80 })
await shot('draft_luc', {
  dialog: draft, input: draft.locator('.draft-input'),
  nomatch: draft.getByText(/No free champion matches/), burned: draft.getByText(/champions are burned for/),
})
await btn('Cancel').click()
await page.waitForTimeout(300)
if (await page.locator('[role=dialog]').count()) await page.getByRole('button', { name: /Discard/ }).click()
await page.waitForTimeout(300)

// Export (the file is thrown away), then the rule choices of a new series
await top()
const dl = page.waitForEvent('download')
await btn('Export plan').click()
const file = await dl
await file.delete()
await page.waitForTimeout(400)
await shot('exported', { notice: page.locator('.notice'), export: btn('Export plan') })
await btn('New series').click()
await page.waitForTimeout(400)
const rules = page.locator('fieldset', { has: page.locator('legend', { hasText: 'Draft rule' }) })
await shot('rules', {
  form: page.locator('form'), rules, format: page.locator('fieldset', { has: page.locator('legend', { hasText: 'Format' }) }),
  hard: rules.locator('label', { hasText: 'Hard Fearless' }), soft: rules.locator('label', { hasText: 'Soft Fearless' }),
  standard: rules.locator('label', { hasText: 'Standard draft' }), last: page.locator('label', { hasText: 'Clear the burned list' }),
})

writeFileSync(new URL('manifest.json', OUT), JSON.stringify(manifest, null, 2))
await browser.close()

// The JetBrains shots are the logged screenshots already in the repository (docs/jetbrains/).
for (const f of ['2026-12-15-air-18-summary-end.jpg', '2026-12-14-run-configurations-serve.jpg']) {
  copyFileSync(new URL(`../../docs/jetbrains/${f}`, import.meta.url), new URL(f, OUT))
}
console.log('done', Object.keys(manifest.shots).length, 'shots')
