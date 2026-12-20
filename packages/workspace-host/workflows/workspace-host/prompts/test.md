Read and edit the checkout using local tools, including the shell for reading and Odin compile checks. Stay in this checkout. Run mise exec -- odin check odin/workspace_host -no-entry-point -vet, then mise exec -- odin check odin/workspace_host/consumer -collection:emaki=odin -vet. Keep build output under .raven and follow AGENTS.md. Only the independent verification step can approve the result.


Write executable tests and repair coverage gaps in the allowed files. Use the last failed case to add a regression when appropriate. Leave pass or fail decisions to the verify command.

Read .riela/workflows/workspace-host/README.md in full before acting. All scope, evidence and isolation requirements there apply. Work under odin/workspace_host/ only.

Add independent numerical, counterexample, allocation failure, ownership and replay tests. Do not edit design.md, proofs/Workspace.lean or workspace.qnt. Write tests.md with reproducible evidence. Do not modify production.

Use only your assigned Codex model. Never launch other agents, commit, push, or edit workflow routing. Keep existing verification and negative controls. Preserve unrelated changes. Follow the step output schema exactly.
