# crewbar

**See your agents work.** A live bar above the Claude Code prompt that shows what every parallel agent is doing, with an animated pixel character for each one.

crewbar is a Claude Code mod (a plugin with hooks) that acts as a visual monitor for subagents. When Claude delegates work to several agents at once, it draws a progress bar above the prompt with one card per agent: a pixel character, the agent's current task and its status. Each character's color shows the model it runs on, and its pose shows what it is doing, so you can follow parallel agent work at a glance.

## Demos

Simulations made with the mod's own renderer.

### Two agents in parallel

Each card shows one agent and what it is doing. The cards share the full width.

![Two Claude Code agents in the crewbar, one editing code and one searching the web](../docs/two-agents.gif)

### Many agents: the bar scrolls

When the cards do not fit, the bar slides sideways so every agent stays visible.

![crewbar scrolling through five parallel agents](../docs/scrolling.gif)

### Animations

![The five crewbar character animations with their meanings](../docs/animations.gif)

## Colors

The color tells you which model is running each agent, so you can see at a glance where the heavier (and usually more expensive) models are working.

| Color | Model | Why it matters |
|---|---|---|
| Purple | Opus, Fable | The most capable models, usually on the hardest tasks |
| Yellow | Sonnet | The balance between capability and speed |
| Orange | Haiku and any other model | Typically light, fast tasks |

## Animations

The animation tells you what the agent is doing right now. It depends on the activity, never on the color. Characters blink and glance around so you can tell the bar is alive.

| Animation | When it appears | Why |
|---|---|---|
| Looking around | Reading, searching, running commands and other tools, or editing non-code files | The agent is exploring or working |
| Coffee | Editing or writing a source code file | Coding time |
| Stars | Long thinking, updating a plan or to-do list, or a planning agent | Ideas are forming |
| Squint | Writing its answer | Focused on the words |
| "!" | A tool call failed or was denied, or the agent is asking you a question | Something may need your attention |

## Install

```
/plugin marketplace add YudiPablo/crewbar
/plugin install crewbar@crewbar
```

Restart Claude Code after installing.

## Notes

- Built for the Claude Code desktop app. The terminal shows a plain text version.
- No network access and no telemetry.
- Unofficial project, not affiliated with or endorsed by Anthropic. The character art is not covered by the code license.

## License

MIT (code only).
