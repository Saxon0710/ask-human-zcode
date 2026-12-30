---
description: Ask the human a question through AskHuman and wait for their reply.
argument-hint: "<question or context to send to the human>"
skills: askhuman
---

Use the `ask` tool from the `askhuman` MCP server to send this to the human and wait for their answer:

$ARGUMENTS

Put the context and the exact question in `message` (Markdown). If the answer is a choice, put the choices in `questions` with options and mark your recommendation with `recommended: true`. If the tools are unavailable, fall back to the AskHuman CLI or report that AskHuman is not connected. If no arguments were given, ask the human what they would like to do next.
