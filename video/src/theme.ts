// The app's own tokens (web/src/styles.css), so the video and the product read as one thing: cool paper, ink,
// the two side colours, and the ember that marks a burned champion. Bahnschrift and Segoe UI are the fonts the
// app itself asks for on Windows, where the video is rendered.
export const fonts = {
  display: '"Bahnschrift", "DIN Alternate", "Arial Narrow", sans-serif',
  text: '"Segoe UI", system-ui, Arial, sans-serif',
}

export const c = {
  paper: '#e9edf2',
  sheet: '#f7f9fb',
  ink: '#18202b',
  inkSoft: '#4c5868',
  rule: '#c9d1db',
  blue: '#2f5fd0',
  red: '#c8323c',
  ember: '#e2701b',
  emberSoft: 'rgba(226, 112, 27, .14)',
  ash: '#8f99a6',
}

export const ease = [0.16, 1, 0.3, 1] as const
export const easeInOut = [0.65, 0, 0.35, 1] as const
