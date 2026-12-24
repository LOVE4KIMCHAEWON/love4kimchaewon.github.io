QQ CLI Bridge 是一个 Windows 命令行程序。它把腾讯官方的 QQ 机器人 API 接到同一台电脑上的 AI 命令行工具：QQ 消息进来，文字回复出去。回复由 Claude Code 或受限的 Codex App Server 生成，用的是你自己的账号。

它是聊天机器人，不是远程控制工具。文件访问、命令行、MCP 服务器、浏览器控制，这些让两者成为“编程代理”的工具，在处理 QQ 消息时都是关闭的。Claude 没有任何工具可用；Codex 只保留网页搜索，而且搜索在服务商一侧执行。

## 它解决什么问题

Claude Code 和 Codex 本来就是用来操作电脑的：读文件、执行命令、调用其他工具。QQ 机器人的工作不一样，它要回答别人发来的文字，而群里的人你未必都认识。如果把两者直接连起来，一条聊天消息就可能触及这些工具。

Bridge 处在两者中间，决定三件事：谁可以和机器人说话，AI 进程能做什么，以及两条消息之间保留哪些内容。

## 技术上值得关注的地方

- **两个后端，两种边界。** Claude Code 可以不带工具启动，所以 Bridge 用 `--tools ""`、`--restricted` 和空的 MCP 配置来运行它。Codex 则靠多层限制：隔离的 `CODEX_HOME`、关闭本地工具功能、拒绝所有审批请求，再加上一个监视器，一旦出现被禁止的工具项就让这一轮失败。最近 7 天内没有通过验证，它根本不会启动。
- **AI 进程可以在两条消息之间保持运行。** 使用 `stream` 传输方式时，每个聊天保留一个 Claude 进程；使用 App Server 时，一个 Codex 进程服务所有聊天，每个聊天各有一个线程（thread）。
- **状态归 Bridge 管，不归模型管。** Persona、记忆（Memory）和文化词库（Culture KB）分别是一个文本文件和两个 SQLite 数据库，只在 AI 会话开始时交给模型，不会每条消息都带上。
- **图片不由模型发送。** 识别找图请求、搜索、带网络检查的下载、发送到 QQ，全部由 Bridge 完成。

## 功能一览

| 方面 | v0.1.2 的实际行为 |
| --- | --- |
| QQ 连接 | 扫码绑定你的机器人，通过腾讯官方 SDK 走 WebSocket 网关收发消息；支持断线重连和重复消息去重 |
| 访问控制 | 私聊用户和群各有一份白名单；在群里只回应 @ 机器人的消息 |
| 聊天隔离 | 每个私聊、每个群都有自己的模型选择和记忆；使用 `stream` 或 App Server 时，还各有独立的 AI 会话 |
| Persona | 一个可编辑的文本文件，决定语气和风格 |
| 记忆 | 每个聊天各有一份基于规则的长期记忆和聊天存档，用 `/memory` 管理 |
| 文化词库 | 中文网络用语词典，能从明确的纠正里学习 |
| 图片 | 查找现成的图片并发送：Windows 发布包先用 Pinterest，失败时改用 DDGS（DuckDuckGo） |
| 本地命令 | `/help`、`/model`、`/persona`、`/memory` 由 Bridge 直接回答，不消耗模型 token |
| 运行管理 | 每个数据目录只允许一个实例运行，提供 `status` 和 `stop` 命令，退出时清理子进程 |

## 你需要自己准备什么

Bridge 不附带 QQ 机器人，也不附带 AI 账号，两样都要你自己准备。

| 需要准备 | 说明 |
| --- | --- |
| Windows 电脑 | Windows 10 或 11，x64 |
| QQ 机器人 | 你自己在 [QQ 开放平台](https://q.qq.com/)上的机器人、一个可以拥有它的 QQ 账号，以及用来扫描绑定二维码的手机 QQ |
| AI 工具 | Claude Code 或 Codex CLI，已安装、在 `PATH` 中，并用你自己的账号登录 |
| 网络 | 能访问外网 HTTPS；不需要开放入站端口 |

> [!important] 这些是独立的服务，各有条款
> QQ 开放平台、Claude Code 和 Codex 是各自独立的服务，都有自己的条款、用量限制和可能产生的费用，开始之前请向服务商确认。你允许谁和机器人聊天，谁就在使用你的 AI 账号。

## 目前的状态

| 问题 | 回答 |
| --- | --- |
| 当前版本 | v0.1.2，2026 年 12 月 7 日发布，MIT 许可证，Windows x64 发布包 |
| 可用的后端 | Claude Code（`stream` 或 `oneshot`），以及受限模式的 Codex App Server |
| 自动化测试 | 在 GitHub Actions 的 Windows 环境中用 Node.js 22 和 24 运行：安装、构建、离线测试和命令行冒烟测试，不涉及 QQ 账号和 AI 工具 |
| 开发时使用的版本 | Claude Code 2.1.x 和 Codex CLI 0.169 |
| 真实 QQ 消息测试 | 仓库里有一份人工检查清单（`TESTING.md`），但没有完整执行过的记录 |
| 不支持 | Linux 和 macOS；Gemini CLI、Cursor Agent 和自定义命令行工具；AI 生成图片；识别别人发来的图片 |

> [!editor] 编者注：这些页面如何核对
> 本文档描述的是 v0.1.2 源代码的实际行为。仓库里的文档与代码不一致，或者彼此矛盾时，以代码为准；只要会影响到你，就会像这里一样用编者注说明。

## 接下来看什么

- [快速开始](project:qq-cli-bridge/getting-started)：用最短的安全步骤得到第一条回复。
- [安装指南](project:qq-cli-bridge/installation)：发布包、源码安装、更新和数据目录。
- [配置指南](project:qq-cli-bridge/configuration)：白名单、各项设置和环境变量。
- [使用方法](project:qq-cli-bridge/usage)：日常运行、聊天命令、图片、Persona 和记忆。
- [技术架构](project:qq-cli-bridge/architecture)：消息路径、会话、存储和安全边界。
- [后端集成](project:qq-cli-bridge/backend-integration)：Claude Code 和 Codex 分别受到哪些限制。
- [故障排查](project:qq-cli-bridge/troubleshooting)和[常见问题](project:qq-cli-bridge/faq)：遇到问题时，或者决定使用之前。
