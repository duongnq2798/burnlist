import React from 'react'
import { AbsoluteFill, interpolate, Sequence, staticFile, useVideoConfig } from 'remotion'
import { Audio } from '@remotion/media'
import { AppFrame, Backdrop, Captions, Chapter, fade, StillFrame, useT, Wordmark } from './components'
import { boxOf, center, shotFile, union, wordAt, type Box } from './lib'
import { c, fonts } from './theme'
import timeline from './timeline.json'

const L = timeline.lead
const S = (id: string) => shotFile(id)
const B = (shot: string, name: string) => boxOf(shot, name)
const mid = (b: Box) => center(b)

/** Mount children `at` seconds into the scene; inside, time starts at zero again. */
const At: React.FC<{ at: number; children: React.ReactNode }> = ({ at, children }) => {
  const { fps } = useVideoConfig()
  return <Sequence from={Math.round(at * fps)} layout="none">{children}</Sequence>
}

const Rise: React.FC<{ at: number; until?: number; children: React.ReactNode; style?: React.CSSProperties }> = ({ at, until, children, style }) => {
  const t = useT()
  const o = fade(t, at, at + 0.5) * (until === undefined ? 1 : 1 - fade(t, until, until + 0.4))
  if (o <= 0) return null
  return <div style={{ opacity: o, translate: `0 ${(1 - fade(t, at, at + 0.6)) * 24}px`, ...style }}>{children}</div>
}

/** A champion name that gets burned: the app's ember strike-through, drawn across. */
const Burn: React.FC<{ name: string; at: number }> = ({ name, at }) => {
  const t = useT()
  const p = fade(t, at, at + 0.45)
  return (
    <span style={{ position: 'relative', display: 'inline-block', color: p > 0.5 ? c.ash : c.ink }}>
      {name}
      <span style={{ position: 'absolute', left: -4, top: '54%', height: 6, width: `calc(${p * 100}% + 8px)`, background: c.ember, borderRadius: 3 }} />
    </span>
  )
}

// ---------------------------------------------------------------- 1. hook
const Hook: React.FC = () => {
  const t = useT()
  const w = (p: string, n = 0) => wordAt('hook', p, n)
  const champs = ['Ezreal', 'Karma', "K'Sante", 'Orianna', 'Naafiri'] // Cloud9 Kia's picks in game 1 of the replayed series
  const titleOut = w('champion') - 0.3
  const rowOut = w('so') - 0.2
  const plan = w('one', 1)
  return (
    <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center' }}>
      <Rise at={0.1} until={titleOut} style={{ position: 'absolute', top: 330, textAlign: 'center' }}>
        <div style={{ fontFamily: fonts.display, fontWeight: 700, fontSize: 190, color: c.ink, lineHeight: 1 }}>Fearless Draft</div>
        <Rise at={w('changed')}><div style={{ fontFamily: fonts.text, fontSize: 52, color: c.inkSoft, marginTop: 26 }}>changed how a series is planned.</div></Rise>
      </Rise>
      <Rise at={titleOut + 0.2} until={rowOut} style={{ position: 'absolute', top: 330, left: 120, right: 120, textAlign: 'center' }}>
        <div style={{ fontFamily: fonts.display, fontSize: 44, color: c.inkSoft, marginBottom: 22 }}>Game 1, picked by Cloud9 Kia</div>
        <div style={{ display: 'flex', justifyContent: 'center', gap: 48, fontFamily: fonts.display, fontWeight: 600, fontSize: 86 }}>
          {champs.map((n, i) => <Burn key={n} name={n} at={w('gone') + i * 0.14} />)}
        </div>
        <Rise at={w('rest')}><div style={{ fontFamily: fonts.text, fontSize: 48, color: c.ember, marginTop: 36 }}>Gone for both teams, for the rest of the series.</div></Rise>
      </Rise>
      <Rise at={rowOut + 0.15} style={{ position: 'absolute', top: 260, left: 180, right: 180 }}>
        <div style={{ display: 'flex', gap: 24 }}>
          {[1, 2, 3, 4, 5].map((g) => (
            <div key={g} style={{ flex: 1, height: 300, background: c.sheet, border: `2px ${g === 1 ? 'solid' : 'dashed'} ${c.rule}`, borderRadius: 8, padding: 26, opacity: fade(t, rowOut + 0.2 + g * 0.12, rowOut + 0.6 + g * 0.12) }}>
              <div style={{ fontFamily: fonts.display, fontWeight: 700, fontSize: 58, color: c.ink }}>Game {g}</div>
            </div>
          ))}
        </div>
        <div style={{ position: 'relative', height: 120, marginTop: 26, opacity: fade(t, plan, plan + 0.4) }}>
          <div style={{ position: 'absolute', left: 0, top: 0, height: 26, width: `${fade(t, plan, plan + 0.8) * 100}%`, borderLeft: `6px solid ${c.ember}`, borderRight: `6px solid ${c.ember}`, borderBottom: `6px solid ${c.ember}` }} />
          <div style={{ position: 'absolute', left: 0, right: 0, top: 46, textAlign: 'center', fontFamily: fonts.display, fontWeight: 700, fontSize: 70, color: c.ink }}>One plan, not five drafts</div>
        </div>
      </Rise>
    </AbsoluteFill>
  )
}

