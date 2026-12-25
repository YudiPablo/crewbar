import { atom, read, update } from 'claude-code'
import type { Register } from 'claude-code'

import type { Card } from '../types'
import { CODE, EDITS, clean, pathOf, poseOf, stripSvg, type Variant } from './clawd.ts'

const cards = atom({ plugin: 'agent-crewbar', key: 'cards' } as const, [] as Card[])

const MAIN = 'main'
// Thinking longer than this, in characters, counts as thinking hard.
const LONG_THOUGHT = 600

const LABELS: Record<string, string> = {
  Read: 'Reading file',
  Edit: 'Editing code',
  Write: 'Writing file',
  Bash: 'Running command',
  PowerShell: 'Running command',
  Grep: 'Searching code',
  Glob: 'Finding files',
  WebSearch: 'Searching the web',
  WebFetch: 'Reading page',
  Agent: 'Delegating task',
  Skill: 'Using skill',
}

const labelOf = (tool: string): string =>
  LABELS[tool] ?? (tool.startsWith('mcp__') ? 'Using connector' : `Using ${tool}`)

// The label of an action, led by the agent's task name when it has one.
const labelWith = (name: string | undefined, action: string): string =>
  name === undefined ? action : `${name}: ${action}`

const nameOf = (list: Card[], id: string): string | undefined => list.find(c => c.id === id)?.name

// Updates a card, or adds one. A card keeps its name and model unless new ones are given.
const put = (list: Card[], id: string, label: string, variant: Variant, model?: string, name?: string): Card[] => {
  if (list.some(c => c.id === id)) {
    return list.map(c => (c.id === id ? { ...c, label, variant, model: model ?? c.model, name: name ?? c.name } : c))
  }

  return [...list, { id, name, label, model: model ?? '', variant, seed: `${id}:${label}` }]
}

// Records the model a request runs on. A card not seen before starts on "Thinking".
const withModel = (list: Card[], id: string, model: string): Card[] =>
  list.some(c => c.id === id)
    ? list.map(c => (c.id === id ? { ...c, model } : c))
    : put(list, id, 'Thinking', 'look', model)

type Log = { ui: { log: (text: string, options?: { to?: string }) => unknown } }

// The bar is only a display: its own failure goes to the debug log and is kept off the hook's answer,
// so the tool call or spawn goes on unchanged.
const bar = async ($: Log, work: () => unknown): Promise<void> => {
  try {
    await work()
  } catch (err) {
    $.ui.log(`agent-crewbar: bar update failed: ${err instanceof Error ? err.message : String(err)}`, { to: 'debug' })
  }
}

export const register: Register = on => {
  on('turn.start', async ($, e, next) => {
    const id = e.agentId ?? MAIN
    await bar($, async () => {
      const model = e.agentId === undefined ? await $.session.model() : undefined
      await update($, cards, list => {
        const name = nameOf(list, id)
        return put(list, id, name ?? 'Thinking', 'look', model)
      })
    })

    return next(e)
  })

  on('agent.spawn', async ($, e, next) => {
    const spawned = await next(e)

    await bar($, async () => {
      if (spawned.agentId !== undefined) {
        const id = spawned.agentId
        const variant: Variant = /^(plan|planner|planning)$/i.test(e.subagentType) ? 'sparkle' : 'look'
        await update($, cards, list => put(list, id, e.description, variant, spawned.model, e.description))
      }
    })

    return spawned
  }).catch(($, e, next) => next(e))

  on('tool.call', async ($, e, next) => {
    const id = e.agentId ?? MAIN
    await bar($, () =>
      update($, cards, list => {
        const path = pathOf(e)
        // Editing something that is not code is not called coding.
        const action = EDITS.test(e.tool) && !CODE.test(path) ? 'Editing file' : labelOf(e.tool)
        return put(list, id, labelWith(nameOf(list, id), action), poseOf(e.tool, path))
      }),
    )

    const result = await next(e)

    // Something went wrong: the agent has found something that matters.
    if (result.deny !== undefined || ('isError' in result && result.isError)) {
      await bar($, () =>
        update($, cards, list => {
          const name = nameOf(list, id)
          const problem = name === undefined ? 'Attention: failed' : `${name}: attention`
          return put(list, id, problem, 'alert')
        }),
      )
    }

    return result
  }).catch(($, e, next) => next(e))

  on('turn.step', async function* ($, e, next) {
    const id = e.agentId ?? MAIN
    // The request names its model, also for an agent whose spawn this load never saw.
    await bar($, () => update($, cards, list => withModel(list, id, e.model)))
    let thought = 0
    let shown: Variant | undefined

    for await (const chunk of next(e)) {
      if (chunk.kind === 'thinking') thought += chunk.text.length
      // Once thinking runs long, the pose stays sparkle: it does not flip back to squint on each text chunk.
      const hard = thought > LONG_THOUGHT
      const pose: Variant | undefined = hard ? 'sparkle' : chunk.kind === 'text' ? 'squint' : undefined

      if (pose !== undefined && pose !== shown) {
        shown = pose
        const action = pose === 'squint' ? 'Writing answer' : 'Planning'
        // An alert stays up until the next action.
        await bar($, () =>
          update($, cards, list =>
            list.some(c => c.id === id && c.variant === 'alert')
              ? list
              : put(list, id, labelWith(nameOf(list, id), action), pose),
          ),
        )
      }

      yield chunk
    }
  })

  on('turn.complete', async ($, e, next) => {
    const id = e.agentId ?? MAIN
    await bar($, () => update($, cards, list => list.filter(c => c.id !== id)))

    return next(e)
  })

  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    const list = await read($, cards)

    // Any card shows the bar, the main agent's included; a survey holds the band, so it yields.
    if (e.props.hasSurvey || list.length === 0) {
      return next(e)
    }
    const table = $.ui.resolve(e)
    const { Box, Text } = table

    if ('Svg' in table && e.surface !== 'terminal') {
      // Kept under the band's width: a picture scaled down to fit would blur the pixels.
      const width = Math.floor((e.props.bodyColumns * 7) / 4) * 4
      const { source } = stripSvg(list, width, await $.clock.now())

      return <table.Svg source={source} alt={clean(list.map(c => c.label).join(', '))} />
    }

    return (
      <Box flexDirection="column" gap={1}>
        {list.map(c => (
          <Text key={c.id} wrap="truncate-end">
            ▣ {c.label}
          </Text>
        ))}
      </Box>
    )
  })
}
