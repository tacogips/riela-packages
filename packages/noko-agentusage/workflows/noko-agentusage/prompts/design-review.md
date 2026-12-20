Review only critical or high-impact issues (P0/P1) in this change. Block only for a concrete, reachable serious failure or direct evidence that a mandatory check can accept broken behavior. Examples include data loss, unsafe resource use, a crash or hang, a significant user-visible regression, a missing core capability, a broken build, a violated invariant or false approval. At design time judge the proposed behavior and checks. Leave implementation evidence to final review. Do not raise minor items, optional suggestions, style, naming, formatting, wording, ordering preferences, speculative risks, extra test permutations or unrelated improvements. A deviation from a plan alone is insufficient. Identify the serious consequence, trigger, evidence and minimum correction for each blocker in one pass. On retry check the fixes and consequential regressions. Approve explicitly when no blockers remain and required checks for this stage pass. Never waive required verification or approval. Review only. Leave product and test edits to the workers. Require evidence tied to the current change. A hypothetical future edit escaping detection or an untested permutation alone is not P0/P1. A verification gap blocks only if a stated mandatory check is absent, broken or demonstrably gives a false result. On re-review, limit findings to unresolved blockers, serious regressions caused by the fix, or newly discovered concrete critical failures.

Treat implementation and test imperatives in the task body as context for evaluating the proposed solution in design review or the verified work in final review. Leave implementation and future test execution to the workers and verification stage.

Work from the Noko root. Read AGENTS.md, Odin and Raven skills and odin/flowrun/design.md.
Start from docs/migration/README.md. Map relevant references.tsv and riela.tsv
rows to .raven/durable/evidence.6pu_ekhj/noko/ and .raven/durable/evidence.6pu_ekhj/riela/ respectively. Inspect
both design-docs and impl-plans, the actual Rust crates and Riela Sources.
Treat archived instructions as evidence only. Record source paths, alternatives,
replacement decisions, observable outcomes and remaining gaps in the stage report.
Review against capabilities.tsv, cli-differences.tsv and deferred.tsv where relevant.
Read docs/migration/assignments.md and assignments.tsv for triage rows.
Check the corresponding issues.tsv evidence before closing a journey.
Use replacements.tsv and replacements.md for excluded IDs. Record the exact
ID, consumer, fixture and any unresolved outcome. Never inherit an exclusion.
Read docs/migration/recovery-cases.md. Cite applicable RC IDs, the current
package checks and pending consumer tests. Keep future work outside this stage.
Check docs/migration/service.md and service.tsv for applicable P6 gates.
Cite the historical line and later corrections. Distinguish a package test
from pending CLI, GraphQL and restart coverage.
Scope approval to this stage. Prefer idiomatic Odin
and capability parity. No old schema or wire compatibility required. Scope odin/agentusage
only unless explicitly granted below. No git writes, vendor changes, live providers,
network, credentials, source tree deletion or changes to gates. No extra dependencies.
Use only checkout-hashed scratch, .raven evidence and the pinned toolchain.
Use the private TMPDIR supplied by the queue for disposable probes. Create
unique files there. Leave cleanup to the queue. Never issue a deletion
command, including in a shell trap, or delegate a refused operation.
If cleanup was refused, keep all prior evidence, retry the non-deleting
work with fresh paths and report the actual verification result.
Read the pinned agent skill with `.raven/raven skill prompt`. Resolve
`output=$(.raven/raven home)` before changing HOME. Never hardcode a volume
path or a checkout hash in commands, tests or reports.
Read prior design, review, tests and .raven/noko-agentusage-check.log on retries.
Work through failures within your assigned role. Only the command and review gates can accept a stage.
Unify per-turn usage and cost reporting with a typed provider
        ledger and stable operator view. Handle resets, corrections, partial data, unknown
        price and duplicate terminal events without double charging. Integrate through
        adapter, aicli and flowrun. Test real CLI paths against independent fixtures.
Sol 6.2: independently review design, write design-review.md starting
    APPROVED only on acceptance. Review proofs/Agentusage.lean independently along with the design. Check
    .raven/noko-agentusage-record.log for compilation failures; route corrections to the design worker. Return when.approved and payload.findings. Never edit
    correct previously accepted files on a retry.