// ---------------------------------------------------------------- 2. intro
const Intro: React.FC = () => {
  const t = useT()
  const w = (p: string, n = 0) => wordAt('intro', p, n)
  const app = w("let's") - 0.25
  const a = (x: number) => x - app
  const pick = mid(B('picker', 'pick'))
  const window = B('board', 'window')
  return (
    <AbsoluteFill>
      <Rise at={0.05} until={app - 0.35} style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 34 }}>
        <Wordmark size={220} dot={fade(t, 0.5, 0.9)} />
        <Rise at={w('draft')}><div style={{ fontFamily: fonts.text, fontSize: 54, color: c.inkSoft }}>A draft board for the whole series.</div></Rise>
      </Rise>
      <At at={app}>
        <AppFrame
          layers={[{ src: S('picker'), at: 0 }, { src: S('board'), at: a(w('against')) }]}
          cam={[
            { at: 0, box: B('picker', 'dialog') },
            { at: a(w('official')), box: union(B('picker', 'filter'), B('picker', 'row')), zoom: 1.6 },
            { at: a(w('against')), box: [0, 0, 1440, 900] },
            { at: a(w('third')) - 0.3, box: union(B('board', 'title'), window), zoom: 1.35 },
          ]}
          cursor={[
            { at: 0.5, x: 760, y: 560 },
            { at: a(w('cloud9')) - 0.7, x: pick.x, y: pick.y, click: true },
          ]}
          cursorHide={a(w('against')) + 0.2}
          spots={[
            { box: B('picker', 'row'), from: a(w('official')) + 0.5, to: a(w('against')) - 0.2, dim: false },
            { box: B('board', 'title'), from: a(w('against')) + 0.6, to: a(w('third')) - 0.2, dim: false },
            { box: window, from: a(w('third')), to: 20, dim: false, label: 'Only games before 3 Oct 2026' },
          ]}
        />
      </At>
    </AbsoluteFill>
  )
}

// ---------------------------------------------------------------- 3. scouting
const Scout: React.FC = () => {
  const w = (p: string, n = 0) => wordAt('scout', p, n)
  const fp = B('scout', 'varusFP')
  return (
    <AbsoluteFill>
      <AppFrame
        enter={false}
        layers={[{ src: S('board'), at: 0 }, { src: S('scout'), at: w('drafting') + 0.5 }]}
        cam={[
          { at: 0, box: union(B('board', 'title'), B('board', 'window')), zoom: 1.35 },
          { at: w('counts'), box: union(B('board', 'window'), B('board', 'summary')), zoom: 2.2 },
          { at: w('drafting') - 0.2, box: B('scout', 'bansSecond'), zoom: 2.0 },
          { at: w('their'), box: B('scout', 'firstPick'), zoom: 2.0 },
          { at: w('every') - 0.2, box: union(B('scout', 'firstPick'), B('scout', 'fineFP')), zoom: 1.75 },
        ]}
        spots={[
          { box: B('board', 'summary'), from: w('89'), to: w('drafting'), dim: false },
          { box: B('scout', 'varusBan'), from: w('varus'), to: w('their') },
          { box: fp, from: w('varus', 1), to: w('every') - 0.3 },
          { box: [B('scout', 'varusBanBar')[0], fp[1], B('scout', 'varusBanBar')[2], fp[3]], from: w('count', 1), to: 30, dim: false, label: '8 of 41, with its 95% interval' },
          { box: B('scout', 'fineFP'), from: w('small'), to: 30, dim: false },
        ]}
      />
      <Chapter title="Scouting the opponent" at={0.2} until={w('counts') + 2} />
    </AbsoluteFill>
  )
}

