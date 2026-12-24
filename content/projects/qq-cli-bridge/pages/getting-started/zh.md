这是从零开始、得到第一条回复的最短安全路径。这里使用 Windows 发布包和 Claude Code，并保留默认的访问设置，因此只有扫码绑定的那个 QQ 账号能和机器人说话。

如果想用 Codex，在向导的第 2 步选择它即可。向导会多做一次安全检查，详见[后端集成](project:qq-cli-bridge/backend-integration)。

> [!important] 需要你自己的账号
> 发布包里既没有 QQ 机器人，也没有 AI 账号。你需要在 QQ 开放平台上有自己的机器人，并有自己的 Claude Code 或 Codex 账号。这些都是独立的服务，有各自的条款、用量限制和可能产生的费用。你允许谁和机器人聊天，谁就在使用你的 AI 账号。

## 开始之前

- 64 位的 Windows 10 或 11。
- 一个能在 [QQ 开放平台](https://q.qq.com/)上拥有机器人的 QQ 账号，手机上装有手机 QQ。
- 已安装并登录的 Claude Code。新开一个 PowerShell 窗口，运行 `claude --version` 应当能显示版本号。如果还没登录，先运行一次 `claude`，按提示登录。

## 1. 下载并校验发布包

从 [v0.1.2 发布页](https://github.com/LOVE4KIMCHAEWON/qq-cli-bridge/releases/tag/v0.1.2)下载 `qq-cli-bridge-windows-x64.zip`，然后在下载目录里打开 PowerShell，计算校验值：

```powershell
Get-FileHash .\qq-cli-bridge-windows-x64.zip -Algorithm SHA256
```

结果必须与下面的值一致，大小写不影响。

```text title="v0.1.2 的 SHA-256"
bbfeece85293340096e01f6330566376510ab1e4b4cc218650551049e2cbfb0b
```

## 2. 运行设置向导

把整个压缩包解压到你自己的文件夹，不要直接在压缩包里运行，然后双击 `QQ CLI Bridge.cmd`。发布包没有代码签名，Windows SmartScreen 可能会弹出警告。只有文件确实来自发布页、校验值也一致时，才选择继续运行。

| 向导步骤 | 你要做的事 |
| --- | --- |
| `Step 1/4 — QQ Bot binding`（绑定 QQ 机器人） | 按回车，用手机 QQ 扫描二维码，并在手机上确认 |
| `Step 2/4 — AI backend`（选择 AI 后端） | 输入 `1` 选择 Claude Code，向导会检查它是否已安装并登录 |
| `Step 3/4 — Backend safety checks`（后端安全检查） | 使用 Claude Code 时无需操作 |
| `Step 4/4 — Image search (optional)`（图片搜索，可选） | 可以做联网测试，也可以跳过，不影响聊天 |

留意第 1 步的输出。出现 `Scanner openid added to allowlist: …`，说明你的 QQ 账号已经可以和机器人说话。如果看到的是 `No openid returned by connector`，请先走完向导，再按本页末尾的[如果你的 openid 没有被加入](#如果你的-openid-没有被加入)处理。

## 3. 启动 Bridge

在 `Start the Bridge now?` 处回答 `y`。以后再启动时，重新打开 `QQ CLI Bridge.cmd`，选择 `1) Start Bridge`（启动 Bridge）。也可以在解压后的文件夹里用 PowerShell 启动：

```powershell
.\qqbridge.cmd claude --transport stream --no-terminal
```

等待下面的第一行出现：

```text title="需要留意的输出"
[qqbridge] QQ connected
[qqbridge] Agent ready. session=…
[qqbridge] QQ-only mode. Press Ctrl+C to stop.
```

关键是 `QQ connected`，因为即使连接失败，后两行也可能出现。提示群白名单为空的警告是正常的：在你放行某个群之前，所有群都处于拦截状态。

## 4. 发送第一条消息

1. 用扫码的那个 QQ 账号私聊机器人，发送 `/help`。这条命令由 Bridge 自己回答，收到回复就说明 QQ 这一侧是通的。
2. 再发一条普通消息，比如打个招呼。这次的回复来自 Claude Code。如果只有 `/help` 有回复，问题就在 AI 这一侧：在终端里运行 `claude`，确认它能正常回答。

## 5. 停止 Bridge

在它的窗口里按 `Ctrl+C`，或者在同一文件夹里另开一个 PowerShell 窗口运行：

```powershell
.\qqbridge.cmd stop
```

## 如果你的 openid 没有被加入

openid 是 QQ 机器人 API 用来指代某个用户或某个群的标识。请按下面的顺序手动加入你自己的 openid：

1. 启动 Bridge，私聊机器人发一条消息。在用户白名单为空时，它会回复 `Access denied`，并显示你的 openid。
2. 停止 Bridge。
3. 把回复里的 openid 加入白名单：

   ```powershell
   .\qqbridge.cmd allowlist add <user_openid>
   ```

4. 重新启动 Bridge，再发一条消息。

> [!editor] 编者注：不要省略第 2 步
> 仓库的说明没有提到这一点。如果 Bridge 启动时用户白名单是空的，在它运行期间加入第一个用户，会让机器人对所有私聊用户开放，直到下次重启。请先停止，再加入，最后启动。

## 下一步

- [使用方法](project:qq-cli-bridge/usage)介绍群聊、聊天命令、图片和记忆。
- [配置指南](project:qq-cli-bridge/configuration)说明怎样安全地允许其他人使用。
- [故障排查](project:qq-cli-bridge/troubleshooting)列出常见提示和处理办法。
