import { atom, read, update } from 'claude-code'
import type { Register } from 'claude-code'

import type { Card } from '../types'
import { clean, stripSvg, type Variant } from './clawd.ts'

const cards = atom({ plugin: 'crewbar', key: 'cards' } as const, [] as Card[])

const MAIN = 'main'
// Subagent cards kept at once; the oldest give way, so a run that never ends its agents stays bounded.
const MAX_AGENTS = 8

const LABELS: Record<string, string> = {
  Read: 'Lendo arquivo',
  Edit: 'Editando código',
  Write: 'Escrevendo arquivo',
  Bash: 'Rodando comando',
  PowerShell: 'Rodando comando',
  Grep: 'Buscando no código',
  Glob: 'Procurando arquivos',
  WebSearch: 'Pesquisando na web',
  WebFetch: 'Lendo página',
  Agent: 'Delegando tarefa',
  Skill: 'Usando skill',
}

const labelOf = (tool: string): string =>
  LABELS[tool] ?? (tool.startsWith('mcp__') ? 'Usando conector' : `Usando ${tool}`)

// Coffee is for code only: an edit or a write of a source file.
const CODE = /\.(tsx?|jsx?|mjs|cjs|py|ipynb|java|kt|c|h|cc|cpp|hpp|cs|go|rs|rb|php|swift|dart|lua|r|scala|sh|bash|ps1|bat|sql|html?|css|scss|sass|less|vue|svelte|ino)$/i
const EDITS = /^(Edit|Write|NotebookEdit|MultiEdit)$/

const pathOf = (input: object): string => {
  const { file_path, notebook_path } = input as { file_path?: unknown; notebook_path?: unknown }
  return String(file_path ?? notebook_path ?? '')
}

// The pose follows what the agent is doing, never its colour.
const poseOf = (tool: string, path: string): Variant => {
  if (EDITS.test(tool)) return CODE.test(path) ? 'mug' : 'look'
  if (/plan|todo|^Task(Create|Update)$/i.test(tool)) return 'sparkle'
  if (tool === 'AskUserQuestion') return 'alert'
  return 'look'
}

// Thinking longer than this, in characters, counts as thinking hard.
const LONG_THOUGHT = 600

// Updates a card, or adds one.
const put = (list: Card[], id: string, label: string, variant: Variant, model?: string): Card[] => {
  if (list.some(c => c.id === id)) {
    return list.map(c => (c.id === id ? { ...c, label, variant, model: model ?? c.model } : c))
  }

  return [...list, { id, label, model: model ?? '', variant, seed: `${id}:${label}` }]
}

// The bar is only a display: its own failure is kept off the hook's answer, so the call or spawn goes on unchanged.
const bar = async (work: () => Promise<unknown>): Promise<void> => {
  try {
    await work()
  } catch {
    // Left out on purpose: nothing the bar does may block, repeat or alter the tool call or spawn.
  }
}

export const register: Register = on => {
  // Subagent id to the short task name given at spawn.
  const names = new Map<string, string>()
  const models = new Map<string, string>()

  // Keeps main and the newest subagents, and drops the names and models of those that give way.
  const cap = (list: Card[]): Card[] => {
    const agents = list.filter(c => c.id !== MAIN).slice(-MAX_AGENTS)
    const kept = [...list.filter(c => c.id === MAIN), ...agents]
    for (const id of [...names.keys(), ...models.keys()]) {
      if (!kept.some(c => c.id === id)) {
        names.delete(id)
        models.delete(id)
      }
    }
    return kept
  }

  on('turn.start', async ($, e, next) => {
    const id = e.agentId ?? MAIN
    await bar(async () => {
      const label = names.get(id) ?? 'Pensando'
      const model = e.agentId === undefined ? await $.session.model() : models.get(id)
      await update($, cards, list => cap(put(list, id, label, 'look', model)))
    })

    return next(e)
  })

  on('agent.spawn', async ($, e, next) => {
    const spawned = await next(e)

    await bar(async () => {
      if (spawned.agentId !== undefined) {
        const id = spawned.agentId
        names.set(id, e.description)
        models.set(id, spawned.model)
        await update($, cards, list =>
          cap(put(list, id, e.description, /plan/i.test(e.subagentType) ? 'sparkle' : 'look', spawned.model)),
        )
      }
    })

    return spawned
  }).catch(($, e, next) => next(e))

  on('tool.call', async ($, e, next) => {
    const id = e.agentId ?? MAIN
    const name = names.get(id)
    const path = pathOf(e)
    // Editing something that is not code is not called coding.
    const action = EDITS.test(e.tool) && !CODE.test(path) ? 'Editando arquivo' : labelOf(e.tool)
    const label = name === undefined ? action : `${name}: ${action}`
    await bar(() => update($, cards, list => cap(put(list, id, label, poseOf(e.tool, path), models.get(id)))))

    const result = await next(e)

    // Something went wrong: the agent has found something that matters.
    if (result.deny !== undefined || ('isError' in result && result.isError)) {
      const problem = name === undefined ? 'Atenção: falha' : `${name}: atenção`
      await bar(() => update($, cards, list => cap(put(list, id, problem, 'alert', models.get(id)))))
    }

    return result
  }).catch(($, e, next) => next(e))

  on('turn.step', async function* ($, e, next) {
    const id = e.agentId ?? MAIN
    // The request names its model, also for an agent whose spawn this load never saw.
    models.set(id, e.model)
    let thought = 0
    let shown: Variant | undefined

    for await (const chunk of next(e)) {
      if (chunk.kind === 'thinking') thought += chunk.text.length
      // Once thinking runs long, the pose stays sparkle: it does not flip back to squint on each text chunk.
      const hard = thought > LONG_THOUGHT
      const pose: Variant | undefined = hard ? 'sparkle' : chunk.kind === 'text' ? 'squint' : undefined

      if (pose !== undefined && pose !== shown) {
        shown = pose
        const action = pose === 'squint' ? 'Digitando resposta' : 'Planejando'
        const name = names.get(id)
        const label = name === undefined ? action : `${name}: ${action}`
        // An alert stays up until the next action.
        await bar(() =>
          update($, cards, list =>
            cap(
              list.some(c => c.id === id && c.variant === 'alert')
                ? list
                : put(list, id, label, pose, models.get(id)),
            ),
          ),
        )
      }

      yield chunk
    }
  })

  on('turn.complete', async ($, e, next) => {
    const id = e.agentId ?? MAIN
    names.delete(id)
    models.delete(id)
    await bar(() => update($, cards, list => list.filter(c => c.id !== id)))

    return next(e)
  })

  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    const list = await read($, cards)

    // Only for parallel work: more than one card, at least one of them an agent's.
    if (e.props.hasSurvey || list.length < 2 || list.every(c => c.id === MAIN)) {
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
      <Box gap={1}>
        {list.map(c => (
          <Text key={c.id} wrap="truncate-end">
            ▣ {c.label}
          </Text>
        ))}
      </Box>
    )
  })
}
