# AskHuman for ZCode

[AskHuman](https://github.com/Naituw/AskHuman) 的 ZCode 插件（本仓库基于 [Saxon0710/AskHuman](https://github.com/Saxon0710/AskHuman)）。当 ZCode 需要人类做决定、审批、澄清或做结构化选择时，通过 AskHuman 发送问题：请求会出现在 AskHuman 桌面窗口、iPhone/Android 应用或聊天应用（Telegram、Slack、钉钉、飞书），人类的回答会原路返回给 Agent。

## 前置条件

同一台机器上需要安装并配置 AskHuman：

```bash
npm i -g askhuman
AskHuman setup
```

插件通过 MCP 启动器定位 AskHuman 可执行文件，顺序为：

1. `ASKHUMAN_BINARY`（插件 `userConfig.binary_path` 映射到此变量；留空视为未设置）或旧变量 `HUMANINLOOP_BINARY`
2. 全局 `node_modules` 中 `askhuman` npm 包的内置解析器（`getBinaryPath()`）
3. `PATH` 中的 `AskHuman` / `AskHuman.exe`
4. 常见安装位置（`~/.local/bin`、`/usr/local/bin`、`%LOCALAPPDATA%\Programs\AskHuman`、`/Applications/AskHuman.app` 等）

若都找不到，可在插件配置里填写 `binary_path`，或设置环境变量 `ASKHUMAN_BINARY`。

## 在 ZCode 中安装

1. 打开 **插件市场 → 添加 → 添加插件市场**。
2. 粘贴本仓库地址：`https://github.com/Saxon0710/ask-human-zcode`
3. 打开 **个人 → ask-human-zcode**，找到 **AskHuman**，点击 **安装**。
4. 新建任务后试用：发送 `用 AskHuman 问我：要不要继续部署？选项：继续（推荐）、停止。`，或直接输入 `/askhuman 要不要继续部署？`。

## 组件

- `plugins/askhuman/.zcode-plugin/plugin.json` — 插件清单（`skills`、`commands`、`mcpServers`、`userConfig.binary_path`）
- `plugins/askhuman/.mcp.json` — 注册 `askhuman` MCP 服务，通过 `plugins/askhuman/scripts/mcp-launcher.mjs` 启动 `AskHuman mcp`（STDIO）；`timeoutMs` 为 24 小时，因为 `ask` 可能长时间等待人类回复
- `plugins/askhuman/scripts/mcp-launcher.mjs` — 定位 AskHuman 可执行文件并转发 stdio；`node plugins/askhuman/scripts/mcp-launcher.mjs --check` 可输出诊断 JSON
- `plugins/askhuman/skills/askhuman/SKILL.md` — 模型使用指南：何时提问、`ask` 参数（`message` / `questions` / `files` / `whats_next` / `no_reply` / `escalate`）、回答块解析、`show_last` 上下文恢复、`todo`、CLI 回退
- `plugins/askhuman/commands/askhuman.md` — `/askhuman <问题>` 斜杠命令

MCP 服务暴露的工具来自 AskHuman 自带 MCP server：`ask`、`show_last`、`todo`、`set_session_title`（受 AskHuman 设置控制）；开启实验室 Agent 协作后还会出现 `agents`。

## 本地开发

```bash
node plugins/askhuman/scripts/mcp-launcher.mjs --check
node /path/to/zcode-plugin-creator/scripts/validate-plugin.mjs plugins/askhuman --cli /path/to/zcode.cjs
```

## 许可

MIT，见 [LICENSE](./LICENSE)。AskHuman 版权归 Naituw 所有；本插件基于 [Saxon0710/AskHuman](https://github.com/Saxon0710/AskHuman) 构建。
