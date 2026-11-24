# Codebase Wiki Instructions

This directory (`docs/llm/`) holds the verified codebase wiki for `nexcart`.

## Evidence and verification rules

- Describe only verified current behavior grounded in current source code and tests in the working tree (including uncommitted changes). Never document proposed specs, plans, or unimplemented behavior here.
- Source code and tests are always authoritative over wiki pages. Verify material claims against current source before relying on or updating a page.
- Coverage status distinctions:
  - `[x]` — Verified against current source or tests read in the current run.
  - `[ ]` — Undocumented feature.
  - `[~]` — Must explicitly state whether it is a **`verification limit`** (checks remain incomplete or required evidence is inaccessible; the page may still be accurate and is not a refresh candidate) or a **`confirmed content gap`** (completed checks prove a material omission or contradiction against current source; a refresh candidate). Never treat these two states as equivalent, and never call unverified coverage current.
- Any existing `LOG.md` is legacy: do not create one, do not read or write it, and never use it or Git history/commit hashes to establish freshness.

## Structure and links

- Use standard relative Markdown links between wiki pages. Never link to process artifacts (such as `docs/agent-devkit/` files) from `docs/llm/`.
- Feature pages use `document-wiki`'s requirement format and register domain prefixes in the `## Requirement prefixes` table in [INDEX.md](INDEX.md) (and record removed/renamed IDs in `## Retired requirement IDs`).
- Every content page includes a `## Sources` section listing exact repository source/test paths and a `## Related` section when related pages exist.
- Create category folders (`architecture/`, `domains/`, `workflows/`, `integrations/`, `operations/`, `decisions/`) only when placing a real verified page there; never add empty placeholder folders or pages.
