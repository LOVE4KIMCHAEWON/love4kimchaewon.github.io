首先确认故障位于 QQ 连接、本地命令路由、AI CLI 或图片服务中的哪一环。`/help` 不依赖 AI，因此它是一个容易观察的分界点。

| 症状 | 排查 |
|---|---|
| 找不到 `qqbridge` 命令 | 发布包使用 `.\qqbridge.cmd`；源码安装检查构建输出和 PATH |
| 找不到 Claude 或 Codex | 打开新终端，运行相应 CLI 的 `--version`，确认登录状态 |
| Bridge 已运行 | 执行 `qqbridge status`，在确认是自己的实例后使用 `qqbridge stop` |
| 无 QQ 连接 | 检查扫码绑定、网络及日志；连接失败时仅看到 Agent ready 也可能发生 |
| 私聊无回复 | 检查 user openid 与白名单设置，修改后重启 |
| 群聊无回复 | 检查群白名单、@mention 和 QQ Bot 自身权限 |
| `/help` 有回复，普通消息无回复 | 直接在终端验证选定 AI CLI 能否工作；检查模型或账户用量限制 |
| Codex 安全验证失败 | 在兼容版本上重新验证；保持 Chat-only 限制 |
| 图片查询失败 | 确认图片功能启用、对应 provider 安装及网络，减少请求频率 |

## 数据目录与凭据

移动数据目录或更换主机名、Windows 用户后，原凭据可能无法解密。因为加密与本机环境相关，需要重新执行 `qqbridge setup` 并绑定 QQ。不要将密码或 token 放到公开故障报告中。

## 排查日志

从数据目录中的 `logs/qqbridge.log` 查看最近连接、adapter 启动和错误信息。`state/runtime.json` 保存近期状态信息，不等同于实时进程检测。`logs/usage.jsonl` 用于查看后端用量记录。

在对外报告故障时提供项目版本、CLI 版本、具体错误与复现步骤，隐去 openid、登录文件和聊天文字。安全相关问题使用仓库私密报告渠道。

## 确认提示和权限

如果旧版帮助提示发送斜杠确认命令，但收到未知命令提示，参见[使用方法](project:qq-cli-bridge/usage)中的源码差异记录。检查是否有全局待确认消息；数据与访问设置应在 Bridge 停止时修改，再重新启动。

*参考仓库 README、SECURITY.md、命令与运行时源码。*
