import { v } from "convex/values";
import { mutation, query } from "./_generated/server";

// Create a new permit (idempotent by permitId + sourceJurisdiction)
export const createPermit = mutation({
  args: {
    permitId: v.string(),
    sourceJurisdiction: v.string(),
    sourceUrl: v.optional(v.string()),
    issueDate: v.string(),
    permitType: v.optional(v.string()),
    address: v.string(),
    city: v.optional(v.string()),
    county: v.optional(v.string()),
    applicantName: v.string(),
    valuationRaw: v.optional(v.string()),
    rawPayload: v.optional(v.any()),
  },
  handler: async (ctx, args) => {
    // Check for existing permit (idempotent)
    const existing = await ctx.db
      .query("permits")
      .withIndex("by_permit_id_jurisdiction", (q) =>
        q.eq("permitId", args.permitId).eq("sourceJurisdiction", args.sourceJurisdiction)
      )
      .first();

    if (existing) {
      return { success: false, reason: "duplicate", id: existing._id };
    }

    const id = await ctx.db.insert("permits", {
      ...args,
      createdAt: Date.now(),
    });

    return { success: true, id };
  },
});

// Batch create permits
export const createPermitsBatch = mutation({
  args: {
    permits: v.array(
      v.object({
        permitId: v.string(),
        sourceJurisdiction: v.string(),
        sourceUrl: v.optional(v.string()),
        issueDate: v.string(),
        permitType: v.optional(v.string()),
        address: v.string(),
        city: v.optional(v.string()),
        county: v.optional(v.string()),
        applicantName: v.string(),
        valuationRaw: v.optional(v.string()),
        rawPayload: v.optional(v.any()),
      })
    ),
  },
  handler: async (ctx, args) => {
    const results = {
      added: 0,
      skipped: 0,
      errors: [] as string[],
    };

    for (const permit of args.permits) {
      try {
        const existing = await ctx.db
          .query("permits")
          .withIndex("by_permit_id_jurisdiction", (q) =>
            q.eq("permitId", permit.permitId).eq("sourceJurisdiction", permit.sourceJurisdiction)
          )
          .first();

        if (existing) {
          results.skipped++;
        } else {
          await ctx.db.insert("permits", {
            ...permit,
            createdAt: Date.now(),
          });
          results.added++;
        }
      } catch (error) {
        results.errors.push(`Failed to insert permit ${permit.permitId}: ${error}`);
      }
    }

    return results;
  },
});

// List permits with optional filters
export const listPermits = query({
  args: {
    jurisdiction: v.optional(v.string()),
    startDate: v.optional(v.string()),
    endDate: v.optional(v.string()),
    limit: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    // Collect all permits and filter in-memory
    let permits = await ctx.db.query("permits").collect();

    // Filter by jurisdiction
    if (args.jurisdiction) {
      permits = permits.filter((p) => p.sourceJurisdiction === args.jurisdiction);
    }

    // Filter by date range
    if (args.startDate) {
      permits = permits.filter((p) => p.issueDate >= args.startDate!);
    }
    if (args.endDate) {
      permits = permits.filter((p) => p.issueDate <= args.endDate!);
    }

    // Sort by issue date descending
    permits.sort((a, b) => b.issueDate.localeCompare(a.issueDate));

    // Apply limit
    if (args.limit) {
      permits = permits.slice(0, args.limit);
    }

    return permits;
  },
});

// Get a single permit by ID
export const getPermit = query({
  args: { id: v.id("permits") },
  handler: async (ctx, args) => {
    return await ctx.db.get(args.id);
  },
});

// Get permits for a specific builder
export const getPermitsForBuilder = query({
  args: { builderId: v.id("builders") },
  handler: async (ctx, args) => {
    const links = await ctx.db
      .query("permitBuilderLinks")
      .withIndex("by_builder", (q) => q.eq("builderId", args.builderId))
      .collect();

    const permits = await Promise.all(
      links.map(async (link) => {
        const permit = await ctx.db.get(link.permitId);
        return permit ? { ...permit, confidenceScore: link.confidenceScore } : null;
      })
    );

    return permits.filter(Boolean);
  },
});

// Get total permit count
export const getPermitCount = query({
  args: {},
  handler: async (ctx) => {
    const permits = await ctx.db.query("permits").collect();
    return permits.length;
  },
});

// Get unique jurisdictions
export const getJurisdictions = query({
  args: {},
  handler: async (ctx) => {
    const permits = await ctx.db.query("permits").collect();
    const jurisdictions = [...new Set(permits.map((p) => p.sourceJurisdiction))];
    return jurisdictions.sort();
  },
});
