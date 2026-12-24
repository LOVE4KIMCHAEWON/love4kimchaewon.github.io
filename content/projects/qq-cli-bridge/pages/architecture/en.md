QQ CLI Bridge is a Node.js process connecting the Tencent QQ Bot transport, message dispatch and AI CLI adapters. An adapter receives messages through a shared interface; QQ users are not given a direct host shell or development tool.

![QQ CLI Bridge message flow](assets/architecture.svg "Runtime structure | Redrawn from the repository README and source")

## Modules and message flow

| Module | Main responsibility |
|---|---|
| `src/qq/transport.ts` | Official QQ Bot WebSocket transport and credentials obtained after QR binding |
| QQ middleware | Deduplication, text sanitization, allowlists and group mention checks |
| `src/bridge/runtime.ts` | Conversation routing, turn locks, confirmation, image intent and context assembly |
| `src/commands/router.ts` | Local chat commands |
| `src/adapters/`, `src/codex/` | Claude stream/oneshot and restricted Codex App Server adapters |
| `src/memory/`, `src/culture/` | SQLite memory, conversation archive and Culture KB |
| `src/security/` | Argument checks, restriction policy, credential storage and output filtering |

The transport first validates the sender. The Bridge handles recognized commands or image requests locally. Ordinary text reaches the applicable adapter according to conversation identity. Turn locks serialize operations in a conversation, and the result passes through text filtering before QQ delivery.

## Conversation identities and data stores

A private-chat identity has the form `c2c:<openid>`. Group conversations use `group:<group_openid>`. Model preferences, memories and persistent sessions refer to these identities.

| Path relative to data | Contents |
|---|---|
| `config.json` | Non-secret configuration |
| `persona.md` | Persona |
| `secrets/qq.enc.json` | Encrypted QQ credentials |
| `state/` | Model preferences, persistent session IDs and instance lock |
| `memory/memory.sqlite` | Text archive and long-term memories |
| `culture/culture.sqlite` | Culture knowledge |
| `codex-qq-home/` | Isolated Codex configuration and authentication file |
| `chat-runtime/` | AI CLI working directory |
| `logs/` | Operational, usage and hashed event logs |

These files stay on the host. Configuration and logs may hold sensitive material and should not become public project assets. Credentials use AES-256-GCM with key derivation tied to the computer name, user name and data path. This mainly protects against accidental sharing and does not protect against an attacker who can read the host account's files.

## Security boundaries and known discrepancies

The Bridge restricts AI functionality at the application level. It does not provide a complete OS sandbox. Claude runs with tool-disable CLI options; Codex uses an isolated configuration, restricted features, read-only sandbox settings, approval rejection and runtime monitoring. Re-run verification after upgrades.

> [!editor] Source review
> The architecture describes a filtered environment for AI processes. In the reviewed implementation, `spawnWithPlan()` merges the filtered result over the full `process.env`, so unrelated Bridge environment variables may still reach the child. Start the Bridge in an environment free of unrelated secrets. This issue belongs to the Bridge project itself.

Persistence reduces repeated CLI process startup, while token usage needs measurement. Each transport also has different session-recovery behaviour. See [Backend integration](project:qq-cli-bridge/backend-integration).

*Sources: [repository architecture](https://github.com/LOVE4KIMCHAEWON/qq-cli-bridge/blob/main/ARCHITECTURE.md), SECURITY.md and runtime source.*
