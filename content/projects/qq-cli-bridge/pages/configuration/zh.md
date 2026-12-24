Bridge 的设置都在一个 JSON 文件里：[数据目录](project:qq-cli-bridge/installation)中的 `config.json`。它在首次运行时生成，默认值偏严格：私聊只限名单内的用户，所有群都被拦截，AI 进程的工具全部关闭。最后一项不是设置，而是写在程序里的。

多数情况下只需要做三个决定：谁可以和机器人说话，是否允许图片，以及 AI 工具使用哪种传输方式。

> [!important] 先停止，再修改，然后启动
> 运行中的 Bridge 自己也会写 `config.json`，而且多数设置只在启动时读取。编辑文件或修改白名单之前请先停止它，改完再启动。文件要保存为不带 BOM 的 UTF-8，带有 BOM 时 Bridge 无法读取。

本页的命令都写作 `qqbridge`。在发布包文件夹里，请改用 `.\qqbridge.cmd`。

## 一份安全的起始配置

下面是一份完整的文件，允许一个用户和一个群。请替换两个占位符；也可以先把列表留空，再用下文的命令添加。

```json title="config.json"
{
  "version": 1,
  "allowlist": {
    "c2cMode": "allowlist",
    "users": ["<user_openid>"],
    "groupMode": "allowlist",
    "groups": ["<group_openid>"]
  },
  "bridge": {
    "requireApprovalForDangerous": true,
    "maxQqReplyChars": 3500,
    "memory": { "enabled": true },
    "culture": { "enabled": true },
    "images": {
      "enabled": true,
      "providerPriority": ["ddgs"],
      "autoFallback": false,
      "maxImagesPerRequest": 3
    }
  },
  "agents": {
    "claude": { "transport": "stream" },
    "codex": { "transport": "app-server" },
    "gemini": {},
    "agent": {}
  }
}
```

没有写出的可选设置会使用默认值，但结构不能省：`version`、`allowlist`、`bridge` 以及 `agents` 下的四项都必须存在，尽管 `gemini` 和 `agent` 对应的后端会被 Bridge 拒绝启动。QQ 凭据不会保存在这里，`qqbridge setup` 会把它们写进另一个加密文件。

## 谁可以和机器人说话

| 设置 | 可选值 | 默认值 |
| --- | --- | --- |
| `allowlist.c2cMode`（私聊） | `allowlist`、`open`、`disabled` | `allowlist` |
| `allowlist.users` | 用户 openid | `[]` |
| `allowlist.groupMode`（群） | `allowlist`、`open`、`disabled` | `allowlist` |
| `allowlist.groups` | 群 openid | `[]` |

```powershell
qqbridge allowlist add <user_openid>
qqbridge allowlist add-group <group_openid>
qqbridge allowlist list
```

- 两份名单互相独立。允许某个用户，不等于允许任何群；允许某个群，则群里每个成员都可以通过 @ 使用机器人。
- 没有删除条目的命令。请停止 Bridge，从 `config.json` 里删掉对应的 openid，再重新启动。

> [!warning] 不要使用 `open`
> 设为 `open` 后，任何能联系到机器人的人都在使用你的 AI 账号。请让两个模式都保持 `allowlist`，用不到的那一项可以设为 `disabled`。

> [!editor] 编者注：添加第一个用户时
> 仓库文档没有说明修改白名单后需要重启。对第一个用户来说，这一点最要紧：如果 Bridge 启动时 `allowlist.users` 是空的，而你在它运行期间加入了一个 openid，那么在下次重启之前，任何人私聊机器人都会得到服务。

## 回复与确认提示

| 设置 | 默认值 | 作用 |
| --- | --- | --- |
| `bridge.requireApprovalForDangerous` | `true` | 消息里含有某些类似命令的文字时先拦下，等人确认后再处理，见[使用方法](project:qq-cli-bridge/usage) |
| `bridge.maxQqReplyChars` | `3500` | 更长的回复会被截断，并以 `…[truncated]` 结尾。调高这个值不会让 AI 的回复变长 |
| `bridge.usageWarnings.*` | `200000`、`100000`、`50000` | token 数超过这些值时记录一条警告，不起限制作用 |

## 记忆与文化词库

