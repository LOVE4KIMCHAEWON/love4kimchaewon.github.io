安装 Bridge 有两种方式。只想运行机器人，用发布包：它自带 Node.js 和 Python，没有安装程序，也不会改动 `PATH`。想阅读、修改或构建代码，用源码安装。

无论哪种方式，你都要另外准备自己的 QQ 机器人，以及已登录的 Claude Code 或 Codex CLI，这两样都不包含在内。如果只想先得到一条回复，按[快速开始](project:qq-cli-bridge/getting-started)操作即可，本页补充细节。

## 环境要求

| 要求 | 发布包 | 源码安装 |
| --- | --- | --- |
| 操作系统 | Windows 10 或 11，x64 | 相同；Linux 和 macOS 不受支持，也没有测试过 |
| Node.js | 已包含（24.14.0） | 22.13 或更新版本 |
| Python（用于 DDGS 图片搜索） | 已包含（3.12.10，带 `ddgs`） | 可选：Python 3 和 `requirements-images.txt` |
| AI 工具 | Claude Code 或 Codex CLI，已安装、在 `PATH` 中，并用你自己的账号登录 | 相同 |
| QQ | 一个能在 [QQ 开放平台](https://q.qq.com/)上拥有机器人的账号，以及手机 QQ | 相同 |
| 网络 | 能访问外网 HTTPS；不需要入站端口 | 相同 |
| Git 和 npm | 不需要 | 需要 |

> [!editor] 编者注：Node.js 版本
> 仓库里的 `docs/MEMORY.md` 写的是 Node.js 22.5。README、`package.json` 和安装脚本要求的都是 22.13，脚本遇到更旧的版本会直接停止，所以应以 22.13 为准。

## 安装发布包

| 项目 | 值 |
| --- | --- |
| 文件 | [`qq-cli-bridge-windows-x64.zip`](https://github.com/LOVE4KIMCHAEWON/qq-cli-bridge/releases/download/v0.1.2/qq-cli-bridge-windows-x64.zip) |
| 版本 | [v0.1.2](https://github.com/LOVE4KIMCHAEWON/qq-cli-bridge/releases/tag/v0.1.2)，2026 年 12 月 7 日 |
| 大小 | 58,807,280 字节 |
| SHA-256 | `bbfeece85293340096e01f6330566376510ab1e4b4cc218650551049e2cbfb0b` |

1. 下载压缩包，在 PowerShell 里计算校验值，并与上表比对，大小写不影响。

   ```powershell
   Get-FileHash .\qq-cli-bridge-windows-x64.zip -Algorithm SHA256
   ```

2. 把整个压缩包解压到你自己的文件夹，不要直接在压缩包里运行。
3. 双击 `QQ CLI Bridge.cmd` 打开设置向导和菜单；或者在该文件夹里打开 PowerShell，使用命令行：

   ```powershell
   .\qqbridge.cmd --help
   .\qqbridge.cmd setup
   .\qqbridge.cmd status
   .\qqbridge.cmd claude --transport stream --no-terminal
   .\qqbridge.cmd verify-codex-restricted
   .\qqbridge.cmd codex --transport app-server --no-terminal
   .\qqbridge.cmd stop
   ```

在 PowerShell 里，开头的 `.\` 不能省略。发布包没有代码签名，Windows SmartScreen 可能会弹出警告。只有文件确实来自本项目的发布页、校验值也一致时，才继续运行。

```text title="发布包的内容"
QQ CLI Bridge.cmd        设置向导和菜单
qqbridge.cmd             完整的命令行
QUICKSTART.txt           简短说明
LICENSE.txt, THIRD-PARTY-NOTICES.txt, VERSION.txt
runtime\node\            Node.js 24.14.0
runtime\python\          CPython 3.12.10，带 ddgs
app\                     编译好的 Bridge、依赖库、启动器和文档
app\vendor\pinterest-unofficial\   Pinterest 访客 SDK
```

## 从源码安装

```powershell
git clone https://github.com/LOVE4KIMCHAEWON/qq-cli-bridge.git
cd qq-cli-bridge

# 检查 Node，然后执行 npm ci 和 npm run build
powershell -ExecutionPolicy Bypass -File .\scripts\install.ps1

# 在当前终端把 qqbridge 加入 PATH（或重新运行 install.ps1 -AddToUserPath）
$env:Path = "$PWD\bin;" + $env:Path

qqbridge setup                                   # 用手机 QQ 扫描二维码
qqbridge claude --transport stream --no-terminal # 启动 Bridge
```

加上 `-AddToUserPath`，脚本会把 `bin` 文件夹永久加入你的用户 `PATH`。不想用脚本，也可以手动构建：

```powershell
npm ci
npm run build
node dist\cli.js --help
```

`npm install -g .` 和 `npm link` 同样可用，装好后可以在任何位置运行 `qqbridge`。

源码安装要使用 DDGS 图片搜索，还需要多做一步。第二条命令是可选的自检：

```powershell
pip install -r requirements-images.txt     # 安装 ddgs>=9
python scripts/ddgs_images.py --query "cat" --max 3   # 可选的自检
```

源码里不包含 Pinterest SDK，所以在你设置 `QQBRIDGE_PINTEREST_SDK_PATH` 之前，图片搜索使用 DDGS，详见[配置指南](project:qq-cli-bridge/configuration)。

## 准备 AI 工具

- **Claude Code：** `claude --version` 要能在 PowerShell 里运行。先运行一次 `claude` 并登录，或者在启动 Bridge 的环境里设置 `ANTHROPIC_API_KEY`。
- **Codex CLI：** `codex --version` 要能运行。先执行 `codex login`，再执行 `qqbridge verify-codex-restricted`，后者会用你的账号发起三次简短的模型调用。它检查哪些内容，见[后端集成](project:qq-cli-bridge/backend-integration)。

设置向导用 `claude auth status` 或 `codex login status` 检查登录状态。启动命令本身只检查程序是否找得到。

## 数据目录

所有设置和存储的数据都放在发布包文件夹之外。源码安装则放在 `package.json` 旁边的 `data` 里。

| 安装方式 | 默认位置 |
| --- | --- |
| 发布包 | `%LOCALAPPDATA%\qq-cli-bridge\data` |
| 源码安装 | 仓库文件夹里的 `data` |

要换到别的位置，请在启动 Bridge 之前设置 `QQBRIDGE_DATA_DIR`。

```text title="数据目录的内容"
config.json              设置，不含 QQ 凭据
persona.md               Persona 文本
secrets/qq.enc.json      加密保存的 AppID 和 AppSecret
codex-qq-home/           隔离的 Codex 主目录，内有 auth.json 的明文副本
chat-runtime/            AI 进程的工作目录
memory/memory.sqlite     记忆和完整的聊天存档，明文
culture/culture.sqlite   文化词库
state/                   会话、模型选择、锁、验证标记
logs/                    qqbridge.log、usage.jsonl、inbound-events.jsonl
```

> [!warning] 不要公开这个文件夹
> 里面有登录信息和完整的聊天内容。不要提交到 Git，不要分享，也不要附在问题报告里。

保护 QQ 凭据的密钥由计算机名、Windows 用户名和文件夹路径推导而来。其中任何一项变了，例如你移动了文件夹，就要重新运行 `qqbridge setup`。

## 更新

1. 停止 Bridge。
2. 删除旧的发布包文件夹。
3. 把新版本解压到原来的位置并启动，数据目录会继续使用。

`.\qqbridge.cmd --version` 会显示已安装的版本。对于源码安装，仓库没有单独说明更新步骤；`install.ps1` 每次运行都会执行 `npm ci` 和 `npm run build`。

升级 Codex CLI 之后，请自己重新运行 `qqbridge verify-codex-restricted`：保存的验证结果不会记录当时测试的是哪个 Codex 版本。

## 卸载

删除发布包文件夹即可。如果连数据也要清除，再删除 `%LOCALAPPDATA%\qq-cli-bridge`，机器人绑定、设置、记忆和日志会一并消失。源码安装的这些数据都在 `data` 文件夹里。用过 `-AddToUserPath` 的话，还要从用户 `PATH` 里去掉 `bin` 那一项。
