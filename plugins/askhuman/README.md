# AskHuman for ZCode

A ZCode plugin that brings [AskHuman](https://github.com/Naituw/AskHuman) (this project is based on the [Saxon0710/AskHuman](https://github.com/Saxon0710/AskHuman) fork) into ZCode as a human-in-the-loop channel.

When ZCode needs a human decision, approval, clarification or structured choice, it calls AskHuman; the request shows up in the AskHuman desktop window, iPhone/Android app or chat apps (Telegram, Slack, DingTalk, Feishu), and the human's answer flows back to the agent.

## Prerequisites

AskHuman must be installed and set up on the same machine:

```bash
npm i -g askhuman
AskHuman setup        # connect agents / channels (optional for ZCode plugin use)
```

The plugin's MCP launcher resolves the AskHuman executable in this order:

1. `ASKHUMAN_BINARY` (plugin userConfig `binary_path` maps to this; empty means unset) or legacy `HUMANINLOOP_BINARY`
2. The `askhuman` npm package's bundled resolver (`getBinaryPath`) in global `node_modules`
3. `AskHuman` / `AskHuman.exe` on `PATH`
4. Common install locations (`~/.local/bin`, `/usr/local/bin`, `%LOCALAPPDATA%\Programs\AskHuman`, `/Applications/AskHuman.app`, …)

If nothing is found, set `binary_path` in the plugin settings or export `ASKHUMAN_BINARY`.

## Components

- `.mcp.json` → `askhuman` MCP server: launches `AskHuman mcp` (STDIO). Exposes `ask`, `show_last`, `todo`, `set_session_title` (and `agents` when AskHuman's labs agent-collaboration feature is on). Server timeout is set to 24 hours because `ask` waits for a human reply.
- `scripts/mcp-launcher.mjs` — locates the AskHuman executable and hands stdio to `AskHuman mcp`. Run `node scripts/mcp-launcher.mjs --check` to diagnose resolution.
- `skills/askhuman/SKILL.md` — usage guidance for the model: when to ask, how to structure `message` / `questions` / `files` / `whats_next` / `no_reply`, how to read answer blocks, and CLI fallback.
- `commands/askhuman.md` — `/askhuman <question>` command that routes a prompt through the `ask` tool.

## Layout

```text
plugins/
  marketplace.json
  askhuman/
    .zcode-plugin/plugin.json
    .mcp.json
    scripts/mcp-launcher.mjs
    skills/askhuman/SKILL.md
    commands/askhuman.md
```

## License

MIT. AskHuman is © Naituw; this plugin is based on the AskHuman project (Saxon0710/AskHuman fork).
