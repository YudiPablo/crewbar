import { expect, test } from 'claude-code/testing'

import { colorsOf, poseOf } from './clawd.ts'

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
