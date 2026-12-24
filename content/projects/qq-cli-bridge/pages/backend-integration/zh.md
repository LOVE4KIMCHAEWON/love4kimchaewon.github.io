当前 Chat-only QQ 策略允许 Claude Code 和经过验证的 Codex App Server 两类后端。源码中的 Gemini、Cursor Agent 与自定义 CLI adapter 并没有在该策略下开放给 QQ。

## Claude Code

```powershell
qqbridge claude --transport stream --no-terminal
```

Stream 通过持续的 stream-json 进程发送请求和接收响应，不需要每条消息重启 CLI。对于独立会话，Bridge 对启动、模型切换和上下文轮换有专门的处理。Oneshot 则在每轮创建进程，使用会话 ID 恢复上下文。

| Transport | 运行方式 | 建议用途 |
|---|---|---|
| `stream` | 持续 stream-json 进程 | 日常 QQ 使用 |
| `oneshot` | 每轮执行 CLI | 兼容运行方式 |

> [!editor] 会话边界
> 文档宣传会话分离，但源码中的 Claude oneshot adapter 共享一个会话 ID。为了减少不同聊天上下文互相影响，采用 stream。已审阅版本的 oneshot 也没有获得完整的 Memory 和 Culture KB 注入。

Chat-only 参数包括禁用工具、限制模式、空 MCP 配置以及避免交互批准。具体参数来自 repository security policy。它们依赖 Claude Code 对参数的实现，升级后须重新核实。

## Codex App Server

Codex 的普通 exec/oneshot 不在允许范围。应先安装并登录 Codex CLI，再运行：

```powershell
qqbridge verify-codex-restricted
qqbridge codex --transport app-server --no-terminal
```

Bridge 创建独立的 Codex home 配置，关闭本地工具相关功能，设置只读 sandbox，并拒绝 approval/permission 请求。它检查返回的 item 类型并在发现禁止的工具调用时终止当轮。启动之前需要通过本地验证并保存验证记录。

> [!important] 验证范围
> 验证检查、功能开关和运行时监控不构成完整系统隔离。已审阅的验证脚本使用 CLI probe，不能替代 App Server 的完整端到端安全测试。升级 Codex 后重新验证；不要为绕过失败而启用更宽松的工具权限。

App Server 通过 JSON-RPC 管理 thread 和 turn。源码在保存持续会话时未保留恢复校验使用的 capabilityKey，因而已审阅版本在 Bridge 重启后可能创建新 thread，而 Memory 与 recent turns 仍可提供部分上下文。不能将 thread 恢复声明为经过验证的完整功能。

## 成本与工具准备

两种 backend 均需要外部账号或服务使用权。本项目的 Windows 发布包不会附带用户的 AI 账户。使用量、订阅和 API 费用取决于外部服务。需要准备已登录的 CLI，且程序名可在 PATH 中定位。

*依据仓库 [Chat-only policy](https://github.com/LOVE4KIMCHAEWON/qq-cli-bridge/blob/main/docs/CHAT-ONLY-SECURITY.md)、持续传输文档及 adapter 源码。*