| 设置 | 默认值 | 作用 |
| --- | --- | --- |
| `bridge.memory.enabled` | `true` | 设为 `false` 会同时停用长期记忆和聊天存档 |
| `bridge.memory.contextBudgetTokens` | `6000` | 新的 AI 会话最多带入多少记忆文本 |
| `bridge.memory.recentWindowTurns` | `12` | 新会话带入最近多少轮对话 |
| `bridge.memory.rotationThresholdTokens` | `80000` | 会话的估算大小达到这个值时，Claude `stream` 会换用新会话 |
| `bridge.culture.enabled` | `true` | 启用或停用文化词库 |
| `bridge.culture.contextBudgetTokens` | `900` | 文化词库在新会话里最多占用多少 |

## 图片

| 设置 | 默认值 | 作用 |
| --- | --- | --- |
| `bridge.images.enabled` | `true` | 启用或停用图片搜索 |
| `bridge.images.pinterest.enabled` | SDK 存在时启用 | 设为 `false` 会关闭 Pinterest，普通搜索改用 DDGS |
| `bridge.images.providerPriority` | `["ddgs"]` | Pinterest 关闭或没有结果时使用的图源 |
| `bridge.images.autoFallback` | `false` | 设为 `true` 会在上述列表末尾加上 Openverse |
| `bridge.images.maxImagesPerRequest` | `5` | 每次请求的图片数，上限也是 5 |
| `bridge.images.rateLimitPerMinute` | `12` | 所有聊天共用的每分钟上限 |
| `bridge.images.maxDownloadBytes` | `5242880` | 单个文件的大小上限，即 5 MiB |
| `bridge.images.minWidth`、`minHeight` | `200` | 可接受的最小尺寸，单位为像素 |
| `bridge.images.ddgs.pythonPath` | 未设置 | 装有 `ddgs` 的 Python，优先于 `QQBRIDGE_DDGS_PYTHON` |
| `bridge.images.searxng.baseUrl` | `""` | 你自己的 SearXNG 实例地址，留空表示不使用 |
| `bridge.images.duitang.enabled` | `false` | 堆糖图源；默认的 `link` 模式只发送来源链接，不发送图片 |

> [!editor] 编者注：图片默认值的说法不一
> 关于默认图源，仓库文档给出了三种不同的说法。代码的实际行为是：只要 Pinterest 的 SDK 文件存在，就先用 Pinterest，Windows 发布包正是这种情况；`providerPriority` 并不能关闭它。文档还把 `maxImagesPerRequest` 的默认值写成 3，而程序实际写入的是 5。

## AI 工具

| 设置 | 用法 |
| --- | --- |
| `agents.claude.transport` | `stream`（推荐）或 `oneshot` |
| `agents.codex.transport` | 必须是 `app-server`，`oneshot` 会被拒绝 |
| `agents.<name>.command` | 程序名，通过 `PATH` 查找。填写完整路径会通不过启动检查 |
| `agents.<name>.extraArgs` | 请保持为空。Bridge 会去掉一部分危险选项，但并不能去掉所有会削弱限制的选项 |

启动命令会覆盖传输方式并写入文件。省略 `--transport` 时，使用并保存的是 `oneshot`，所以每次都要写明：

```powershell
qqbridge claude --transport stream --no-terminal
qqbridge codex --transport app-server --no-terminal
```

各种传输方式的区别见[后端集成](project:qq-cli-bridge/backend-integration)。

## 环境变量

| 变量 | 用途 |
| --- | --- |
| `QQBRIDGE_DATA_DIR` | 改用其他数据目录 |
| `QQBRIDGE_PERSONA_PATH` | 改用其他 Persona 文件 |
| `QQBRIDGE_PINTEREST_SDK_PATH` | Pinterest SDK 中 `dist/index.js` 的绝对路径，用于源码安装 |
| `QQBRIDGE_DDGS_PYTHON` | DDGS 搜索使用的 Python；未设置时依次尝试 `PYTHON` 和 `python` |
| `SEARXNG_BASE_URL` | 你自己的 SearXNG 实例 |
| `OPENVERSE_CLIENT_ID`、`OPENVERSE_CLIENT_SECRET` | 可选的 Openverse 凭据，可提高速率上限 |
| `PEXELS_API_KEY` | 可选图源 Pexels 的密钥 |

Bridge 不会读取 `.env` 文件，请在启动它的终端、用户环境或服务包装程序里设置变量。AI 进程会继承所有这些变量，所以不要在存有无关密钥的环境里启动 Bridge。
