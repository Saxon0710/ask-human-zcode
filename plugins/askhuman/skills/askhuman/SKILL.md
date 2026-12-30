---
name: askhuman
description: Use when you need the human to make a decision, approve or review work, answer a question, or choose between options, routed through AskHuman so it reaches their AskHuman desktop window, iPhone/Android app or chat apps (Telegram, Slack, DingTalk, Feishu) and their reply comes back to you. Also use to recover recent AskHuman answers after context compaction, or to manage the project todo queue that AskHuman shares with the human.
---

# AskHuman

AskHuman is the human-in-the-loop channel for this session. The `askhuman` MCP server exposes its tools: `ask`, `show_last`, `todo` and `set_session_title` (`agents` appears only when AskHuman's labs agent-collaboration feature is enabled). The plugin locates the AskHuman executable on this machine; AskHuman must be installed and set up (`npm i -g askhuman`, then `AskHuman setup`).

## When to ask

- Ask when the answer genuinely requires the human: a decision, approval before a risky or irreversible action, clarification of requirements, a design choice, review of a plan or diff, or a value only they have.
- Do not ask for things you can determine yourself from the repository, tests or documentation.
- Prefer one well-formed request over several small ones: group related questions into a single `questions` form.

## The `ask` tool

Use exactly one call kind per call:

- `message` — shared context shown above all questions, rendered as Markdown (headings, lists, code blocks, tables, links). If you omit `questions`, `message` itself becomes the single question. Write it as a self-contained report: what you did, what is at stake, what you need, and your recommendation. The human may not be looking at the terminal.
- `questions` — array of `{ "question": "...", "options": [{ "text": "...", "recommended": true }] }`. `options` is optional; set `recommended: true` on the option you advise (it is emphasized and gets a keyboard shortcut). Options are multi-select by default.
- `files` — local paths (absolute, or relative to the workspace) of images, documents or self-contained `.html`/`.htm` files to show beside the request. Use them for diffs, reports, screenshots or live HTML previews. Before writing a ` ```html preview ` block, run `AskHuman help html` in a shell to read the HTML guide.
- `whats_next` — end-of-task handoff: `{ "options": [{ "text": "next task", "recommended": true }] }`. Use ONLY after the current task is fully complete, to ask what to do next. Never add an end, stop or no-more-work option — AskHuman adds the ending choice. Cannot be combined with `questions` or `no_reply`.
- `no_reply: true` — send `message` and/or `files` as a non-blocking note that needs no answer; returns immediately. Available only when Agent notes are enabled in AskHuman settings, and cannot be combined with `questions`, `whats_next` or `escalate`.
- `escalate` — pass a reason only when an AskHuman away-mode reply explicitly instructs you to escalate.

Example call:

```json
{
  "message": "I finished the refactor and all tests pass. Deploying changes the shared staging database.",
  "questions": [
    {
      "question": "Deploy to staging now?",
      "options": [
        { "text": "Deploy", "recommended": true },
        { "text": "Cancel" }
      ]
    }
  ],
  "files": ["docs/refactor-report.md"]
}
```

`ask` blocks until the human replies; this can take a long time. Do not poll or re-send the same request. The reply arrives as labeled text blocks:

- `[selected_options]` — options the human checked
- `[user_input]` — free-form text they typed
- `[files]` — paths of files they attached (inspect them; attached images also arrive as image content)
- `[user_annotations]` — notes on quoted passages of your message (`> …` followed by the note)
- `[status]` — state of the request (cancelled, unanswered, replayed old answer); follow its instructions

Answers to multiple questions are grouped under `# Q1`, `# Q2`, … separated by `---`.

Treat the human's answer as authoritative: act on `[selected_options]`, `[user_input]` and `[user_annotations]`, inspect `[files]`, and handle `[status]` as instructed. Never fabricate an answer or assume the recommended option was chosen.

## Other tools

- `show_last` — recover recent AskHuman exchanges for this session: `count` 1–10 (default 1), `full: true` for untruncated inline text, `note_id` for a specific note. Call it after context compaction or when you are unsure about the exact content of a previous answer, before asking again.
- `todo` — the current project's todo queue (tasks the human saved to pick up later). `action`: `list`, `get`, `add`, `update`, `claim`, `release`, `note`, `ask_later`, `done`, `help`. Use it only when the human asks to record a deferred task or accepts a concrete suggestion for later — never as your own work plan. Claim a todo before working on it and mark it `done` when finished; never claim or complete a reminder meant for the human. Mention a todo with its `ref` link (`[label](askhuman://todo/<id>)`).
- `set_session_title` — set a short title for this conversation (about 8–24 characters or 3–7 words, in the human's language; no paths, secrets, quotation marks or trailing punctuation). Use `clear: true` to remove the title.

## Fallback when the MCP tools are unavailable

Use the AskHuman CLI from a shell (same flow and output blocks):

```bash
AskHuman "Deploy to production?" -q "Deploy?" -o! "Deploy" -o "Cancel"
AskHuman "Review this change?" -f ./diff.patch -q "Continue?" -o "Continue" -o "Stop"
```

- `-o` adds an option, `-o!` marks the recommended one, `-q` adds a question, `-f` attaches a file.
- Long Markdown: put `--stdin <<'EOF'` last and write the message between the `EOF` markers.
- `AskHuman --agent-help` prints the full agent-facing usage; `AskHuman --show-last` recovers recent exchanges; `AskHuman todo ...` manages todos.
- If neither the tools nor the CLI work, tell the user what is missing (AskHuman installation or the plugin's `binary_path` setting) instead of silently continuing with a guessed answer.