// ---------------------------------------------------------------- 4. the burned list
const Burnlist: React.FC = () => {
  const w = (p: string, n = 0) => wordAt('burn', p, n)
  const btn = (shot: string, name: string) => mid(B(shot, name))
  const b1 = btn('board', 'show1'), b2 = btn('g1', 'next'), b3 = btn('g2', 'next')
  const strip: Box = [20, 74, 1000, 103]
  const pool = B('pool3', 'pool')
  return (
    <AbsoluteFill>
      <AppFrame
        enter={false}
        layers={[
          { src: S('board'), at: 0 }, { src: S('g1'), at: w('one') + 0.1 }, { src: S('g2'), at: w('two') + 0.1 },
          { src: S('g3'), at: w('three') + 0.1 }, { src: S('pool0'), at: w('pool') }, { src: S('pool3'), at: w('with') + 0.3 },
        ]}
        cam={[
          { at: 0, box: union(B('board', 'title'), B('board', 'window')), zoom: 1.35 },
          { at: 0.4, box: [0, 0, 1440, 900] },
          { at: w('burned') - 0.2, box: strip },
          { at: w('every'), box: pool, dur: 1.0 },
        ]}
        cursor={[
          { at: 0.9, x: 640, y: 640 },
          { at: w('game') - 0.5, x: b1.x, y: b1.y, click: true, dur: 0.6 },
          { at: w('game', 1) - 0.6, x: b2.x, y: b2.y, click: true, dur: 0.6 },
          { at: w('game', 2) - 0.6, x: b3.x, y: b3.y, click: true, dur: 0.6 },
        ]}
        cursorHide={w('three') + 0.5}
        spots={[
          { box: strip, from: w('burned'), to: w('every') - 0.2, dim: false, label: 'Burned' },
          { box: union(B('pool3', 'lucian'), B('pool3', 'yunara')), from: w('lucian'), to: w('16') - 0.2 },
          { box: B('pool3', 'head'), from: w('16'), to: 30, dim: false },
        ]}
      />
      <Chapter title="The series, game by game" at={0.2} until={w('game') + 1.5} />
    </AbsoluteFill>
  )
}

// ---------------------------------------------------------------- 5. planning games 4 and 5
const Plan: React.FC = () => {
  const w = (p: string, n = 0) => wordAt('plan', p, n)
  const bot = mid(B('plan0', 'bot4'))
  const g45 = union(B('plan0', 'g4'), B('plan0', 'g5'))
  return (
    <AbsoluteFill>
      <AppFrame
        layers={[
          { src: S('plan0'), at: 0 }, { src: S('plan_typing'), at: w('put') + 0.2 },
          { src: S('plan_ezreal'), at: w('lane') }, { src: S('plan_azir'), at: w('plan', 1) + 0.5 },
        ]}
        cam={[
          { at: 0, box: g45 },
          { at: w('flags') - 0.3, box: union(B('plan_ezreal', 'conflict'), B('plan_ezreal', 'bot4')) },
          { at: w('plan', 1) - 0.1, box: [20, 202, 682, 360] },
        ]}
        cursor={[{ at: 0.2, x: 560, y: 760 }, { at: 0.6, x: bot.x, y: bot.y, click: true, dur: 0.5 }]}
        cursorHide={w('lane')}
        spots={[
          { box: B('plan_ezreal', 'bot4'), from: w('lane'), to: w('plan', 1), dim: false },
          { box: B('plan_ezreal', 'conflict'), from: w('flags'), to: w('plan', 1) },
          { box: B('plan_azir', 'mid4'), from: w('azir') + 0.6, to: 30, dim: false },
          { box: B('plan_azir', 'mid5'), from: w('azir') + 0.6, to: 30, dim: false },
          { box: B('plan_azir', 'conflict5'), from: w('warns'), to: 30, dim: false },
        ]}
      />
      <Chapter title="Planning games 4 and 5" at={0.4} until={w('flags') - 0.5} />
    </AbsoluteFill>
  )
}

