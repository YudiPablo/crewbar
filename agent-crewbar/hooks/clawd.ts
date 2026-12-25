import { PROPS, SPRITES } from './sprites.ts'

export const VARIANTS = ['look', 'sparkle', 'alert', 'squint', 'mug'] as const
export type Variant = (typeof VARIANTS)[number]

// One body colour per model family, each with its own dark-mode and light-mode values. Light values are darker,
// so the body keeps at least 3:1 contrast on a white background; dark values are the original palette.
export const PALETTES = {
  purple: { dark: ['#8b6fd6', '#7358bd'], light: ['#6d4fc2', '#5a3fa6'] },
  yellow: { dark: ['#e8b93c', '#cf9f24'], light: ['#b07d10', '#93640b'] },
  orange: { dark: ['#d97757', '#c26a4f'], light: ['#c2502a', '#a4411f'] },
  gray: { dark: ['#8a8a85', '#6f6e69'], light: ['#6f6e69', '#5a5954'] },
} as const
export type Palette = keyof typeof PALETTES

// Purple for Opus and Fable, yellow for Sonnet, orange for Haiku; any other or unknown model is neutral gray.
export const paletteOf = (model: string): Palette => {
  if (/opus|fable/i.test(model)) return 'purple'
  if (/sonnet/i.test(model)) return 'yellow'
  if (/haiku/i.test(model)) return 'orange'
  return 'gray'
}

// The dark-mode body and shade of a model.
export const colorsOf = (model: string): [string, string] => [...PALETTES[paletteOf(model)].dark]

// Everything that is not a body: eyes, the mug, the stars, the "!", the text and the card border, per mode.
// The mode follows the system's prefers-color-scheme; the sprites reach these colours through classes.
export const INK = {
  light: { k: '#7d7b74', text: '#3f3e3a', e: '#1f1e1b', mg: '#7d7b74', mh: '#ffffff', sp: '#0969da', alert: '#c2410c' },
  dark: { k: '#8f8d86', text: '#d6d4cc', e: '#000000', mg: '#b0aea5', mh: '#ffffff', sp: '#0091ff', alert: '#ffffff' },
} as const

// The class rules for one mode: the border, the text, each body and each ink.
const rules = (mode: 'light' | 'dark'): string => {
  const ink = INK[mode]
  const bodies = (Object.keys(PALETTES) as Palette[]).map(name => `.b-${name}{fill:${PALETTES[name][mode][0]}}`).join('')
  return `${bodies}.e{fill:${ink.e}}.mg{fill:${ink.mg}}.mh{fill:${ink.mh}}.sp{fill:${ink.sp}}.alert{fill:${ink.alert}}`
}

// Recolours a sprite's fill by replacing the literal colour attribute with a class.
const paint = (s: string, from: string, cls: string): string => s.replaceAll(`fill="${from}"`, `class="${cls}"`)

// Coffee is for code only: an edit or a write of a source file.
export const CODE = /\.(tsx?|jsx?|mjs|cjs|py|ipynb|java|kt|c|h|cc|cpp|hpp|cs|go|rs|rb|php|swift|dart|lua|r|scala|sh|bash|ps1|bat|sql|html?|css|scss|sass|less|vue|svelte|ino)$/i
export const EDITS = /^(Edit|Write|NotebookEdit|MultiEdit)$/

export const pathOf = (input: object): string => {
  const { file_path, notebook_path } = input as { file_path?: unknown; notebook_path?: unknown }
  return String(file_path ?? notebook_path ?? '')
}

// The pose follows what the agent is doing, never its colour. Tool names are matched whole, so "Explanation" is not a plan.
export const poseOf = (tool: string, path: string): Variant => {
  if (EDITS.test(tool)) return CODE.test(path) ? 'mug' : 'look'
  if (/^(enter|exit)planmode$|^todo(write|read)?$|^task(create|update)$/i.test(tool)) return 'sparkle'
  if (tool === 'AskUserQuestion') return 'alert'
  return 'look'
}

type Frame = keyof typeof SPRITES

const random = (seed: string) => {
  let h = 2166136261
  for (const ch of seed) h = Math.imul(h ^ ch.charCodeAt(0), 16777619)
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507) + 0x6d2b79f5
    return ((h >>> 0) % 10000) / 10000
  }
}

