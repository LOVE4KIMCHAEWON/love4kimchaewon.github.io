Once the Bridge is running, send a message in QQ. Normal conversation is handled by the selected AI CLI. Some slash commands, image searches and memory operations are handled within the Bridge.

## Start and stop

From PowerShell in the installation directory:

```powershell
qqbridge claude --transport stream --no-terminal
qqbridge status
qqbridge stop
```

In the portable Windows release, replace `qqbridge` with `.\qqbridge.cmd`. To use Codex, complete [backend verification](project:qq-cli-bridge/backend-integration) and start with `qqbridge codex --transport app-server --no-terminal`. Ctrl+C also stops a running console instance. Specify the transport explicitly to avoid switching back to oneshot unintentionally.

## Private chats and groups

Private senders need to pass the user allowlist. Groups have their own allowlist and require the bot to be mentioned. Allowing a group lets its members trigger the bot, and group memory and context are shared. Restart the Bridge after editing allowlists. See [Configuration](project:qq-cli-bridge/configuration).

## Local commands

The Bridge interprets these commands itself; ordinary text reaches the AI.

| QQ message | Purpose |
|---|---|
| `/help` | Command help |
| `/model` | Inspect backend and current model |
| `/model <model-id>` | Select a model for the current conversation |
| `/model default` | Restore the default model preference |
| `/persona` | Persona status and reload hints |
| `/memory` | Active memories for this conversation |
| `/memory forget <id>` | Deactivate one memory |
| `/memory correct <id> <text>` | Correct a memory |
| `/memory clear` | Deactivate all active memories in this conversation |
| `/image <query>` | Search the configured image sources |

Supported model names depend on the backend and account entitlements.

## Confirmation prompts

When `bridge.requireApprovalForDangerous` is enabled, messages containing certain command-like text trigger a confirmation prompt. The check matches text patterns and does not provide OS-level isolation.

> [!editor] Difference between documentation and code
> In the reviewed version, the slash router consumes `/approve once` and `/deny` as unknown commands before the approval handler receives them. While awaiting a decision, plain text `approve once` or `deny` reaches the handler. A pending confirmation is shared across the Bridge runtime, including conversations. It is not a per-user authorization system.

## Images

`/image cat` or `/image --provider=ddgs guitar pedal` requests an image search. The Bridge selects, validates and sends results via QQ; it does not generate images with the AI. Some natural-language image requests are recognized as well. Provider, rate and file limits are listed in Configuration. Operators are responsible for the rights and suitability of shared results.

## Persona, Memory and Culture KB

- Persona defines tone and communication style in `data/persona.md`. Edit the UTF-8 file and the supported persistent transport reloads context according to its implementation.
- Memory keeps longer-term facts or preferences and a text archive. Explicit phrases such as “请记住：…” can submit a fact; use `/memory` to inspect and modify entries.
- Culture KB contains meanings, community expressions and corrections. Corrections are scoped to the conversation by default; the code also supports a global scope.

These sections are injected within a context budget during new sessions or rotations. A persistent process does not send the entire archive on every message. `/memory clear` deactivates active memories while the text archive remains in the local SQLite file.

*Based on the repository README, command router, runtime and the Memory and Culture documentation.*
