# agent-crewbar: live status bar for Claude Code subagents

When Claude Code runs subagents, it is hard to tell what each one is doing, so agent-crewbar shows every running agent in a live status bar above the prompt, with an animated pixel character per agent.

[![Example video (simulation): agent-crewbar in use, its light mode, animations and colors](docs/agent-crewbar-demo.gif)](docs/agent-crewbar-demo.mp4)

*Example video (a simulation). Click it for the MP4.*

agent-crewbar is a Claude Code mod (a plugin with hooks) that draws one card per running agent: a pixel character, the agent's task and what it is doing now. The color shows the model each agent runs on, and the pose shows its activity, so you can follow agent work at a glance. The video above is a simulation made with the mod's own renderer.

## Requirements

- **Claude Code with mod support.** Terminal: **v2.1.287** or later (`claude --version`). Desktop app, Code tab: **v2.1.286** or later (`/status` in a local session shows the version; the app bundles its own Claude Code). Tested with **v2.1.357** on Windows 11.
- **No setting or flag to turn on.** Mods are on by default. After installing, check in `/plugin` that agent-crewbar is enabled.
- **Where the bar shows:**
  - **Desktop app, Code tab, local session:** the animated pixel bar above the prompt. Not in WSL or SSH sessions, where mods do not run. Tested on Windows.
  - **Terminal (`claude`, including an editor's integrated terminal):** a plain text list above the prompt, not the animated bar. Tested on Windows.
  - **VS Code extension, chat panel:** the mod runs, with extension v2.1.299 or later (v2.1.304 or later where feature flags are not fetched, such as Amazon Bedrock). Not tested.
  - **`claude -p`, Agent SDK, cloud sessions:** no bar is drawn. Cloud sessions do not always load mods. Not tested.
- **What turns it off:** `"disableAllHooks": true` in settings, `--safe-mode`, `--bare`, or an organization's `allowManagedModsOnly` policy.
- **Install source:** `/plugin marketplace add YudiPablo/agent-crewbar` makes Claude Code clone this GitHub repository, so the repository must be reachable from your machine. The Claude Code docs do not name a separate git install; this was not checked on a machine without git.
- **Operating system:** the Claude Code docs name no operating system limit for mods. Tested on Windows 11 only; macOS and Linux are not tested.
- **No extra dependencies:** no npm packages and no build step in this repository. The hooks module is TypeScript (`agent-crewbar/hooks/register.tsx`) and imports only `claude-code`, which Claude Code provides. `claude plugin validate .` passes.

## Install

```
/plugin marketplace add YudiPablo/agent-crewbar
/plugin install agent-crewbar@agent-crewbar
```

Restart Claude Code after installing.

## Uninstall

```
/plugin uninstall agent-crewbar@agent-crewbar
/plugin marketplace remove agent-crewbar
```

Restart Claude Code afterwards.

## More demos

### Two agents in parallel

![Two Claude Code agents in the agent-crewbar, one editing code and one searching the web](docs/two-agents.gif)

### Many agents: the row scrolls

Every running agent gets a card, with no limit on how many. When the cards do not fit, the row slides sideways so each one can be reached. The simulation shows five agents in one row.

![agent-crewbar scrolling through five agents](docs/scrolling.gif)

## Colors

The color comes from the model name each agent runs on. It tells you where the heavier, usually more expensive models are working.

| Color | Model | Why this color |
|---|---|---|
| Purple | Opus, Fable | The most capable models, usually given the hardest tasks, so their agents are the ones to watch closely |
| Yellow | Sonnet | The middle ground between capability and speed |
| Orange | Haiku | The lightest, fastest model, for quick and simple work |
| Gray | Any other model, or an unknown name | Not guessed: a model agent-crewbar does not recognize is shown neutral |

## Animations

The pose tells you what the agent is doing right now. It follows the activity, never the color. Characters blink and glance around so you can tell the bar is alive.

![The five agent-crewbar character animations with their meanings](docs/animations.gif)

| Animation | When it appears | Why this animation |
|---|---|---|
| Looking around | Reading, searching, running commands or other tools, or editing non-code files | The agent is exploring or working |
| Coffee | Editing or writing a source code file (such as `.ts`, `.py` or `.css`) | Coding time |
| Stars | Long thinking, updating a plan or to-do list, or a planning subagent | Ideas are forming |
| Squint | Writing its answer | Focused on the words |
| "!" | A tool call failed or was denied, or the agent is asking you a question | Something may need your attention. It stays up until the agent's next action |

## How it works

- **Hooks used:** `turn.start`, `turn.step`, `tool.call`, `agent.spawn` and `turn.complete` track each agent's state. A `ui.render` hook draws the bar above the prompt. See `agent-crewbar/hooks/hooks.json`.
- **Data read:** the task description given when an agent is spawned, the subagent type (only to pick the planning pose), tool names (shown as labels; connector tools show as "Using connector"), the file extension of an edited file (only to tell code from other files, the path is not shown), the model name (for the color), and whether a tool call was denied or failed.
- **Stays local:** the mod makes no network calls and no file writes. Its cards live in session state only.
- **Watch what is on screen:** agent task descriptions appear in the bar. Check them before you record or share your screen.

## Limits

- The bar shows while a turn runs: the main agent, and every subagent still running. Between turns it is empty.
- Every running agent gets a card. On the desktop app the row scrolls sideways; in the terminal the text list grows by one line per agent.
- The terminal shows a plain text list, not the animated pixel bar.
- The card outline and text switch between a light-background and a dark-background palette with the system setting (`prefers-color-scheme`). The desktop app's own theme may differ from the system setting.
- The bar is a status bar: it shows what each agent is doing now, its activity. It does not show how far an agent has got, a percentage, or when it will finish.

## Troubleshooting

- **No bar appears:** check that you are in the desktop app's Code tab (local session) or the terminal, that agent-crewbar is enabled in `/plugin`, and that a turn is running. Restart Claude Code after installing.
- **Something looks wrong:** start Claude Code with `claude --debug`. A failed bar update is logged as `agent-crewbar: bar update failed`. It never blocks, repeats or changes a tool call or a spawn.

## Development

Run these from the repository root:

```
claude plugin validate .
claude plugin test agent-crewbar
```

- `claude plugin validate .` reads the manifests and the hooks module. `--strict` also reports a directory-level warning about hooks modules, which is informational.
- Tests live next to the hooks in `agent-crewbar/hooks/` (`*.test.tsx` and `*.test.ts`).
- `agent-crewbar/types/index.d.ts` declares the mod's state shape (`Card`, and `PluginState` for the `agent-crewbar.cards` key). The Claude Code API types come from Claude Code itself, not from this repository.

## Notes

- The mod makes no network calls and sends no telemetry.
- Unofficial project, not affiliated with or endorsed by Anthropic. Claude and Claude Code are names of Anthropic. See [ASSETS.md](ASSETS.md).
- Release history is in [CHANGELOG.md](CHANGELOG.md).

## License

The code is under the MIT license (see [LICENSE](LICENSE)). The character art and the demo gifs and video are not covered by it; see [ASSETS.md](ASSETS.md).
