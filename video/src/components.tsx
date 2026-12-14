import React from 'react'
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame, useVideoConfig } from 'remotion'
import { Box, CamKey, camAt, project, scene, VH, VW } from './lib'
import { c, ease, fonts } from './theme'

export const FW = 1600
export const FH = (FW * VH) / VW
export const FX = (1920 - FW) / 2
export const FY = 22

const ez = Easing.bezier(...ease)
export const fade = (t: number, a: number, b: number) =>
  interpolate(t, [a, b], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: ez })

/** Seconds since the scene started (scene components are mounted inside a Sequence). */
export const useT = () => {
  const frame = useCurrentFrame()
  const { fps } = useVideoConfig()
  return frame / fps
}

/** Cool paper with a faint ruled grid, like the coach's draft sheet the app is modelled on. */
export const Backdrop: React.FC = () => (
  <AbsoluteFill style={{
    backgroundColor: c.paper,
    backgroundImage: `linear-gradient(${c.rule}55 1px, transparent 1px), linear-gradient(90deg, ${c.rule}55 1px, transparent 1px)`,
    backgroundSize: '48px 48px',
  }} />
)

export type Layer = { src: string; at: number }
export type CursorKey = { at: number; x: number; y: number; click?: boolean; dur?: number }
export type Spot = { box: Box; from: number; to: number; dim?: boolean; label?: string }

/** One capture of the real app in a window frame, with a camera, a cursor and highlights. */
export const AppFrame: React.FC<{
  layers: Layer[]; cam: CamKey[]; cursor?: CursorKey[]; spots?: Spot[]; enter?: boolean; exitAt?: number; cursorHide?: number
}> = ({ layers, cam, cursor = [], spots = [], enter = true, exitAt, cursorHide }) => {
  const t = useT()
  const k = camAt(cam, t)
  const s = (FW / VW) * k.z
  const tx = -(k.cx - VW / 2 / k.z)
  const ty = -(k.cy - VH / 2 / k.z)
  const inP = enter ? fade(t, 0, 0.55) : 1
  const outP = exitAt === undefined ? 0 : fade(t, exitAt, exitAt + 0.4)
  return (
    <AbsoluteFill>
      <div style={{
        position: 'absolute', left: FX, top: FY, width: FW, height: FH, borderRadius: 10, overflow: 'hidden',
        border: `2px solid ${c.ink}`, boxShadow: '0 30px 80px rgba(24,32,43,.22), 0 2px 0 rgba(24,32,43,.08)',
        opacity: inP * (1 - outP), scale: String(0.97 + 0.03 * inP), background: c.paper,
      }}>
        <div style={{ position: 'absolute', left: 0, top: 0, width: VW, height: VH, transformOrigin: '0 0', transform: `scale(${s}) translate(${tx}px, ${ty}px)` }}>
          {layers.map((l, i) => {
            const next = layers[i + 1]
            const o = i === 0 ? 1 : fade(t, l.at, l.at + 0.3)
            const gone = next && t >= next.at + 0.3
            if (gone || (i > 0 && t < l.at)) return null
            return <Img key={l.src + i} src={staticFile(l.src)} style={{ position: 'absolute', inset: 0, width: VW, height: VH, opacity: o }} />
          })}
        </div>
        {spots.map((sp, i) => <Spotlight key={i} spot={sp} cam={k} t={t} />)}
        {cursor.length > 0 && <Cursor keys={cursor} cam={k} t={t} hide={cursorHide} />}
      </div>
    </AbsoluteFill>
  )
}

const Spotlight: React.FC<{ spot: Spot; cam: ReturnType<typeof camAt>; t: number }> = ({ spot, cam, t }) => {
  const o = fade(t, spot.from, spot.from + 0.35) * (1 - fade(t, spot.to, spot.to + 0.35))
  if (o <= 0) return null
  const a = project(cam, FW, spot.box[0] - 5, spot.box[1] - 5)
  const w = (spot.box[2] + 10) * a.s
  const h = (spot.box[3] + 10) * a.s
  return (
    <div style={{
      position: 'absolute', left: a.x, top: a.y, width: w, height: h, borderRadius: 8, opacity: o,
      border: `3px solid ${c.ember}`, boxShadow: `${spot.dim === false ? '' : '0 0 0 4000px rgba(24,32,43,.38),'} 0 0 24px rgba(226,112,27,.35)`,
    }}>
      {spot.label && (
        <div style={{
          position: 'absolute', ...(a.x + w > FW * 0.62 ? { right: -3 } : { left: -3 }), top: -50, padding: '6px 14px', borderRadius: 6, background: c.ember, color: '#fff',
          fontFamily: fonts.display, fontWeight: 600, fontSize: 26, whiteSpace: 'nowrap',
        }}>{spot.label}</div>
      )}
    </div>
  )
}

