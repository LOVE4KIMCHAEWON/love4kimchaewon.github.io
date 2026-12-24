The current Chat-only policy permits Claude Code and verified restricted Codex App Server. Gemini, Cursor Agent and custom CLI adapter code exists in the repository, but these backends are refused for QQ traffic under that policy.

## Claude Code

```powershell
qqbridge claude --transport stream --no-terminal
```

Stream sends requests and receives responses through a persistent stream-json process, avoiding a CLI restart each turn. The Bridge handles session startup, model switching and context rotation. Oneshot creates a process for each turn and resumes a session by its ID.

| Transport | Mechanism | Use |
|---|---|---|
| `stream` | Persistent stream-json process | Normal QQ use |
| `oneshot` | CLI process per turn | Compatibility mode |

> [!editor] Conversation boundary
> While the documentation describes separated conversations, the reviewed Claude oneshot adapter shares a session ID. Stream avoids that particular shared-session path. Oneshot in this version also does not receive the full Memory and Culture KB context.

Chat-only CLI options disable tools, use restricted mode and an empty MCP configuration, and avoid interactive permission prompts. These options depend on Claude Code honouring them. Re-check following upgrades.

## Codex App Server

Ordinary Codex exec/oneshot is outside the allowed Chat-only policy. After installing and signing in to Codex CLI, run:

```powershell
qqbridge verify-codex-restricted
qqbridge codex --transport app-server --no-terminal
```

The Bridge creates an isolated Codex home, disables local-tool features, sets a read-only sandbox configuration and rejects approval or permission requests. A runtime monitor checks returned item types and fails turns that attempt prohibited tools. Startup requires a recorded local verification.

> [!important] Verification scope
> The checks, feature flags and runtime monitor do not constitute full operating-system isolation. The reviewed verification script uses CLI probes and does not replace complete App Server end-to-end security testing. Re-run verification after Codex upgrades; do not weaken tool settings to bypass a failed check.

App Server uses JSON-RPC threads and turns. The reviewed persistent session writer does not preserve the capabilityKey required by the resume check, so after a Bridge restart it may create a new thread. Memory and recent turns can supply some context. Full thread recovery is not established by the repository tests.

## External accounts and cost

Both backends require their own account or service entitlement. The Windows release does not include an AI account. Subscription, usage limits and API charges depend on the external service. Install and sign in to the selected CLI, and ensure its program name is available on PATH.

*Based on the repository [Chat-only policy](https://github.com/LOVE4KIMCHAEWON/qq-cli-bridge/blob/main/docs/CHAT-ONLY-SECURITY.md), persistent transport documentation and adapter code.*
