export type Card = {
  id: string
  label: string
  model: string
  variant: 'look' | 'sparkle' | 'alert' | 'squint' | 'mug'
  seed: string
}

declare module 'claude-code' {
  interface PluginState {
    'crewbar': { cards: Card[] }
  }
}
