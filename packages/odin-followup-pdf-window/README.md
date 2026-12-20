# odin-followup-pdf-window

Verify native PDF embedding in the Emaki rich editor.

Use an isolated migration checkout with the original history, initialized
submodules, Python 3, mise and the project's pinned toolchain. Native macOS
checks require an interactive session. The workflow edits that checkout.
Resolve the Raven build directory using the project's setup task before
running. Use a writable checkout and private scratch directory. No local
build paths, live sessions, credentials or existing approvals are included.

```sh
riela package install odin-followup-pdf-window
riela workflow validate odin-followup-pdf-window
riela workflow run odin-followup-pdf-window
```

Read the workflow prompts and command nodes before running. Design revisions
use Sol. Terra implements and tests. A failed verification or review routes
back to implementation. Check the verified route and explicit review verdict
before merging any changes.