// A loop that opens looking forward, then blinks and glances at random moments.
const timeline = (variant: Variant, seed: string): [Frame, number][] => {
  const next = random(seed)
  // Squint has its own eyes; the other poses share the plain body. Coffee keeps looking ahead.
  const base = variant === 'squint' ? 'squint' : 'front'
  const aside = (side: 'Left' | 'Right') =>
    variant === 'mug' ? base : variant === 'squint' ? variant + side : side.toLowerCase()
  const steps: [Frame, number][] = [[base as Frame, 2]]
  for (let i = 0; i < 14; i++) {
    const roll = next()
    const pose = (roll < 0.22 ? aside('Left') : roll < 0.44 ? aside('Right') : base) as Frame
    steps.push([pose, 0.9 + next() * 2.2])
    if (next() < 0.7) {
      steps.push([`${pose}Blink` as Frame, 0.14], [pose, 0.25 + next()])
      if (next() < 0.2) steps.push([`${pose}Blink` as Frame, 0.12], [pose, 0.4])
    }
  }
  return steps
}

export type StripCard = { variant: Variant; model: string; seed: string; label: string }

const HEIGHT = 28
const SPEED = 22.5
// One clawd cell, in CSS px.
const CELL = 1.12
const PIXEL = 0.8
const PAD = 12
// Cards sit as far apart as their text sits from their edge.
const GAP = PAD