// ---------------------------------------------------------------- 6. between games
const Entry: React.FC = () => {
  const w = (p: string, n = 0) => wordAt('entry', p, n)
  const dialog: Box = [180, 30, 1080, 520]
  return (
    <AbsoluteFill>
      <AppFrame
        enter={false}
        layers={[{ src: S('g4_played'), at: 0 }, { src: S('draft0'), at: w('between') + 0.1 }, { src: S('draft_luc'), at: w('type', 1) + 0.5 }]}
        cam={[
          { at: 0, box: [20, 202, 682, 360] },
          { at: 0.2, box: B('g4_played', 'g4'), zoom: 1.4 },
          { at: w('between') - 0.2, box: dialog },
          { at: w('burned') - 0.3, box: union(B('draft_luc', 'input'), B('draft_luc', 'burned')) },
        ]}
        spots={[
          { box: B('g4_played', 'played'), from: w('real'), to: w('between') - 0.3, dim: false, label: 'Played' },
          { box: B('g4_played', 'plan'), from: w('our'), to: w('between') - 0.3, dim: false, label: 'Our plan' },
          { box: B('draft_luc', 'nomatch'), from: w('not'), to: 30, dim: false },
          { box: B('draft_luc', 'burned'), from: w('40'), to: 30, dim: false },
        ]}
      />
      <Chapter title="Between games" at={w('between')} until={w('twenty') + 1.5} />
    </AbsoluteFill>
  )
}

// ---------------------------------------------------------------- 7. rules and files
const Rules: React.FC = () => {
  const t = useT()
  const w = (p: string, n = 0) => wordAt('rules', p, n)
  const exp = mid(B('exported', 'export'))
  const engine = w('one')
  const outs: [string, number][] = [['the board', w('board')], ['the search', w('search')], ['every warning', w('every')]]
  return (
    <AbsoluteFill>
      <AppFrame
        layers={[{ src: S('rules'), at: 0 }, { src: S('exported'), at: w('exports') }]}
        cam={[
          { at: 0, box: B('rules', 'form') },
          { at: 0.6, box: union(B('rules', 'format'), B('rules', 'last')), zoom: 2.2 },
          { at: w('and', 2) - 0.5, box: [0, 0, 1440, 900] },
          { at: w('file') - 0.2, box: union(B('exported', 'notice'), B('exported', 'export')), zoom: 1.3 },
        ]}
        cursor={[{ at: w('and', 2) - 0.2, x: 1000, y: 500 }, { at: w('exports') - 0.75, x: exp.x, y: exp.y, click: true, dur: 0.6 }]}
        spots={[
          { box: B('rules', 'hard'), from: w('hard'), to: w('soft') - 0.1, dim: false },
          { box: B('rules', 'soft'), from: w('soft'), to: w('standard') - 0.1, dim: false },
          { box: B('rules', 'standard'), from: w('standard'), to: w('option') - 0.1, dim: false },
          { box: B('rules', 'last'), from: w('option'), to: engine - 0.2, dim: false },
          { box: B('exported', 'notice'), from: w('file'), to: 30, dim: false },
        ]}
      />
      {/* One rules engine behind the board, the search and the warnings */}
      <div style={{ position: 'absolute', inset: 0, background: `rgba(233,237,242,${0.9 * fade(t, engine - 0.2, engine + 0.3) * (1 - fade(t, w('and', 2) - 0.6, w('and', 2) - 0.2))})` }} />
      <Rise at={engine} until={w('and', 2) - 0.6} style={{ position: 'absolute', left: 260, right: 260, top: 300, display: 'flex', alignItems: 'center', gap: 60 }}>
        <div style={{ padding: '34px 44px', background: c.ink, color: c.sheet, borderRadius: 10, fontFamily: fonts.display, fontWeight: 700, fontSize: 64, whiteSpace: 'nowrap' }}>
          One rules engine<span style={{ display: 'inline-block', width: 22, height: 22, borderRadius: 99, background: c.ember, marginLeft: 14, verticalAlign: 'super' }} />
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          {outs.map(([label, at]) => (
            <div key={label} style={{ opacity: fade(t, at, at + 0.4), translate: `${(1 - fade(t, at, at + 0.5)) * -30}px 0`, display: 'flex', alignItems: 'center', gap: 22 }}>
              <div style={{ width: 70, height: 6, background: c.ember, borderRadius: 3 }} />
              <div style={{ padding: '14px 28px', background: c.sheet, border: `2px solid ${c.ink}`, borderRadius: 8, fontFamily: fonts.display, fontWeight: 600, fontSize: 50, color: c.ink }}>{label}</div>
            </div>
          ))}
        </div>
      </Rise>
      <Chapter title="Rules you can switch" at={0.3} until={w('hard') + 1.2} />
    </AbsoluteFill>
  )
}

