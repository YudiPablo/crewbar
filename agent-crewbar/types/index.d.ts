export type Card = {
  id: string
  // The subagent's short task name, kept on the card so a reload does not lose it.
  name?: string
  label: string
  model: string
  variant: 'look' | 'sparkle' | 'alert' | 'squint' | 'mug'
  seed: string
}

declare module 'claude-code' {
  interface PluginState {
    'agent-crewbar': { cards: Card[] }
  }
}
