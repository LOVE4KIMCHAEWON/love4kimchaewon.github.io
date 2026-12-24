QQ CLI Bridge is a command-line program for Windows. It connects Tencent's official QQ Bot API to an AI command-line tool installed on the same PC: a QQ message goes in and a text reply comes out, written by Claude Code or by a restricted Codex App Server under your own account.

It is a chatbot, not a remote control. The tools that make these programs coding agents (file access, shell, MCP servers, browser control) are switched off for QQ messages. Claude gets no tools at all. Codex keeps only web search, which runs on the provider's side.

## The problem it solves

Claude Code and Codex are built to act on a computer: they read files, run commands and call other tools. A QQ bot has a different job. It answers text written by other people, and in a group you may not know all of them. If the two were connected directly, a chat message could reach those tools.

The Bridge stands between them and decides three things: who may talk to the bot, what the AI process may do, and what is kept between messages.

## What is technically interesting

- **Each backend has its own boundary.** Claude Code can be started without tools, so the Bridge launches it with `--tools ""`, `--restricted` and an empty MCP configuration. Codex is held back by several layers instead: an isolated `CODEX_HOME`, local-tool features switched off, every approval request rejected, and a monitor that fails the turn if a forbidden tool item appears. It does not start at all unless a verification run has passed in the last 7 days.
- **The AI process can stay alive between messages.** With the `stream` transport, each conversation keeps one Claude process. With the App Server, one Codex process serves every conversation and gives each its own thread.
- **State belongs to the Bridge, not to the model.** Persona, Memory and the Culture KB are one text file and two SQLite databases. They are given to the model when an AI session starts, not with every message.
- **The model does not send images.** The Bridge recognises an image request, searches, downloads the file with network checks and sends it to QQ itself.

## Features

| Area | What v0.1.2 does |
| --- | --- |
| QQ connection | Binds your bot by QR code and talks to QQ through Tencent's official SDKs over a WebSocket gateway; reconnects and drops duplicate messages |
| Access control | Separate allowlists for private-chat users and for groups; in a group the bot answers only when it is @mentioned |
| Conversations | Every private chat and every group has its own model choice and memory, and its own AI session with `stream` or the App Server |
| Persona | An editable text file that sets tone and style |
| Memory | Rule-based long-term memory and a chat archive for each conversation, managed with `/memory` |
| Culture KB | A dictionary of Chinese internet slang that learns from explicit corrections |
| Images | Finds existing images and sends them: Pinterest first in the Windows release, DDGS (DuckDuckGo) as the fallback |
| Local commands | `/help`, `/model`, `/persona` and `/memory` are answered by the Bridge without using model tokens |
| Operation | One running instance per data directory, `status` and `stop` commands, and clean-up of child processes |

## What you need to bring yourself

The Bridge includes neither a QQ bot nor an AI account. You provide both.

| You provide | Details |
| --- | --- |
| Windows PC | Windows 10 or 11, x64 |
| QQ bot | Your own bot on the [QQ Open Platform](https://q.qq.com/), a QQ account that can own it, and mobile QQ to scan the setup code |
| AI tool | Claude Code or Codex CLI, installed, on `PATH` and logged in with your own account |
| Network | Outbound HTTPS; no inbound port is needed |

> [!important] Separate services with their own terms
> The QQ Open Platform, Claude Code and Codex are separate services. Each has its own terms, usage limits and possible charges, so check them with the provider before you start. Everyone you allow to talk to the bot uses your AI account.

## Status

| Question | Answer |
| --- | --- |
| Current release | v0.1.2, 7 December 2026, MIT licence, Windows x64 package |
| Working backends | Claude Code (`stream` or `oneshot`) and the Codex App Server in restricted mode |
| Tested automatically | GitHub Actions on Windows with Node.js 22 and 24: install, build, offline tests and a command-line smoke test. No QQ account or AI tool is involved |
| Versions used in development | Claude Code 2.1.x and Codex CLI 0.169 |
| Tested with real QQ messages | The repository contains a manual checklist (`TESTING.md`) but no record of a completed run |
| Not supported | Linux and macOS; Gemini CLI, Cursor Agent and custom command-line tools; AI image generation; reading images that people send |

> [!editor] Editor's note: how these pages were checked
> The pages describe what the v0.1.2 source code does. Where the repository's documents disagree with the code or with each other, the code decides, and an editor's note like this one says so when it affects you.

## Where to go next

- [Getting started](project:qq-cli-bridge/getting-started): the shortest safe path to a first reply.
- [Installation](project:qq-cli-bridge/installation): the release package, a source checkout, updates and the data directory.
- [Configuration](project:qq-cli-bridge/configuration): allowlists, settings and environment variables.
- [Usage](project:qq-cli-bridge/usage): daily operation, chat commands, images, Persona and Memory.
- [Architecture](project:qq-cli-bridge/architecture): message path, sessions, stores and security boundaries.
- [Backend integration](project:qq-cli-bridge/backend-integration): how Claude Code and Codex are restricted.
- [Troubleshooting](project:qq-cli-bridge/troubleshooting) and [FAQ](project:qq-cli-bridge/faq): when something does not work, or before you decide.
