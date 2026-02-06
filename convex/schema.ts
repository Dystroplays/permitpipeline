import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
  // Raw + Normalized Permit Data (PRD Section 6.1)
  permits: defineTable({
    permitId: v.string(), // source-native permit ID
    sourceJurisdiction: v.string(), // e.g., "dallas_county", "plano"
    sourceUrl: v.optional(v.string()),
    issueDate: v.string(), // ISO date string (YYYY-MM-DD)
    permitType: v.optional(v.string()),
    address: v.string(),
    city: v.optional(v.string()),
    county: v.optional(v.string()),
    applicantName: v.string(), // raw applicant name from permit
    valuationRaw: v.optional(v.string()), // keep as string to preserve original format
    rawPayload: v.optional(v.any()), // original JSON blob for auditing
    createdAt: v.number(), // Unix timestamp
  })
    .index("by_jurisdiction", ["sourceJurisdiction"])
    .index("by_issue_date", ["issueDate"])
    .index("by_permit_id_jurisdiction", ["permitId", "sourceJurisdiction"]), // for idempotent upserts

  // Builder Entity (PRD Section 6.2)
  builders: defineTable({
    canonicalName: v.string(),
    nameVariants: v.array(v.string()), // all known name variations
    firstSeenDate: v.string(), // ISO date
    lastSeenDate: v.string(), // ISO date
    totalPermits: v.number(),
    jurisdictions: v.array(v.string()), // list of jurisdictions where builder has permits
    classification: v.union(
      v.literal("custom"),
      v.literal("production"),
      v.literal("unknown")
    ),
    manualStatus: v.optional(
      v.union(v.literal("good"), v.literal("trash"), v.literal("unsure"))
    ),
    manualReason: v.optional(v.string()), // required when manualStatus is set
    createdAt: v.number(),
  })
    .index("by_canonical_name", ["canonicalName"])
    .index("by_manual_status", ["manualStatus"])
    .index("by_classification", ["classification"]),

  // Permit ↔ Builder Link (PRD Section 6.3)
  permitBuilderLinks: defineTable({
    permitId: v.id("permits"),
    builderId: v.id("builders"),
    confidenceScore: v.optional(v.number()), // 0-1, best-effort matching score
  })
    .index("by_permit", ["permitId"])
    .index("by_builder", ["builderId"]),

  // Exclusion Log (PRD Section 6.4)
  exclusions: defineTable({
    entityType: v.union(v.literal("permit"), v.literal("builder")),
    entityId: v.string(), // string ID of the excluded entity
    exclusionReason: v.string(),
    excludedAt: v.number(), // Unix timestamp
  })
    .index("by_entity", ["entityType", "entityId"])
    .index("by_excluded_at", ["excludedAt"]),
});
