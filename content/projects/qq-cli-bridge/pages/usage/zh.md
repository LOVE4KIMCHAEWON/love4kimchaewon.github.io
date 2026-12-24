启动 Bridge 后可直接在 QQ 内发送消息。普通对话由已选择的 AI CLI 处理，一部分斜杠命令、图片查询和记忆则在 Bridge 进程内完成。

## 启动和关闭

在安装目录的 PowerShell 中：

```powershell
qqbridge claude --transport stream --no-terminal
qqbridge status
qqbridge stop
```

如果使用便携 Windows 发布包，将 `qqbridge` 换成 `.\qqbridge.cmd`。切换为 Codex 时，先完成[后端验证](project:qq-cli-bridge/backend-integration)，然后使用 `qqbridge codex --transport app-server --no-terminal`。运行中的窗口也可用 Ctrl+C 关闭。启动命令显式选择 transport，避免意外回到 oneshot。

## 私聊与群聊

私聊发送者必须通过用户白名单。群聊采用独立的群白名单，且消息需 @机器人。不要将“群已允许”理解为仅允许你本人使用：允许群后，所有成员均可以触发机器人，群记忆与上下文也共享。添加白名单后重新启动 Bridge，具体设置见[配置指南](project:qq-cli-bridge/configuration)。

## 本地聊天命令

以下命令由 Bridge 自己解释，普通文本才进入 AI：

| QQ 消息 | 用途 |
|---|---|
| `/help` | 显示命令帮助 |
| `/model` | 查看当前 backend 和模型 |
| `/model <model-id>` | 为当前对话选择模型 |
| `/model default` | 恢复默认模型偏好 |
| `/persona` | 查看 Persona 状态与重新加载提示 |
| `/memory` | 查看当前对话的活跃记忆 |
| `/memory forget <id>` | 停用一条记忆 |
| `/memory correct <id> <text>` | 修改指定记忆 |
| `/memory clear` | 停用当前对话所有活跃记忆 |
| `/image <query>` | 在已配置的图片服务上搜索图片 |

模型名称取决于实际 backend 及账户权限。不要凭空使用未被 CLI 支持的模型名。

## 确认提示

当 `bridge.requireApprovalForDangerous` 启用时，Bridge 会对包含命令式措辞的消息显示确认提示。它检查的是文字模式，无法代表操作系统级安全隔离。

> [!editor] 当前实现与文档差异
> 在已审阅的版本中，斜杠命令路由先处理 `/approve once` 和 `/deny`，因此它们会被判为未知命令。等待确认时，纯文字 `approve once` 或 `deny` 可以进入确认逻辑。确认是 Bridge 范围内共享的待处理状态，跨会话也会受影响。不要把它当作用户级权限系统。

## 分享图片

`/image cat` 或 `/image --provider=ddgs guitar pedal` 请求的是图片搜索。结果由 Bridge 选择、校验并通过 QQ 发送；此功能不调用 AI 图像生成。部分自然语言图片请求也可识别。图源、频率和文件大小限制见配置页。图片版权与适宜性需要由使用者判断。

## Persona、Memory 与 Culture KB

- Persona 是 `data/persona.md` 中的语气与交流风格设置。编辑 UTF-8 文件后，支持的持续传输会按实现重新加载上下文。
- Memory 保存对话中的长期事实或偏好以及文字历史。可用“请记住：……”显式提交事实，通过 `/memory` 检查和编辑。
- Culture KB 保存词语含义、社区表达方式与纠正。默认纠正作用于当前会话，源码支持标记全局范围。

这些资料在新会话或上下文轮换时按预算注入，持续进程不会在每次消息中重复发送完整历史。用 `/memory clear` 只会停用活跃记忆，文字档案仍存在于本地 SQLite 中。

*依据仓库 README、命令路由、运行时、MEMORY 与 CULTURE 文档。*