// ---------------------------------------------------------------- 8. built with JetBrains
const Stat: React.FC<{ value: string; label: string; at: number }> = ({ value, label, at }) => (
  <Rise at={at} style={{ padding: '22px 34px', background: c.sheet, border: `2px solid ${c.ink}`, borderRadius: 10, boxShadow: '0 20px 50px rgba(24,32,43,.35)', minWidth: 300 }}>
    <div style={{ fontFamily: fonts.display, fontWeight: 700, fontSize: 96, color: c.ink, lineHeight: 1 }}>{value}</div>
    <div style={{ fontFamily: fonts.text, fontSize: 32, color: c.inkSoft, marginTop: 8 }}>{label}</div>
  </Rise>
)

const Built: React.FC = () => {
  const w = (p: string, n = 0) => wordAt('built', p, n)
  return (
    <AbsoluteFill>
      <StillFrame src="captures/2026-12-14-run-configurations-serve.jpg" at={0} until={w('jetbrains') - 0.2} />
      <StillFrame src="captures/2026-12-15-air-18-summary-end.jpg" at={w('jetbrains') - 0.2} />
      <div style={{ position: 'absolute', left: 0, right: 0, top: 560, display: 'flex', justifyContent: 'center', gap: 36 }}>
        <Stat value="18" label="sessions in JetBrains Air" at={w('18')} />
        <Stat value="42" label="commits by the agent" at={w('42')} />
        <Stat value="307" label="tests, run at each review" at={w('test')} />
      </div>
      <Chapter title="Built in PyCharm" at={0.2} until={w('jetbrains') + 1.5} />
    </AbsoluteFill>
  )
}

// ---------------------------------------------------------------- 9. close
const Outro: React.FC = () => {
  const t = useT()
  const w = (p: string, n = 0) => wordAt('outro', p, n)
  return (
    <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: 40 }}>
      <Rise at={0.1}><Wordmark size={240} dot={fade(t, 0.5, 0.9)} /></Rise>
      <Rise at={w('plan')}><div style={{ fontFamily: fonts.display, fontWeight: 600, fontSize: 64, color: c.ink }}>Plan the whole series, not just the next game.</div></Rise>
      <Rise at={w('game') + 0.6} style={{ textAlign: 'center' }}>
        <div style={{ fontFamily: fonts.text, fontWeight: 600, fontSize: 40, color: c.ink }}>github.com/duongnq2798/burnlist</div>
        <div style={{ fontFamily: fonts.text, fontSize: 28, color: c.inkSoft, marginTop: 18 }}>Match data: GRID. League of Legends is a trademark of Riot Games, Inc.</div>
      </Rise>
    </AbsoluteFill>
  )
}

// ---------------------------------------------------------------- timeline
const SCENES: Record<string, { C: React.FC; captions: boolean }> = {
  hook: { C: Hook, captions: true },
  intro: { C: Intro, captions: true },
  scout: { C: Scout, captions: true },
  burn: { C: Burnlist, captions: true },
  plan: { C: Plan, captions: true },
  entry: { C: Entry, captions: true },
  rules: { C: Rules, captions: true },
  built: { C: Built, captions: true },
  outro: { C: Outro, captions: false },
}

const Music: React.FC = () => {
  const { fps, durationInFrames } = useVideoConfig()
  const spans = timeline.scenes.map((s) => [s.from + s.voFrom, s.from + s.voFrom + s.voSeconds * fps])
  return (
    <Audio
      src={staticFile('audio/music.mp3')}
      volume={(f) => {
        const d = Math.min(...spans.map(([a, b]) => (f < a ? a - f : f > b ? f - b : 0)))
        const duck = interpolate(d, [0, 0.5 * fps], [0.11, 0.3], { extrapolateRight: 'clamp' })
        const fin = interpolate(f, [0, 1.2 * fps], [0, 1], { extrapolateRight: 'clamp' })
        const fout = interpolate(f, [durationInFrames - 3.5 * fps, durationInFrames - 0.2 * fps], [1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })
        return duck * fin * fout
      }}
    />
  )
}

export const Demo: React.FC = () => (
  <AbsoluteFill style={{ backgroundColor: c.paper }}>
    <Backdrop />
    {timeline.scenes.map((s) => {
      const { C, captions } = SCENES[s.id]
      return (
        <Sequence key={s.id} name={s.id} from={s.from} durationInFrames={s.durationInFrames}>
          <C />
          <Sequence from={s.voFrom} layout="none"><Audio src={staticFile(s.vo)} /></Sequence>
          {captions && <Captions sceneId={s.id} lead={L} />}
        </Sequence>
      )
    })}
    <Music />
  </AbsoluteFill>
)
