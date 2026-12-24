import { expect, test } from 'claude-code/testing'

import { INK, PALETTES, colorsOf, poseOf, stripSvg } from './clawd.ts'

// WCAG contrast ratio of a #rrggbb colour against another.
const luminance = (hex: string): number => {
  const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255)
  const lin = (c: number) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)
  return 0.2126 * lin(r!) + 0.7152 * lin(g!) + 0.0722 * lin(b!)
}
const contrast = (a: string, b: string): number => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number]
  return (hi + 0.05) / (lo + 0.05)
}

test('every light-mode colour keeps its contrast on white', () => {
  for (const { light } of Object.values(PALETTES)) expect(contrast(light[0], '#ffffff')).toBeGreaterThanOrEqual(3)
  expect(contrast(INK.light.text, '#ffffff')).toBeGreaterThanOrEqual(4.5)
  for (const ink of [INK.light.e, INK.light.mg, INK.light.sp, INK.light.alert]) {
    expect(contrast(ink, '#ffffff')).toBeGreaterThanOrEqual(3)
  }
})

test('the light palette is the default and the dark one sits behind prefers-color-scheme', () => {
  const { source } = stripSvg([{ variant: 'alert', model: 'claude-opus-5', seed: 's', label: 'x' }], 200, 0)
  const [light, dark] = source.split('@media (prefers-color-scheme:dark)')
  expect(light).toContain(`.b-purple{fill:${PALETTES.purple.light[0]}}`)
  expect(light).toContain(`.alert{fill:${INK.light.alert}}`)
  expect(dark).toContain(`.b-purple{fill:${PALETTES.purple.dark[0]}}`)
  expect(dark).toContain(`.alert{fill:${INK.dark.alert}}`)
})

test('only Haiku is orange; any other or unknown model is gray', () => {
  expect(colorsOf('claude-haiku-5-5')[0]).toBe('#d97757')
  expect(colorsOf('')[0]).toBe('#8a8a85')
  expect(colorsOf('some-other-model')[0]).toBe('#8a8a85')
})

test('plan and to-do poses match whole tool names only', () => {
  expect(poseOf('ExitPlanMode', '')).toBe('sparkle')
  expect(poseOf('TodoWrite', '')).toBe('sparkle')
  expect(poseOf('Explanation', '')).toBe('look')
})
