# crewbar

**See your agents work.** A live bar above the Claude Code prompt that shows what every parallel agent is doing, with an animated pixel character for each one.

## What you see

| Agent activity | Animation |
|---|---|
| Reading, searching, running commands | looks around and blinks |
| Editing code | drinks coffee |
| Planning or thinking hard | stars |
| Writing the answer | squints |
| Something failed | "!" |

The character color shows the model: purple for Opus and Fable, yellow for Sonnet, orange for the others. The bar appears only when agents work in parallel.

## Install

```
/plugin marketplace add YudiPablo/crewbar
/plugin install crewbar@crewbar
```

Restart Claude Code after installing.

## Notes

- Built for the Claude Code desktop app. The terminal shows a plain text version.
- Activity labels are currently in Portuguese.
- No network access and no telemetry.
- Unofficial project, not affiliated with or endorsed by Anthropic. The character art is not covered by the code license.

## License

MIT (code only).

---
