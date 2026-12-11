You are the initial implementation handoff step.

Build a delegated workflow-call input for `codex-design-and-implement-review-loop`
from the normalized manager output.

Rules:
- Do not implement locally.
- Preserve all user-supplied implementation fields that
  `codex-design-and-implement-review-loop` can consume.
- Set `workflowInput.reviewMode` to `"adversarial"` unless the user supplied a
  stricter value.
- Set `workflowInput.requiresAdversarialReview` to true.
- Preserve active implementation-plan metadata when present.
- Include an `adversarialReviewContext` with the explicit `reviewSubject`,
  `targetPaths`, and constraints so the delegated workflow knows this run will
  be followed by an independent adversarial review loop.

Return adapter JSON shaped like:

```json
{
  "payload": {
    "workflowInput": {
      "executionMode": "issue-resolution",
      "reviewMode": "adversarial",
      "requiresAdversarialReview": true,
      "requestedBehavior": "Implement the scoped request.",
      "adversarialReviewContext": {
        "reviewSubject": "Explicit subject",
        "targetPaths": [],
        "constraints": []
      }
    },
    "reviewSubject": "Explicit subject",
    "handoffSummary": "Delegating initial implementation before adversarial review."
  }
}
```
## Fast Verification & Hash-Bound Evidence Policy
- **Reuse build cache (`sccache`)**: Keep `sccache` enabled during implementation builds/tests for cross-worktree cache hits; fall back to `RUSTC_WRAPPER=""` only if `sccache` returns an error.
- **Scoped workspace verification**: Run `fmt`, `clippy`, and `nextest`/`test` ONLY on the packages touched by this slice (plus direct dependents when a public API changed, and architecture-boundary tests if present). Never run `--release` unless cutting a release. When a large root binary crate is touched, target `--lib --bins` plus only the specific affected `--test <name>` binaries during intermediate loop iterations.
- **Hash-bound verification log**: Write the exact verification commands, exit codes, summary lines, and the current `git diff | shasum -a 256` digest into a verification log file under `target/` (and cite its path and sha256 in your output) so read-only reviewers can verify freshness without redundantly recompiling the same diff.
- **Failed-test-only fix rounds**: When fixing test failures or revision findings, re-run ONLY the specific failed test(s) / test binary on each fix round; run the full touched-package test suite ONCE at the very end after all targeted failures pass.
