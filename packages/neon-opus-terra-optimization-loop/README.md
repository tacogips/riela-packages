# neon-opus-terra-optimization-loop

Self-looping repository improvement, performance optimization, and crate/package restructuring workflow.

## Architecture

1. **`neon-audit`** (`antigravity-agent` / `gemini-4-neon`, `read-only`):
   Audits the repository across quality/architecture, performance, and crate/package restructuring, reads `target/opt-loop/history.md` to avoid repeats, and picks the single highest-impact cohesive slice.
2. **`opus-design`** (`claude-code-agent` / `claude-opus-5-5`, `workspace-write`):
   Inspects affected files and callers, updates `target/opt-loop/backlog.md`, and writes an exact slice plan with scoped verification commands to `target/opt-loop/current-slice-plan.md`.
3. **`terra-implement`** (`codex-agent` / `gpt-6.1-terra`, `danger-full-access`):
   Implements the plan cleanly, verifies with `sccache` enabled and targeted crate/test filters, writes hash-bound verification evidence (`target/opt-loop/verify-<slice_id>.log` + `git diff | shasum -a 256`), and logs completion in `target/opt-loop/history.md`.
4. **`neon-review`** (`antigravity-agent` / `gemini-4-neon`, `read-only`):
   Audits the diff and hash-bound verification log (avoiding redundant full rebuilds unless stale or suspect), looping back to `terra-implement` on `needs_revision` or to `neon-audit` on `continue_loop`.

## Usage

```bash
riela workflow run neon-opus-terra-optimization-loop \
  --max-steps 30 \
  --working-dir /path/to/repo \
  --output jsonl
```