const Cursor: React.FC<{ keys: CursorKey[]; cam: ReturnType<typeof camAt>; t: number; hide?: number }> = ({ keys, cam, t, hide }) => {
  let x = keys[0].x, y = keys[0].y
  let clickT = -10
  for (const k of keys.slice(1)) {
    if (t < k.at) break
    const p = interpolate(t, [k.at, k.at + (k.dur ?? 0.7)], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.bezier(0.45, 0, 0.2, 1) })
    x += (k.x - x) * p
    y += (k.y - y) * p
    if (k.click) clickT = k.at + (k.dur ?? 0.7)
  }
  const p = project(cam, FW, x, y)
  const since = t - clickT
  const ring = since >= 0 && since < 0.6 ? since / 0.6 : -1
  const press = since >= 0 && since < 0.18 ? 0.86 : 1
  const o = fade(t, keys[0].at, keys[0].at + 0.3) * (hide === undefined ? 1 : 1 - fade(t, hide, hide + 0.3))
  return (
    <>
      {ring >= 0 && (
        <div style={{
          position: 'absolute', left: p.x - 34, top: p.y - 34, width: 68, height: 68, borderRadius: 999,
          border: `3px solid ${c.ember}`, opacity: 1 - ring, scale: String(0.4 + ring * 0.9),
        }} />
      )}
      <svg width={36} height={36} viewBox="0 0 24 24" style={{ position: 'absolute', left: p.x - 4, top: p.y - 3, opacity: o, scale: String(press), transformOrigin: '4px 3px', filter: 'drop-shadow(0 3px 5px rgba(24,32,43,.35))' }}>
        <path d="M4 2 L4 19 L8.6 14.8 L11.6 21.4 L14.6 20 L11.7 13.6 L18 13.4 Z" fill={c.ink} stroke="#fff" strokeWidth={1.4} strokeLinejoin="round" />
      </svg>
    </>
  )
}

/** A still that is not an app capture (a PyCharm screenshot), fitted into the same window frame. */
export const StillFrame: React.FC<{ src: string; at: number; until?: number }> = ({ src, at, until }) => {
  const t = useT()
  const o = fade(t, at, at + 0.5) * (until === undefined ? 1 : 1 - fade(t, until, until + 0.4))
  if (o <= 0) return null
  const z = 1 + 0.04 * fade(t, at, at + 8)
  return (
    <div style={{
      position: 'absolute', left: FX, top: FY, width: FW, height: FH, borderRadius: 10, overflow: 'hidden', opacity: o,
      border: `2px solid ${c.ink}`, background: '#1e1f22', boxShadow: '0 30px 80px rgba(24,32,43,.22)',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
    }}>
      <Img src={staticFile(src)} style={{ width: '100%', height: '100%', objectFit: 'contain', scale: String(z) }} />
    </div>
  )
}

/** Chapter tag: which part of a coach's series this moment is. */
export const Chapter: React.FC<{ title: string; at?: number; until?: number }> = ({ title, at = 0.15, until }) => {
  const t = useT()
  const o = fade(t, at, at + 0.5) * (until === undefined ? 1 : 1 - fade(t, until, until + 0.4))
  return (
    <div style={{
      position: 'absolute', left: FX + 28, top: FY + 24, opacity: o, translate: `${(1 - o) * -16}px 0`,
      display: 'flex', alignItems: 'center', gap: 14, padding: '10px 22px 10px 16px', borderRadius: 8,
      background: c.ink, boxShadow: '0 16px 40px rgba(24,32,43,.3)',
    }}>
      <div style={{ width: 14, height: 14, borderRadius: 99, background: c.ember }} />
      <div style={{ fontFamily: fonts.display, fontWeight: 600, fontSize: 36, color: c.sheet, lineHeight: 1.1 }}>{title}</div>
    </div>
  )
}

/** Captions from the voice's word timings: one short line at a time, the spoken word in full ink. */
export const Captions: React.FC<{ sceneId: string; lead: number }> = ({ sceneId, lead }) => {
  const t = useT() - lead
  const words = scene(sceneId).words
  const lines: (typeof words)[] = []
  let cur: typeof words = []
  for (const w of words) {
    cur.push(w)
    const len = cur.map((x) => x.w).join(' ').length
    if (/[.?!:]$/.test(w.w) || len > 46 || (/,$/.test(w.w) && len > 26)) { lines.push(cur); cur = [] }
  }
  if (cur.length) lines.push(cur)
  const line = lines.find((l, i) => t < (lines[i + 1]?.[0].s ?? l[l.length - 1].e + 0.6) && t >= l[0].s - 0.15)
  if (!line) return null
  return (
    <div style={{ position: 'absolute', left: 0, right: 0, bottom: 30, display: 'flex', justifyContent: 'center', pointerEvents: 'none' }}>
      <div style={{
        maxWidth: 1500, padding: '10px 26px', borderRadius: 8, background: 'rgba(24,32,43,.92)',
        fontFamily: fonts.text, fontWeight: 600, fontSize: 38, lineHeight: 1.3, color: '#8f99a6', textAlign: 'center',
      }}>
        {line.map((w, i) => (
          <span key={i} style={{ color: t >= w.s - 0.05 ? c.sheet : '#8f99a6' }}>{w.w}{i < line.length - 1 ? ' ' : ''}</span>
        ))}
      </div>
    </div>
  )
}

/** The app's mark: the name in the display face with the ember dot (web/src/styles.css, .brand::after). */
export const Wordmark: React.FC<{ size?: number; dot?: number }> = ({ size = 160, dot = 1 }) => (
  <div style={{ display: 'inline-flex', alignItems: 'flex-start', fontFamily: fonts.display, fontWeight: 700, fontSize: size, letterSpacing: '-0.01em', color: c.ink, lineHeight: 1, fontStretch: 'condensed' }}>
    Burnlist
    <span style={{ display: 'inline-block', width: size * 0.42 * 0.7, height: size * 0.42 * 0.7, marginLeft: size * 0.06, marginTop: size * 0.02, borderRadius: 999, background: c.ember, scale: String(dot) }} />
  </div>
)
