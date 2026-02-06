# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
# Development - run both in separate terminals
npx convex dev          # Convex backend (generates types, syncs schema)
npm run dev             # Next.js frontend at http://localhost:3000

# Build & Deploy
npm run build           # Production build
npm run lint            # ESLint
npx convex deploy       # Deploy Convex to production
```

## Architecture

**Stack**: Next.js 16 (App Router) + Convex (backend) + Tailwind CSS

### Convex Backend (`convex/`)

All database logic lives in Convex. The schema defines 4 tables:
- `permits` - Raw permit data from jurisdictions
- `builders` - Normalized builder entities with name variants rollup
- `permitBuilderLinks` - Many-to-many relationship with confidence scores
- `exclusions` - Audit log for trashed entities

**Key patterns:**
- Queries and mutations use Convex validators (`v.string()`, `v.optional()`, etc.)
- Import from `./_generated/server` for `query`/`mutation`
- Import from `./_generated/api` for client-side `api` object
- Import `Id<"tablename">` from `./_generated/dataModel` for typed IDs

**Builder rollup logic** (`convex/builders.ts`): When permits are ingested, `upsertBuilder` normalizes applicant names, matches to existing builders, and updates stats (total permits, jurisdictions, date range).

### Frontend (`src/app/`)

Next.js App Router with client components using Convex React hooks:
- `useQuery(api.module.functionName)` - reactive queries
- `useMutation(api.module.functionName)` - mutations

Pages: Dashboard (`/`), Permits (`/permits`), Builders (`/builders`), Upload (`/upload`), Export (`/export`)

### Data Flow

1. **Ingestion**: Upload page parses CSV/JSON → `createPermitsBatch` mutation → `upsertBuilder` for each permit
2. **Review**: Builders page shows rollup → user sets Good/Trash/Unsure status with reason
3. **Export**: Export page queries data → generates Excel/CSV client-side using xlsx library

## Convex Type Generation

After modifying `convex/schema.ts`, run `npx convex dev` to regenerate types in `convex/_generated/`. The generated files are gitignored but required for builds—Convex generates them automatically.
