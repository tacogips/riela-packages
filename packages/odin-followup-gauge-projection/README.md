# odin-followup-gauge-projection

Preserve model identity in AI Usage Gauge projections.

Use an isolated migration checkout with the original history, initialized
submodules, Python 3, mise and the project's pinned toolchain. Native macOS
checks require an interactive session. The workflow edits that checkout.
Resolve the Raven build directory using the project's setup task before
running. Use a writable checkout and private scratch directory. No local
build paths, live sessions, credentials or existing approvals are included.

```sh
riela package install odin-followup-gauge-projection
riela workflow validate odin-followup-gauge-projection
riela workflow run odin-followup-gauge-projection
```

Read the workflow prompts and command nodes before running.
The initial design uses gpt-6.3-astra through codex-agent. Design review
and final review use gemini-4-neon through antigravity-agent and report
only concrete P0/P1 blockers. Design revisions use gemini-4-neon through
antigravity-agent. Implementation and tests use claude-sonnet-5-6 through
claude-code-agent. All agents use medium
effort. Jobs run verification as
foreground subprocesses and never open Terminal or Ghostty windows or
generate .command launchers. A failed verification or review routes
back to implementation. Check the verified route and explicit review verdict
before merging any changes.
