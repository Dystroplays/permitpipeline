# Permit Intelligence System — Phase 1 PRD

## Project Overview

**Project Name:** Permit Intelligence System (Internal v1)  
**Primary User:** Sales Rep (Founder)  
**Secondary User:** Assistant  
**Database:** Convex  
**Interface:** Spreadsheet output + lightweight admin UI  
**Priority:** Coverage quality over speed  

---

## 1. Problem Statement

Custom home builders in DFW—especially low-volume and exurban builders—are difficult to identify consistently. Existing permit aggregation tools optimize for volume and subscription gating, not trade-specific builder discovery or sales timing.

The goal is to build an internal system that continuously collects, normalizes, and stores single-family residential permit data, surfaces builders (not just permits), supports human-in-the-loop classification, and enables contextual outreach tied to real permit addresses.

---

## 2. Success Criteria

The system is successful if:

- A monthly spreadsheet can be generated reliably
- The spreadsheet enables **5 new builder conversations per month**
- Outreach references a **real permit address**
- The system improves over time via manual feedback
- All permit data is retained historically (multi-year)

---

## 3. Scope

### In Scope (Phase 1)

- DFW cities + counties (80% coverage acceptable)
- Single-family residential permits only
- Monthly ingestion cadence
- Builder discovery over urgency
- Manual review and feedback loop
- Convex-backed persistent storage
- Spreadsheet exports
- Lightweight admin UI

### Out of Scope (Phase 1)

- Real-time ingestion
- Daily alerts
- CRM automation
- Data enrichment (Apollo handled externally)
- Monetization or billing
- Public or multi-tenant access

---

## 4. Core User Stories

**US-1: Permit Discovery**  
As a sales rep, I want to see newly discovered builders pulling permits so I don’t miss low-volume custom builders.

**US-2: Contextual Outreach**  
As a sales rep, I want to reference a specific permit address when calling a builder.

**US-3: Builder Pattern Recognition**  
As a sales rep, I want to see builders rolled up across permits and jurisdictions.

**US-4: Human-in-the-Loop Learning**  
As a sales rep, I want to mark builders or permits as good/trash/unsure with a reason so the system improves.

**US-5: Transparency & Trust**  
As a sales rep, I want to see why a builder or permit was excluded.

---

## 5. Data Sources & Research (Critical)

### 5.1 Permit Data Research Requirements

Research and document:

- Common Texas municipal permit systems:
  - Accela
  - Tyler Technologies
  - EnerGov
  - ArcGIS Open Data portals
- Differences between:
  - City-issued permits
  - County-issued permits (unincorporated land)
- Data access formats:
  - CSV downloads
  - HTML tables
  - ArcGIS REST endpoints
  - Public search portals

**Deliverable:**  
Markdown document listing:
- Jurisdiction name
- System type
- Access method
- Automation feasibility (Manual / Semi / Automated)

---

## 6. Data Model (Convex)

### 6.1 Permit (Raw + Normalized)

Required fields:
- permit_id (source-native)
- source_jurisdiction
- source_url
- issue_date
- permit_type
- address
- city
- county
- applicant_name (raw)
- valuation_raw
- raw_payload (JSON)
- created_at

---

### 6.2 Builder Entity

Required fields:
- builder_id
- canonical_name
- name_variants[]
- first_seen_date
- last_seen_date
- total_permits
- jurisdictions[]
- classification (custom / production / unknown)
- manual_status (good / trash / unsure)
- manual_reason
- created_at

---

### 6.3 Permit ↔ Builder Link

- permit_id
- builder_id
- confidence_score (best-effort)

---

### 6.4 Exclusion Log

- entity_type (permit / builder)
- entity_id
- exclusion_reason
- excluded_at

---

## 7. Classification & Filtering Rules

### Hard Excludes

- Explicit production builder blacklist
- Extremely high-volume builders (~20+ permits/week)

Blacklist is user-maintained.

---

### Soft Signals (Never Auto-Exclude)

- "Custom" in builder name
- County-issued permits
- Valuation ≥ $750k (if non-default)
- Low annual permit volume
- Builder not seen previously

Soft signals are flags only and must not remove records automatically.

---

## 8. Human Feedback Loop (Required)

Admin UI must support:

- Marking builder or permit as:
  - Good
  - Trash
  - Unsure
- Requiring a reason for each classification
- Persisting feedback in the database
- Applying feedback to:
  - Builder classification
  - Future filtering
  - Excluded spreadsheet tab

This functionality is mandatory.

---

## 9. Outputs

### 9.1 Monthly Spreadsheet Export

**Tab 1: Permits (Primary Working Tab)**
- One row per permit
- Builder name
- Address or city
- Permit issue date
- Valuation (raw)
- Flags
- Notes

**Tab 2: Builder Rollup**
- Builder name
- Permit count (visible rolling window)
- First seen date
- Last seen date
- Jurisdictions
- Manual status

**Tab 3: Excluded**
- Builder or permit identifier
- Exclusion reason
- Date excluded

---

## 10. Admin UI (Lightweight)

Admin interface must support:
- Viewing permits
- Viewing builders
- Merging name variants
- Marking good/trash/unsure
- Triggering spreadsheet export

No design polish required.

---

## 11. Non-Functional Requirements

- Convex used for all persistence
- Raw permit data is never overwritten
- Ingestion must be idempotent
- Monthly batch execution
- System must tolerate missing or malformed fields

---

## 12. Phase 1 Milestones

1. Jurisdiction research completed
2. Convex schema implemented
3. Manual ingestion for 1–2 jurisdictions
4. Builder rollup logic functional
5. Spreadsheet export usable
6. Admin feedback loop operational

---

## 13. Explicit Non-Goals

The system should NOT:
- Implement monetization logic
- Perform contact enrichment
- Optimize prematurely for scale
- Introduce ML models
- Over-filter data

---

## 14. Deferred Decisions

- Daily or weekly ingestion cadence
- Alerting
- CRM synchronization
- Public productization