// Approximate width at 9.1px; textLength then holds the text to exactly this.
const textWidth = (s: string) =>
  Math.round([...s].reduce((w, ch) => w + (/[ijlI.,:;'!|]/.test(ch) ? 3.5 : /[ frt()]/.test(ch) ? 4.5 : /[mwMW…]/.test(ch) ? 10.5 : /[A-ZÀ-Ú]/.test(ch) ? 8.5 : 7), 0) * 0.7)

const xml = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

// An ANSI escape sequence goes whole; then the controls and noncharacters XML 1.0 forbids, and lone surrogates.
const UNSAFE =
  /\u001b\[[0-?]*[ -/]*[@-~]|[\u0000-\u001f\u007f-\u009f\ufffe\uffff]|[\ud800-\udbff](?![\udc00-\udfff])|(?<![\ud800-\udbff])[\udc00-\udfff]/g

// Text with the control characters and broken surrogates taken out, for any SVG or alt text.
export const clean = (s: string): string => s.replace(UNSAFE, '')

// Keeps at most `max` code points, the last one an ellipsis, so no surrogate pair is cut.
const cut = (s: string, max: number): string => {
  const chars = [...s]
  return chars.length > max ? chars.slice(0, max - 1).join('') + '…' : s
}

// One looping step animation: each value holds from its time, in seconds.
const loop = (name: 'opacity' | 'transform', frames: [number, string][], seconds: number) =>
  `<animate${name === 'transform' ? 'Transform attributeName="transform" type="translate"' : ' attributeName="opacity"'} calcMode="discrete" values="${frames.map(f => f[1]).join(';')}" keyTimes="${frames.map(f => (f[0] / seconds).toFixed(4)).join(';')}" dur="${seconds}s" repeatCount="indefinite"/>`

// The prop's own movement, on the same pixel grid as the body.
const propsOf = (variant: Variant): string[] => {
  // Stars pop up one after another, smallest to largest; then all go and it starts over.
  if (variant === 'sparkle') {
    return PROPS.sparkle.map(
      (star, i) => `<g transform="translate(0 1)" opacity="0">${paint(star, '#0091ff', 'sp')}${loop('opacity', [[0, '0'], [0.35 * (i + 1), '1']], 2.4)}</g>`,
    )
  }
  // The dot first, then the bar.
  if (variant === 'alert') {
    return PROPS.alert.map(
      (part, i) => `<g opacity="0">${paint(part, '#fff', 'alert')}${loop('opacity', [[0, '0'], [0.25 + 0.4 * i, '1']], 2)}</g>`,
    )
  }
  // A sip: the mug comes two cells in, stays, and goes back.
  if (variant === 'mug') {
    const sip: [number, string][] = [[0, '0 0'], [1.6, '-1 0'], [1.75, '-2 -1'], [2.75, '-1 0'], [2.9, '0 0']]
    const mug = paint(paint(paint(PROPS.mug[0], '#b0aea5', 'mg'), '#000', 'e'), '#fff', 'mh')
    return [`<g>${mug}${loop('transform', sip, 4)}</g>`]
  }
  return []
}

// The animated frames of one card, registering each frame it uses in symbols.
const layersOf = (card: StripCard, symbols: Map<string, string>) => {
    const steps = timeline(card.variant, card.seed)
    const total = steps.reduce((sum, [, t]) => sum + t, 0)
    let at = 0
    const starts = steps.map(([, t]) => {
      const start = (at / total).toFixed(4)
      at += t
      return start
    })
    const palette = paletteOf(card.model)
    const layers = [...new Set(steps.map(([f]) => f))].map(frame => {
      const id = `${frame}-${palette}`
      symbols.set(id, `<g id="${id}">${paint(paint(SPRITES[frame], '#000', 'e'), '{B}', `b-${palette}`)}</g>`)
      const values = steps.map(([f]) => (f === frame ? 1 : 0)).join(';')
      return `<use href="#${id}" opacity="${frame === steps[0]![0] ? 1 : 0}"><animate attributeName="opacity" calcMode="discrete" values="${values}" keyTimes="${starts.join(';')}" dur="${total.toFixed(2)}s" repeatCount="indefinite"/></use>`
    })

  return [...layers, ...propsOf(card.variant)]
}

// One row of cards as a single picture. Frames are defined once and reused;
// when the row is wider than the prompt it loops sideways.
export const stripSvg = (cards: readonly StripCard[], width: number, nowMs: number) => {
  const symbols = new Map<string, string>()
  // Each card at its natural size: exactly PAD from edge to clawd and from text to edge.
  const sized = cards.map(card => {
    const label = cut(clean(card.label), 30)
    const textX = PAD + 16 * CELL + PAD
    const estimate = textWidth(label)
    const w = Math.ceil((textX + estimate + PAD) / PIXEL) * PIXEL
    return { card, label, textX, w, length: +(w - textX - PAD).toFixed(1) }
  })
  const isRolling = sized.reduce((sum, c) => sum + c.w + GAP, -GAP) > width
  // When they all fit they share the whole width, each with its content centred.
  const share = Math.floor((width - GAP * (cards.length - 1)) / cards.length / PIXEL) * PIXEL

  let x = 0
  const drawn = sized.map(({ card, label, textX, w: natural, length }) => {
    const layers = layersOf(card, symbols)
    const w = isRolling ? natural : Math.max(natural, share)
    const inset = Math.round((w - natural) / 2 / PIXEL) * PIXEL
    const out = `<g transform="translate(${x} 0)"><rect class="k" x=".5" y=".5" width="${w - 1}" height="${HEIGHT - 1}" rx="7"/><g transform="translate(${inset} 0)"><g transform="translate(${PAD} 1.68) scale(${CELL})" shape-rendering="crispEdges">${layers.join('')}</g><text x="${textX}" y="${HEIGHT / 2}" dominant-baseline="central" textLength="${length}" lengthAdjust="spacing">${xml(label)}</text></g></g>`
    x += w + GAP
    return out
  })
  const seconds = x / SPEED
  // The row moves one whole screen pixel at a time, so no cell is ever resampled.
  const steps = Math.round(x / PIXEL)
  const row = drawn.join('')
  const rolling = isRolling
    ? `<g class="r">${row}<g transform="translate(${x} 0)">${row}</g></g>`
    : row

  return {
    isRolling,
    source: `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${HEIGHT}" viewBox="0 0 ${width} ${HEIGHT}"><style>@keyframes r{to{transform:translateX(-${x}px)}}.r{animation:r ${seconds.toFixed(2)}s steps(${steps}) infinite;animation-delay:-${((nowMs / 1000) % seconds).toFixed(2)}s}.k{fill:none;stroke:${INK.light.k}}text{font:9.1px system-ui,sans-serif;fill:${INK.light.text}}${rules('light')}@media (prefers-color-scheme:dark){.k{stroke:${INK.dark.k}}text{fill:${INK.dark.text}}${rules('dark')}}</style><defs>${[...symbols.values()].join('')}</defs>${rolling}</svg>`,
  }
}
