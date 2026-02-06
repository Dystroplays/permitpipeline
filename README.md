# Permit Intelligence System

An internal system for collecting DFW residential permit data, identifying custom home builders, and enabling contextual sales outreach.

## Tech Stack

- **Frontend**: Next.js 16 (App Router)
- **Backend**: Convex
- **Styling**: Tailwind CSS
- **Export**: xlsx library for Excel/CSV

## Getting Started

### 1. Install Dependencies

```bash
npm install
```

### 2. Set Up Convex

Run the Convex development server (this will prompt you to log in):

```bash
npx convex dev
```

This will:
- Create a new Convex project (or connect to existing)
- Generate the `convex/_generated` files
- Create `.env.local` with your `NEXT_PUBLIC_CONVEX_URL`

### 3. Start Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) to see the app.

## Project Structure

```
permitpipeline/
├── convex/
│   ├── schema.ts           # Database schema
│   ├── permits.ts          # Permit CRUD + queries
│   ├── builders.ts         # Builder rollup + management
│   ├── exclusions.ts       # Exclusion log operations
│   └── exports.ts          # Export data preparation
├── src/
│   ├── app/
│   │   ├── page.tsx        # Dashboard
│   │   ├── permits/        # Permits list
│   │   ├── builders/       # Builders list + feedback
│   │   ├── upload/         # Manual data upload
│   │   └── export/         # Export generation
│   └── components/
│       └── Navigation.tsx
├── docs/
│   └── jurisdictions.md    # DFW permit source research
└── scripts/
    └── ingest/             # Per-jurisdiction ingestion scripts
```

## Features

### Dashboard
- Overview stats: total permits, builders, pending review
- Quick links to all sections

### Permits
- View all permits with filtering by jurisdiction and date
- See permit details and linked builders

### Builders
- View builder rollup with permit counts
- Set status: Good / Trash / Unsure (with required reason)
- See soft signals (custom name, low volume, county permit, high valuation)

### Upload
- Upload CSV or JSON permit files
- Auto-mapping of common column names
- Preview before import
- Idempotent ingestion (skips duplicates)

### Export
- Generate Excel (.xlsx) with 3 tabs:
  - Permits
  - Builder Rollup
  - Excluded
- Or export as 3 separate CSV files
- Filter by date range and exclude trashed builders

## Data Model

See [permit-pipeline.md](./permit-pipeline.md) for full PRD.

**Tables:**
- `permits` - Raw permit data with source jurisdiction
- `builders` - Normalized builder entities with name variants
- `permitBuilderLinks` - Many-to-many relationship
- `exclusions` - Audit log of excluded entities

## Deployment

Deploy to Vercel:

```bash
npx vercel
```

Make sure to:
1. Set `NEXT_PUBLIC_CONVEX_URL` in Vercel environment variables
2. Deploy Convex to production: `npx convex deploy`

## Jurisdiction Research

See [docs/jurisdictions.md](./docs/jurisdictions.md) for researched DFW permit data sources including:
- Collin County (Texas Open Data Portal)
- Dallas Open Data
- Fort Worth Open Data
- Frisco, Plano, McKinney, Prosper eTRAKiT portals
