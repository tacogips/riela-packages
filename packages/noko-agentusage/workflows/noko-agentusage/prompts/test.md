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
For agentusage integration only, you may also edit production code and
regression tests in odin/adapter, odin/aicli, odin/flowrun and odin/codexturn.
Follow the reviewed contract through both linked CLI paths. Test accounting
refusal with and without --usage, uncertain provider outcomes, settlement at
the original ordinal and suppression of unverified answers. Preserve other
packages' designs, proofs, approval records and verification gates.
Terra 6.1: independently test the actual production code and failure paths.
    Add Odin tests, model.qnt (init, step, safe, and named _run tests), replay/ using production decisions, and check.py with
    strict exit status and tests.md. check.py must run Lean/Odin differential cases,
    allocation failures and pristine-mutant-restored controls. Keep proofs fixed.
    Riela command nodes run both Odin modes, Raven, replay and check.py.