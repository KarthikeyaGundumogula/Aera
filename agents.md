# Aera Frontend - Agent Constraints & Documentation Standards

This directory contains the Aera frontend codebase (React/Next.js). Agent operations must follow these constraints to avoid `litellm.Timeout: APITimeoutError`:

## Critical Constraints
1. **Max 2-3 file writes per batch** - Large batches cause API timeouts
2. **Always Read before Write** - Write tool requires prior file read; cached context may allow bypass but explicit reads are safer
3. **Prefer targeted edits** over whole-file rewrites when possible
4. **Document in dependency order**: theatre engine → UI primitives → utilities
5. **After any batch, run**: `npm run lint && npm run typecheck` to verify

## Phase Plan (16 passes)
- Pass 1: Theatre engine (17 files) — Currently in progress
- Pass 2: Upload flow (10 files)
- Pass 3: Embed foundation (4 files)
- Pass 4: Types (11 files)
- Pass 5: Context + Lib (5 files)
- Pass 6: Remaining hooks (6 files)
- Pass 7-14: Feature domains (~128 files)
- Pass 15-16: Shared UI + glue/config (5 files)

## Work State
- Completed: Phase 1 partially (clusterBuilder.ts, mobileClusterBuilder.ts file headers + key functions)
- In Progress: Continuing Phase 1 - documenting remaining Theatre component files
- Next: Phase 2 - Upload flow documentation

## Agent Operations
- Use whole-file `write` operations for speed and efficiency after encountering API timeout
- Batch reads of 3-4 files, then write 3-4 files
- Avoid redundant reads when context is already available
- Preserve original code behavior; do not change logic unless explicitly requested