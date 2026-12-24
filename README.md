# crewbar: live status bar for Claude Code subagents

When Claude Code runs several subagents in parallel, it is hard to tell what each one is doing, so crewbar shows every agent in a live status bar above the prompt, with an animated pixel character per agent.

![Two Claude Code agents in the crewbar, one editing code and one searching the web](docs/two-agents.gif)

crewbar is a Claude Code mod (a plugin with hooks) that draws one card per parallel agent: a pixel character, the agent's task and what it is doing now. The color shows the model each agent runs on, and the pose shows its activity, so you can follow parallel agent work at a glance. The gif above is a simulation made with the mod's own renderer.

## Requirements

- Claude Code **2.1.357** (`claude --version`). This is the version the mod was tested with.
- The Claude Code desktop app shows the animated bar. The terminal shows a plain text list instead.

## Install

```
/plugin marketplace add YudiPablo/crewbar
/plugin install crewbar@crewbar
```

Restart Claude Code after installing.

## Uninstall

```
/plugin uninstall crewbar@crewbar
/plugin marketplace remove crewbar
```

Restart Claude Code afterwards.

## More demos

### Many agents: the bar scrolls

When the cards do not fit, the bar slides sideways so every agent stays visible. The simulation shows five agents in one row.

![crewbar scrolling through five parallel agents](docs/scrolling.gif)

## Colors

The color comes from the model name each agent runs on. It tells you where the heavier, usually more expensive models are working.

| Color | Model | Why this color |
|---|---|---|
| Purple | Opus, Fable | The most capable models, usually given the hardest tasks, so their agents are the ones to watch closely |
| Yellow | Sonnet | The middle ground between capability and speed |
| Orange | Haiku | The lightest, fastest model, for quick and simple work |
| Gray | Any other model, or an unknown name | Not guessed: a model crewbar does not recognize is shown neutral |

## Animations

The pose tells you what the agent is doing right now. It follows the activity, never the color. Characters blink and glance around so you can tell the bar is alive.

![The five crewbar character animations with their meanings](docs/animations.gif)

| Animation | When it appears | Why this animation |
|---|---|---|
| Looking around | Reading, searching, running commands or other tools, or editing non-code files | The agent is exploring or working |
| Coffee | Editing or writing a source code file (such as `.ts`, `.py` or `.css`) | Coding time |
| Stars | Long thinking, updating a plan or to-do list, or a planning subagent | Ideas are forming |
| Squint | Writing its answer | Focused on the words |
| "!" | A tool call failed or was denied, or the agent is asking you a question | Something may need your attention. It stays up until the agent's next action |

## How it works

- **Hooks used:** `turn.start`, `turn.step`, `tool.call`, `agent.spawn` and `turn.complete` track each agent's state. A `ui.render` hook draws the bar above the prompt. See `crewbar/hooks/hooks.json`.
- **Data read:** the task description given when an agent is spawned, the subagent type (only to pick the planning pose), tool names (shown as labels; connector tools show as "Using connector"), the file extension of an edited file (only to tell code from other files, the path is not shown), the model name (for the color), and whether a tool call was denied or failed.
- **Stays local:** the mod makes no network calls and no file writes. Its cards live in session state only.
- **Watch what is on screen:** agent task descriptions appear in the bar. Check them before you record or share your screen.

## Limits

- The bar appears only for parallel work: at least two cards, one of them a subagent. A single agent running alone shows nothing.
- Up to eight subagent cards are drawn. When more agents run, the last card reads "+N more" with the number not shown.
- The terminal shows a plain text list, not the animated pixel bar.
- Text colors follow the system light or dark setting, which may not match the app's own theme.
- The bar shows what each agent is doing now. It does not show a percentage of completion.

## Troubleshooting

- **No bar appears:** check that you are in the desktop app, that the mod is installed, and that at least one subagent is running next to the main agent. Restart Claude Code after installing.
- **Something looks wrong:** start Claude Code with `claude --debug`. A failed bar update is logged as `crewbar: bar update failed`. It never blocks, repeats or changes a tool call or a spawn.

## Development

Run these from the repository root:

```
claude plugin validate .
claude plugin test crewbar
```

- `claude plugin validate .` reads the manifests and the hooks module. `--strict` also reports a directory-level warning about hooks modules, which is informational.
- Tests live next to the hooks in `crewbar/hooks/` (`*.test.tsx` and `*.test.ts`).
- `crewbar/types/index.d.ts` declares the mod's state shape (`Card`, and `PluginState` for the `crewbar.cards` key). The Claude Code API types come from Claude Code itself, not from this repository.

## Notes

- The mod makes no network calls and sends no telemetry.
- Unofficial project, not affiliated with or endorsed by Anthropic. Claude and Claude Code are names of Anthropic. See [ASSETS.md](ASSETS.md).
- Release history is in [CHANGELOG.md](CHANGELOG.md).

## License

The code is under the MIT license (see [LICENSE](LICENSE)). The character art and the demo gifs are not covered by it; see [ASSETS.md](ASSETS.md).
