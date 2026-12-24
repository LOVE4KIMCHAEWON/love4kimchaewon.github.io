First identify whether the failure is in QQ connectivity, local command routing, the AI CLI or an image provider. `/help` is a convenient dividing point because it does not require the AI.

| Symptom | What to check |
|---|---|
| `qqbridge` command not found | Use `.\qqbridge.cmd` in the Windows package; check build output and PATH for a source install |
| Claude or Codex command unavailable | Run each CLI's `--version` in a new terminal; check login state |
| Bridge already running | Use `qqbridge status` and stop your existing instance with `qqbridge stop` |
| No QQ connection | Check QR binding, network and logs; Agent ready can appear even before QQ connects |
| Private chat silent | Check user openid and allowlist, then restart after changes |
| Group chat silent | Check group allowlist, @mention and bot permissions in QQ |
| `/help` works but normal messages do not | Verify the selected AI CLI directly in a terminal, including model and account limits |
| Codex restricted verification fails | Re-verify with a compatible version and keep Chat-only restrictions intact |
| Image lookup fails | Check image configuration, provider installation and network; reduce request rate |

## Data path and credentials

Moving data or changing the hostname or Windows user may make stored credentials fail to decrypt. Their encryption is tied to the host environment. Run `qqbridge setup` again to bind QQ. Keep passwords and tokens out of bug reports.

## Logs

Inspect `logs/qqbridge.log` under the data directory for recent connection, adapter startup and errors. `state/runtime.json` stores a recent state snapshot, not a real-time process monitor. `logs/usage.jsonl` holds usage records.

When reporting a problem, provide the project and CLI versions, error message and reproduction steps without including openids, login files or conversation text. Use the repository's private reporting channel for security issues.

## Confirmation and access

If the older help text suggests slash-prefixed approvals that return an unknown command, consult the source-review note in [Usage](project:qq-cli-bridge/usage). Check whether a runtime-wide confirmation is pending. Stop the Bridge before changing access or data settings, then restart.

*Based on README, SECURITY.md, command routing and runtime source.*
