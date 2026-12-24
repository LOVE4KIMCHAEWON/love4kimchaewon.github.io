QQ CLI Bridge 是一个 Node.js 进程，将腾讯 QQ Bot 传输、消息分发与 AI CLI adapter 连接起来。适配器通过统一接口接收消息，不需要让 QQ 端直接控制本机的 shell 或开发工具。

![QQ CLI Bridge 消息路径示意](assets/architecture.svg "运行时结构 | 根据仓库 README 和源码重绘")

## 模块及消息流程

| 模块 | 主要工作 |
|---|---|
| `src/qq/transport.ts` | 官方 QQ Bot WebSocket 传输与扫码绑定后的凭据 |
| QQ middleware | 去重、文本净化、白名单、群聊 mention 检查 |
| `src/bridge/runtime.ts` | 会话分发、turn lock、确认逻辑、图片意图、上下文组装 |
| `src/commands/router.ts` | 本地聊天命令 |
| `src/adapters/`、`src/codex/` | Claude stream / oneshot 或受限 Codex App Server 接入 |
| `src/memory/`、`src/culture/` | SQLite 持久化记忆、聊天历史与 Culture KB |
| `src/security/` | 参数检查、限制策略、凭据存储与输出过滤 |

消息进入后，传输层先验证发送者。Bridge 识别命令或图片请求，在本地回复；普通文字按会话 ID 交给相应 adapter。通过 turn lock 串行化同一会话中的操作。AI 输出经过文本过滤后再通过 QQ transport 发送。

## 会话模型及存储

C2C 私聊的 ID 形如 `c2c:<openid>`；群聊使用 `group:<group_openid>`。模型偏好、记忆和持续会话由这些标识关联。

| 路径（相对于 data） | 内容 |
|---|---|
| `config.json` | 非密钥配置 |
| `persona.md` | Persona |
| `secrets/qq.enc.json` | 加密的 QQ 凭据 |
| `state/` | 模型偏好、持续会话标识与实例锁 |
| `memory/memory.sqlite` | 文字聊天档案、长期记忆 |
| `culture/culture.sqlite` | 文化知识库 |
| `codex-qq-home/` | Codex 隔离配置和登录文件 |
| `chat-runtime/` | AI CLI 工作目录 |
| `logs/` | 运行日志、用量记录与事件哈希日志 |

这些文件保存在本机。配置与日志目录都可能含敏感信息，不能作为公开项目素材。凭据使用 AES-256-GCM 封装，密钥与电脑名、用户名和数据路径相关，因此主要防止意外共享，不能抵御能够读取该账户文件的攻击者。

## 安全边界与已知差异

Bridge 采用应用层策略限制 AI，不提供完整 OS 沙箱。Claude 通过禁用工具等 CLI 参数运行；Codex 通过隔离配置、受限功能、只读沙箱配置、批准拒绝和运行时监控运行。应在升级后重新验证。

> [!editor] 源码审阅
> 架构文档称子进程收到经过过滤的环境变量。已审阅版本的 `spawnWithPlan()` 实际会将过滤结果合并到完整的 `process.env`，导致 Bridge 环境中的其他变量仍可能传入子进程。请从不含无关密钥的环境启动。这个问题需要在 Bridge 项目本身处理。

持久化减少重复启动 CLI 的需要，但并不保证 token 用量下降。不同 transport 对会话恢复亦有不同实现，详见[后端集成](project:qq-cli-bridge/backend-integration)。

*来源：[仓库架构文档](https://github.com/LOVE4KIMCHAEWON/qq-cli-bridge/blob/main/ARCHITECTURE.md)、SECURITY.md 与运行时源码。*
