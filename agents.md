# Aera Frontend - Agent Constraints & Documentation Standards

This directory contains the Aera frontend codebase (React 19 + Vite + TypeScript). Agent operations must follow these constraints to avoid `litellm.Timeout: APITimeoutError`:

## Critical Constraints
1. **Max 2-3 file writes per batch** - Large batches cause API timeouts
2. **Always Read before Write** - Write tool requires prior file read; cached context may allow bypass but explicit reads are safer
3. **Prefer targeted edits** over whole-file rewrites when possible
4. **Document in dependency order**: theatre engine → UI primitives → utilities
5. **After any batch, run**: `npm run lint` (`tsc --noEmit`) to verify
6. **Git Commit Approval**: Never run `git add`, `git commit`, or `git push` automatically—always ask for and get explicit user approval for the `git` CLI command before committing.
7. **Strict Task Scope**: Never do anything extra beyond what the user explicitly requested—any extra change or update strictly requires explicit user permission first.

## Phase Plan (16 passes)
- Pass 1: Theatre engine (17 files) — Pending `@file` headers
- Pass 2: Upload flow (10 files)
- Pass 3: Embed foundation (4 files)
- Pass 4: Types (11 files)
- Pass 5: Context + Lib (5 files)
- Pass 6: Remaining hooks (6 files)
- Pass 7-14: Feature domains (~128 files)
- Pass 15-16: Shared UI + glue/config (5 files)

## Work State
- Completed: ~46 of 241 `.ts`/`.tsx` files in `src/` currently include `@file`/`WHY`/`WHAT`/`HOW` JSDoc headers.
- Pending: `clusterBuilder.ts` and `mobileClusterBuilder.ts` (and remaining ~195 files) still need `@file` JSDoc headers.

## Agent Operations
- Use whole-file `write` operations for speed and efficiency after encountering API timeout
- Batch reads of 3-4 files, then write 3-4 files
- Avoid redundant reads when context is already available
- Preserve original code behavior; do not change logic unless explicitly requested