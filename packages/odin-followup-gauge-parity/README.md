# odin-followup-gauge-parity

Audit AI Usage Gauge against pinned Rust behavior and repair missing Odin features with independent verification.

Use an isolated migration checkout with the original history, initialized
submodules, Python 3, mise and the project's pinned toolchain. Native macOS
checks require an interactive session. The workflow edits that checkout.
Resolve the Raven build directory using the project's setup task before
running. Use a writable checkout and private scratch directory. No local
build paths, live sessions, credentials or existing approvals are included.

```sh
riela package install odin-followup-gauge-parity
riela workflow validate odin-followup-gauge-parity
riela workflow run odin-followup-gauge-parity
```

The verification command derives its minimum case list from the pinned Git
history. The first verification log lists every required case. Supply
`tests/native_parity/run.py` with a fresh output directory and case IDs.
Each case must record independently derived expectations, actual observations
and actions. Native cases need before and after PNGs. Terminal and service
cases need a successful driver transcript. Read the design prompt for the
exact contract. Inspect evidence manually before accepting a migration.
Missing evidence fails the attempt even when other tests pass.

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
