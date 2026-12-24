These questions cover external services, QQ access, conversation state and memory, and the scope of verification. Consult the configuration and backend integration guides when deploying the Bridge.

## Is the project free?

The repository contains the Bridge source and release under its published license terms. The QQ Bot platform, Claude Code, Codex and optional image providers may have separate account requirements, limits or charges. Bring your own service accounts.

## Can QQ users remotely execute code or control the computer?

The QQ workflow is designed for Chat-only interaction. Claude runs with tools disabled and Codex uses verified restricted App Server. See [Backend integration](project:qq-cli-bridge/backend-integration). These application-level measures need rechecking after upgrades.

## Can everyone in an allowed group use it?

Allowing a group permits members to trigger messages by mentioning the bot. Context and memory are stored by group. For personal use, retain a private-chat allowlist and leave groups disabled or their allowlist empty.

## Does changing Persona erase conversation history?

Persona, session state and long-term memory are separate. The supported stream transport can reload Persona while using existing session context. Keep lasting facts in Memory and editing style in Persona.

## Does `/memory clear` delete the chat archive?

It deactivates active long-term memories for the conversation. Text can remain in the archive within `memory/memory.sqlite`. For comprehensive cleanup, stop the Bridge, back up any data you need, and follow the repository's data-storage documentation. Avoid deleting an active database.

## Can it generate images or stream music?

The documented image feature performs Bridge-owned search and sharing. AI image generation tools are outside the Chat-only policy, and the project does not provide QQ audio streaming.

## Has every real QQ workflow been tested?

The repository includes automated tests and a manual end-to-end checklist. The reviewed evidence does not record completion of every live QQ scenario. These pages describe implemented mechanisms and the verification scope recorded in the repository.

*Based on README, SECURITY.md, TESTING.md and Memory documentation.*
