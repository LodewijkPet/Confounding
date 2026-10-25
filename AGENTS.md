# Grijs Gebied / Confounding

This folder is the canonical source of one independent teaching application.
Preserve the four existing learning routes, synthetic simulation, tests and
working layout. The parent Epi-skills folder is a local project container.
Do not incorporate sibling courses, course years or other project sources.

<!-- project-storage-policy:start -->
## Project storage and GitHub

Read the shared [project storage policy](../../../_Admin/project-standards/POLICY.md)
and this project's `project-policy.json` before organizing, staging or uploading.
On another workstation, use the POLICY.md in the project-standards checkout.
Preserve the existing remote and public visibility. Review the content of each
new upload candidate; the explicit allowlist does not approve future versions
without review.

Keep private material, credentials, runtime files, reports and superseded or
uncertain source versions local. Preserve current locations and local bytes.
Verify a current separate backup and a representative restore before historical
moves, recording any recoverable changes in ignored `local-state/`.

Use `npm ci` for clean setup and `npm test` for the existing build, route-rendering
and synthetic statistical checks. `build/sites-vite-plugin.ts` is source, while
`dist/`, `.vinext/` and `.wrangler/` contain generated/runtime state.
No live integrations, deployment or mail/calendar writes are needed for checks.

Before upload, fetch the existing destination branch, verify identity/visibility,
inspect exact staged paths/content and run the shared `project_audit.py audit`
against the index and outgoing commits with `--base <verified-remote-SHA>`.
Re-audit after committing, push only reviewed work and read back the exact remote
SHA and visibility. Selected upload is authorized after these checks pass.
Do not rewrite history, force-push, change visibility or start other project work.
Preserve any Overview-generated synchronization blocks added to these instructions.
<!-- project-storage-policy:end -->
