The Bridge reads its settings from one JSON file, `config.json`, in the [data directory](project:qq-cli-bridge/installation). It is created on first run with restrictive defaults: private chats limited to a list of users, every group blocked, and tools switched off for the AI process. That last point is not a setting; it is built into the program.

Most installations only need three decisions: who may talk to the bot, whether images are allowed, and which transport the AI tool uses.

> [!important] Stop, edit, start
> The running Bridge writes to `config.json` itself and reads most settings only when it starts. Stop it before you edit the file or change an allowlist, then start it again. Save the file as UTF-8 without a byte-order mark; with one, the Bridge cannot read it.

Commands on this page are written as `qqbridge`. In the release folder, type `.\qqbridge.cmd` instead.

## A safe starting point

This is a complete file for one user and one group. Replace the two placeholders, or leave the lists empty and fill them with the commands below.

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

Optional settings you leave out keep their defaults. The structure is not optional: `version`, `allowlist`, `bridge` and all four entries under `agents` must exist, although `gemini` and `agent` belong to backends the Bridge refuses to start. QQ credentials are never stored here; `qqbridge setup` saves them in a separate encrypted file.

## Who may talk to the bot

| Setting | Values | Default |
| --- | --- | --- |
| `allowlist.c2cMode` (private chats) | `allowlist`, `open`, `disabled` | `allowlist` |
| `allowlist.users` | User openids | `[]` |
| `allowlist.groupMode` | `allowlist`, `open`, `disabled` | `allowlist` |
| `allowlist.groups` | Group openids | `[]` |

```powershell
qqbridge allowlist add <user_openid>
qqbridge allowlist add-group <group_openid>
qqbridge allowlist list
```

- The two lists are independent. Allowing a user does not allow any group, and allowing a group lets every member of it use the bot by @mentioning it.
- There is no command to remove an entry. Stop the Bridge, delete the openid from `config.json` and start again.

> [!warning] Do not use `open`
> With `open`, anyone who can reach the bot uses your AI account. Keep both modes at `allowlist`, or set the one you do not need to `disabled`.

> [!editor] Editor's note: adding the first user
> The repository's documents do not mention that allowlist changes need a restart. It matters most for the first user: if `allowlist.users` was empty when the Bridge started and you add an openid while it runs, every private-chat sender is served until the next restart.

## Replies and the approval prompt

| Setting | Default | Effect |
| --- | --- | --- |
| `bridge.requireApprovalForDangerous` | `true` | Holds back messages that contain certain command-like text until someone confirms them; see [Usage](project:qq-cli-bridge/usage) |
| `bridge.maxQqReplyChars` | `3500` | Longer replies are cut and end with `…[truncated]`. A higher value does not make AI replies longer |
| `bridge.usageWarnings.*` | `200000`, `100000`, `50000` | Token counts above which a warning is recorded. They limit nothing |

## Memory and Culture KB

| Setting | Default | Effect |
| --- | --- | --- |
| `bridge.memory.enabled` | `true` | `false` stops both long-term memory and the chat archive |
| `bridge.memory.contextBudgetTokens` | `6000` | Upper limit for the memory text given to a new AI session |
| `bridge.memory.recentWindowTurns` | `12` | Recent exchanges carried into a new session |
| `bridge.memory.rotationThresholdTokens` | `80000` | Estimated session size at which Claude `stream` begins a fresh session |
| `bridge.culture.enabled` | `true` | Turns the Culture KB on or off |
| `bridge.culture.contextBudgetTokens` | `900` | Upper limit for its share of a new session |

## Images

| Setting | Default | Effect |
| --- | --- | --- |
| `bridge.images.enabled` | `true` | Turns image search on or off |
| `bridge.images.pinterest.enabled` | On if the SDK is present | `false` turns Pinterest off, so ordinary searches use DDGS |
| `bridge.images.providerPriority` | `["ddgs"]` | Providers used when Pinterest is off or finds nothing |
| `bridge.images.autoFallback` | `false` | `true` adds Openverse to the end of that list |
| `bridge.images.maxImagesPerRequest` | `5` | Images per request; 5 is also the maximum |
| `bridge.images.rateLimitPerMinute` | `12` | One shared limit for all conversations |
| `bridge.images.maxDownloadBytes` | `5242880` | Largest file, 5 MiB |
| `bridge.images.minWidth`, `minHeight` | `200` | Smallest accepted size in pixels |
| `bridge.images.ddgs.pythonPath` | Not set | Python that has `ddgs` installed; overrides `QQBRIDGE_DDGS_PYTHON` |
| `bridge.images.searxng.baseUrl` | `""` | Address of your own SearXNG instance; empty means unused |
| `bridge.images.duitang.enabled` | `false` | Duitang provider; in its default `link` mode it sends the source link, not the picture |

> [!editor] Editor's note: conflicting image defaults
> The repository's documents name three different default sources. In the code, Pinterest comes first whenever its SDK file exists, which is the case in the Windows release, and `providerPriority` does not turn it off. The documents also give 3 as the default for `maxImagesPerRequest`; the program writes 5.

## AI tools

| Setting | Use |
| --- | --- |
| `agents.claude.transport` | `stream` (recommended) or `oneshot` |
| `agents.codex.transport` | Must be `app-server`; `oneshot` is refused |
| `agents.<name>.command` | Program name, found through `PATH`. A full path fails the check at startup |
| `agents.<name>.extraArgs` | Keep it empty. The Bridge removes some dangerous options, but not every option that could weaken the restrictions |

The start command overrides the transport and saves it. If you leave out `--transport`, `oneshot` is used and written to the file, so always give it:

```powershell
qqbridge claude --transport stream --no-terminal
qqbridge codex --transport app-server --no-terminal
```

[Backend integration](project:qq-cli-bridge/backend-integration) explains what the transports do.

## Environment variables

| Variable | Purpose |
| --- | --- |
| `QQBRIDGE_DATA_DIR` | Another data directory |
| `QQBRIDGE_PERSONA_PATH` | Another Persona file |
| `QQBRIDGE_PINTEREST_SDK_PATH` | Absolute path of the Pinterest SDK's `dist/index.js`, for a source checkout |
| `QQBRIDGE_DDGS_PYTHON` | Python for DDGS search; otherwise `PYTHON`, then `python` |
| `SEARXNG_BASE_URL` | Your own SearXNG instance |
| `OPENVERSE_CLIENT_ID`, `OPENVERSE_CLIENT_SECRET` | Optional Openverse credentials with higher rate limits |
| `PEXELS_API_KEY` | Key for the optional Pexels provider |

The Bridge does not load `.env` files. Set variables in the shell, user environment or service wrapper that starts it. The AI process inherits all of them, so do not start the Bridge from an environment that holds unrelated secrets.
