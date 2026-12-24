# Changelog

## Unreleased

- The bar shows while a turn runs, including when only the main agent works. It is no longer limited to parallel work.
- No limit on agents: every running agent gets a card, and the row scrolls sideways. The "+N more" card is removed.
- Light-background palette for the card outline and text, used when the system is in light mode.
- Requirements section: Claude Code v2.1.287 or later in the terminal, v2.1.286 or later in the desktop app.

## 1.0.0

- First release: a status bar above the Claude Code prompt with one animated pixel character per parallel subagent.
- Color by model: purple for Opus and Fable, yellow for Sonnet, orange for Haiku, gray for any other or unknown model.
- Five animations by activity: looking around, coffee for code edits, stars for planning, squint for writing, and "!" for problems or questions.
- The bar scrolls sideways when the cards do not fit. Up to eight subagent cards are drawn, and a "+N more" card counts the rest.
- Terminal shows a plain text list.
