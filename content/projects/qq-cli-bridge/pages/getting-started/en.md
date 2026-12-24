This is the shortest safe path from nothing to a first reply. It uses the Windows release package and Claude Code, and it keeps the default access settings, so only the QQ account that scans the setup code can talk to the bot.

To use Codex instead, choose it in step 2 of the wizard. The wizard then runs an extra safety check, described in [Backend integration](project:qq-cli-bridge/backend-integration).

> [!important] You need your own accounts
> The package contains neither a QQ bot nor an AI account. You need your own bot on the QQ Open Platform and your own Claude Code or Codex account. These are separate services with their own terms, usage limits and possible charges. Everyone you allow to talk to the bot uses your AI account.

## Before you start

- Windows 10 or 11, 64-bit.
- A QQ account that can own a bot on the [QQ Open Platform](https://q.qq.com/), and mobile QQ on your phone.
- Claude Code, installed and logged in. In a new PowerShell window, `claude --version` must print a version. If you have not logged in yet, run `claude` once and follow the prompt.

## 1. Download and check the package

Download `qq-cli-bridge-windows-x64.zip` from the [v0.1.2 release page](https://github.com/LOVE4KIMCHAEWON/qq-cli-bridge/releases/tag/v0.1.2). Then open PowerShell in the download folder and compute the checksum:

```powershell
Get-FileHash .\qq-cli-bridge-windows-x64.zip -Algorithm SHA256
```

The result must match this value. Upper or lower case makes no difference.

```text title="SHA-256 for v0.1.2"
bbfeece85293340096e01f6330566376510ab1e4b4cc218650551049e2cbfb0b
```

## 2. Run the setup wizard

Extract the whole zip into a folder you own; do not run it from inside the zip. Then double-click `QQ CLI Bridge.cmd`. The release is not code-signed, so Windows SmartScreen may warn you. Continue only if the file came from the release page and the checksum matched.

| Wizard step | What to do |
| --- | --- |
| `Step 1/4 — QQ Bot binding` | Press Enter, scan the QR code with mobile QQ and confirm on the phone |
| `Step 2/4 — AI backend` | Choose `1` for Claude Code; the wizard checks that it is installed and logged in |
| `Step 3/4 — Backend safety checks` | Nothing to do for Claude Code |
| `Step 4/4 — Image search (optional)` | Accept or skip the live test; chat works either way |

Watch the output of step 1. The line `Scanner openid added to allowlist: …` means that your QQ account may now talk to the bot. If you see `No openid returned by connector` instead, finish the wizard and then follow [If your openid was not added](#if-your-openid-was-not-added) at the end of this page.

## 3. Start the Bridge

Answer `y` to `Start the Bridge now?`. Later, open `QQ CLI Bridge.cmd` again and choose `1) Start Bridge`. You can also start it from PowerShell in the extracted folder:

```powershell
.\qqbridge.cmd claude --transport stream --no-terminal
```

Wait for the first of these lines:

```text title="Lines to look for"
[qqbridge] QQ connected
[qqbridge] Agent ready. session=…
[qqbridge] QQ-only mode. Press Ctrl+C to stop.
```

`QQ connected` is the one that counts, because the other two can appear even if the connection failed. A warning that the group allowlist is empty is normal: groups stay blocked until you allow one.

## 4. Send the first message

1. From the QQ account that scanned the code, send the bot `/help` in a private chat. The Bridge answers this itself, so a reply proves that the QQ side works.
2. Send an ordinary message, such as a greeting. This reply comes from Claude Code. If only `/help` works, the problem is on the AI side; run `claude` in a terminal and check that it answers there.

## 5. Stop the Bridge

Press `Ctrl+C` in its window, or run this from another PowerShell window in the same folder:

```powershell
.\qqbridge.cmd stop
```

## If your openid was not added

An openid is the identifier by which the QQ Bot API names a user or a group. Add yours by hand, in this order:

1. Start the Bridge and send the bot one private message. While the user list is empty, it answers `Access denied` and shows your openid.
2. Stop the Bridge.
3. Add the openid from the reply:

   ```powershell
   .\qqbridge.cmd allowlist add <user_openid>
   ```

4. Start the Bridge again and send another message.

> [!editor] Editor's note: do not skip step 2
> The repository's instructions do not mention this. If the user list was empty when the Bridge started, adding the first user while it is still running opens the bot to every private-chat sender until the next restart. Stop first, add the user, then start.

## Next steps

- [Usage](project:qq-cli-bridge/usage) covers groups, chat commands, images and memory.
- [Configuration](project:qq-cli-bridge/configuration) explains how to allow other people safely.
- [Troubleshooting](project:qq-cli-bridge/troubleshooting) lists common messages and their fixes.
