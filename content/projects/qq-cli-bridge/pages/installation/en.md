There are two ways to install the Bridge. The release package is for running the bot: it brings its own Node.js and Python, has no installer and adds nothing to `PATH`. A source checkout is for reading, changing or building the code.

Either way you also need your own QQ bot and a logged-in Claude Code or Codex CLI, because neither is included. If you only want a first reply, follow [Getting started](project:qq-cli-bridge/getting-started); this page adds the details.

## Requirements

| Requirement | Release package | Source checkout |
| --- | --- | --- |
| Operating system | Windows 10 or 11, x64 | The same; Linux and macOS are neither supported nor tested |
| Node.js | Included (24.14.0) | 22.13 or newer |
| Python, for DDGS image search | Included (3.12.10 with `ddgs`) | Optional: Python 3 and `requirements-images.txt` |
| AI tool | Claude Code or Codex CLI, installed, on `PATH` and logged in with your own account | The same |
| QQ | An account that can own a bot on the [QQ Open Platform](https://q.qq.com/), and mobile QQ | The same |
| Network | Outbound HTTPS; no inbound port | The same |
| Git and npm | Not needed | Needed |

> [!editor] Editor's note: Node.js version
> `docs/MEMORY.md` in the repository asks for Node.js 22.5. The README, `package.json` and the install script all require 22.13, and the script stops on anything older, so 22.13 is the number to use.

## Install the release package

| Item | Value |
| --- | --- |
| File | [`qq-cli-bridge-windows-x64.zip`](https://github.com/LOVE4KIMCHAEWON/qq-cli-bridge/releases/download/v0.1.2/qq-cli-bridge-windows-x64.zip) |
| Version | [v0.1.2](https://github.com/LOVE4KIMCHAEWON/qq-cli-bridge/releases/tag/v0.1.2), 7 December 2026 |
| Size | 58,807,280 bytes |
| SHA-256 | `bbfeece85293340096e01f6330566376510ab1e4b4cc218650551049e2cbfb0b` |

1. Download the zip and compute its checksum in PowerShell. Compare the result with the value above; upper or lower case makes no difference.

   ```powershell
   Get-FileHash .\qq-cli-bridge-windows-x64.zip -Algorithm SHA256
   ```

2. Extract the whole zip into a folder you own. Do not run it from inside the zip.
3. Double-click `QQ CLI Bridge.cmd` for the setup wizard and menu, or open PowerShell in the folder and use the command line:

   ```powershell
   .\qqbridge.cmd --help
   .\qqbridge.cmd setup
   .\qqbridge.cmd status
   .\qqbridge.cmd claude --transport stream --no-terminal
   .\qqbridge.cmd verify-codex-restricted
   .\qqbridge.cmd codex --transport app-server --no-terminal
   .\qqbridge.cmd stop
   ```

PowerShell needs the leading `.\`. The release is not code-signed, so Windows SmartScreen may show a warning. Continue only if you downloaded the file from this project's releases page and the checksum matches.

```text title="Contents of the package"
QQ CLI Bridge.cmd        setup wizard and menu
qqbridge.cmd             full command line
QUICKSTART.txt           short guide
LICENSE.txt, THIRD-PARTY-NOTICES.txt, VERSION.txt
runtime\node\            Node.js 24.14.0
runtime\python\          CPython 3.12.10 with ddgs
app\                     compiled Bridge, libraries, launcher, documents
app\vendor\pinterest-unofficial\   Pinterest guest SDK
```

## Install from source

```powershell
git clone https://github.com/LOVE4KIMCHAEWON/qq-cli-bridge.git
cd qq-cli-bridge

# Checks Node, runs npm ci + npm run build
powershell -ExecutionPolicy Bypass -File .\scripts\install.ps1

# Put the qqbridge shim on PATH for this terminal (or re-run install.ps1 -AddToUserPath)
$env:Path = "$PWD\bin;" + $env:Path

qqbridge setup                                   # scan the QR code with mobile QQ
qqbridge claude --transport stream --no-terminal # start the bridge
```

With `-AddToUserPath`, the script adds the `bin` folder to your user `PATH` permanently. To install without the script, build by hand:

```powershell
npm ci
npm run build
node dist\cli.js --help
```

`npm install -g .` and `npm link` also work and make `qqbridge` available everywhere.

DDGS image search needs one more step in a source checkout. The second command is an optional self-test:

```powershell
pip install -r requirements-images.txt     # installs ddgs>=9
python scripts/ddgs_images.py --query "cat" --max 3   # optional self-test
```

A source checkout does not contain the Pinterest SDK, so image search uses DDGS until you set `QQBRIDGE_PINTEREST_SDK_PATH`; see [Configuration](project:qq-cli-bridge/configuration).

## Prepare the AI tool

- **Claude Code:** `claude --version` must work in PowerShell. Run `claude` once and log in, or set `ANTHROPIC_API_KEY` in the environment that starts the Bridge.
- **Codex CLI:** `codex --version` must work. Run `codex login`, then `qqbridge verify-codex-restricted`, which makes three short model calls on your account. [Backend integration](project:qq-cli-bridge/backend-integration) explains what it checks.

The setup wizard tests the login with `claude auth status` or `codex login status`. The start command itself only checks that the program can be found.

## Data directory

All settings and stored data live outside the release folder. A source checkout keeps them in `data` next to `package.json`.

| Installation | Default location |
| --- | --- |
| Release package | `%LOCALAPPDATA%\qq-cli-bridge\data` |
| Source checkout | `data` in the repository folder |

To use another place, set `QQBRIDGE_DATA_DIR` before you start the Bridge.

```text title="Contents of the data directory"
config.json              settings, without QQ credentials
persona.md               Persona text
secrets/qq.enc.json      encrypted AppID and AppSecret
codex-qq-home/           isolated Codex home, including a plain copy of auth.json
chat-runtime/            working directory of the AI process
memory/memory.sqlite     Memory and the full chat archive, as plain text
culture/culture.sqlite   Culture KB
state/                   sessions, model choices, locks, verification marker
logs/                    qqbridge.log, usage.jsonl, inbound-events.jsonl
```

> [!warning] Keep this folder private
> It holds login data and complete conversations. Never commit it, share it or attach it to a bug report.

The key that protects the QQ credentials is derived from the computer name, the Windows user name and the folder path. If one of them changes, for example because you moved the folder, run `qqbridge setup` again.

## Update

1. Stop the Bridge.
2. Delete the old release folder.
3. Extract the new release in its place and start it. The data directory is reused.

`.\qqbridge.cmd --version` prints the installed version. For a source checkout, the repository documents no separate procedure; `install.ps1` runs `npm ci` and `npm run build` each time you run it.

After upgrading the Codex CLI, run `qqbridge verify-codex-restricted` again yourself. The stored result does not record which Codex version was tested.

## Uninstall

Delete the release folder. To remove your data as well, delete `%LOCALAPPDATA%\qq-cli-bridge`; this erases the bot binding, settings, memory and logs. In a source checkout, all of this is in the `data` folder. If you used `-AddToUserPath`, also remove the `bin` entry from your user `PATH`.
