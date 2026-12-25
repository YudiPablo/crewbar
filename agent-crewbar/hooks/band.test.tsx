import { expect, test } from 'claude-code/testing'

const BAND = {
  plugin: 'agent-crewbar',
  component: 'AbovePrompt',
  props: { hasSurvey: false, bodyColumns: 80 },
} as const

test('the bar shows for any card, the main agent alone included', async ($, on) => {
  on('ui.render', ($, e) => {
    const { Box } = $.ui.resolve(e)
    return <Box />
  })
  on('tool.call', () => ({ result: {} }))
  on('clock.now', () => ({ value: 1000 }))
  await $.tool.call({ tool: 'Bash', command: 'ls' })

  const alone = await $.ui.mount({ ...BAND, surface: 'desktop' } as never)
  expect(await alone.find({ type: 'Svg' })).toBeDefined()
  await alone.unmount()
  await $.tool.call({ tool: 'Bash', command: 'ls', agentId: 'a1' } as never)

  const terminal = await $.ui.mount({ ...BAND, surface: 'terminal' } as never)
  expect((await terminal.find({ type: 'Text', text: /Running/ }))?.text).toContain('Running command')
  await terminal.unmount()

  const desktop = await $.ui.mount({ ...BAND, surface: 'desktop' } as never)
  expect(await desktop.find({ type: 'Svg' })).toBeDefined()
  await desktop.unmount()
})

test('the bar stays hidden while a survey holds the band', async ($, on) => {
  on('ui.render', ($, e) => {
    const { Box } = $.ui.resolve(e)
    return <Box />
  })
  on('tool.call', () => ({ result: {} }))
  on('clock.now', () => ({ value: 1000 }))
  await $.tool.call({ tool: 'Bash', command: 'ls' })

  const survey = await $.ui.mount({ ...BAND, props: { ...BAND.props, hasSurvey: true }, surface: 'desktop' } as never)
  expect(await survey.find({ type: 'Svg' })).toBeUndefined()
  await survey.unmount()
})

test('coffee shows for code files only', async ($, on) => {
  on('tool.call', () => ({ result: {} }))
  on('clock.now', () => ({ value: 1000 }))
  const source = async (file_path: string) => {
    await $.tool.call({ tool: 'Edit', file_path, old_string: 'a', new_string: 'b', agentId: 'a1' } as never)
    await $.tool.call({ tool: 'Read', file_path, agentId: 'a2' } as never)
    const ui = await $.ui.mount({ ...BAND, surface: 'desktop' } as never)
    const svg = await ui.find({ type: 'Svg' })
    await ui.unmount()
    return JSON.stringify(svg)
  }

  // The mug is the only piece that moves by translation inside a standing row.
  expect(await source('/x/app.ts')).toContain('animateTransform')
  expect(await source('/x/notes.md')).not.toContain('animateTransform')
})

test('a label keeps no control characters and cuts no surrogate pair', async ($, on) => {
  on('tool.call', () => ({ result: {} }))
  on('clock.now', () => ({ value: 1000 }))
  // ANSI escape, NUL, then letters and emoji past the 30-character cut.
  await $.tool.call({ tool: 'Bash', command: 'ls' })
  const tool = '\u001b[31m\u0000' + 'T'.repeat(18) + '🙂'.repeat(12)
  await $.tool.call({ tool, command: 'ls', agentId: 'a1' } as never)
  const ui = await $.ui.mount({ ...BAND, surface: 'desktop' } as never)
  const svg = JSON.stringify(await ui.find({ type: 'Svg' }))
  await ui.unmount()

  expect(svg).not.toContain('[31m')
  expect(svg).not.toContain('\\u0000')
  expect(svg).not.toContain('\\ud')
  expect(svg).toContain('🙂')
})

test('every running agent gets a card, past eight too', async ($, on) => {
  on('tool.call', () => ({ result: {} }))
  on('clock.now', () => ({ value: 1000 }))
  for (let i = 1; i <= 10; i++) {
    await $.tool.call({ tool: 'Bash', command: 'ls', agentId: `a${i}` } as never)
  }
  const desktop = await $.ui.mount({ ...BAND, surface: 'desktop' } as never)
  const svg = JSON.stringify(await desktop.find({ type: 'Svg' }))
  await desktop.unmount()

  // The row may loop sideways, so each card can appear twice; none is left out and none is a "more" card.
  expect(svg.split('<text').length - 1).toBeGreaterThanOrEqual(10)
  expect(svg).not.toContain('more')

  const terminal = await $.ui.mount({ ...BAND, surface: 'terminal' } as never)
  expect(await terminal.find({ type: 'Text', text: /more/ })).toBeUndefined()
  await terminal.unmount()
})

test('a bar failure never blocks, repeats or alters a tool call', async ($, on) => {
  let calls = 0
  on('tool.call', () => {
    calls++
    return { result: {} }
  })
  // A tool name that is not a string makes the bar's own label code throw.
  await $.tool.call({ tool: undefined, command: 'ls' } as never)
  expect(calls).toBe(1)
})
