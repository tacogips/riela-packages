# noko-agentusage

Migrate Noko agent usage reporting and verify provider behavior.

Use an isolated migration checkout with the original history, initialized
submodules, Python 3, mise and the project's pinned toolchain. Native macOS
checks require an interactive session. The workflow edits that checkout.
Resolve the Raven build directory using the project's setup task before
running. Use a writable checkout and private scratch directory. No local
build paths, live sessions, credentials or existing approvals are included.

```sh
riela package install noko-agentusage
riela workflow validate noko-agentusage
riela workflow run noko-agentusage
```

Read the workflow prompts and command nodes before running. Design revisions
use gemini-4-neon through antigravity-agent. Terra implements and tests. A failed verification or review routes
back to implementation. Check the verified route and explicit review verdict
before merging any changes.
