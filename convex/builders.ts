import { v } from "convex/values";
import { mutation, query } from "./_generated/server";

// Normalize a builder name for matching
function normalizeName(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^\w\s]/g, "") // remove punctuation
    .replace(/\s+/g, " ") // normalize whitespace
    .trim();
}

// Upsert a builder from permit applicant name
export const upsertBuilder = mutation({
  args: {
    applicantName: v.string(),
    permitId: v.id("permits"),
    issueDate: v.string(),
    jurisdiction: v.string(),
  },
  handler: async (ctx, args) => {
    const normalized = normalizeName(args.applicantName);

    // Look for existing builder by canonical name or variants
    const allBuilders = await ctx.db.query("builders").collect();
    let matchedBuilder = allBuilders.find(
      (b) =>
        normalizeName(b.canonicalName) === normalized ||
        b.nameVariants.some((v) => normalizeName(v) === normalized)
    );

    let builderId;

    if (matchedBuilder) {
      // Update existing builder
      const newVariants = matchedBuilder.nameVariants.includes(args.applicantName)
        ? matchedBuilder.nameVariants
        : [...matchedBuilder.nameVariants, args.applicantName];

      const newJurisdictions = matchedBuilder.jurisdictions.includes(args.jurisdiction)
        ? matchedBuilder.jurisdictions
        : [...matchedBuilder.jurisdictions, args.jurisdiction];

      await ctx.db.patch(matchedBuilder._id, {
        nameVariants: newVariants,
        jurisdictions: newJurisdictions,
        totalPermits: matchedBuilder.totalPermits + 1,
        lastSeenDate:
          args.issueDate > matchedBuilder.lastSeenDate
            ? args.issueDate
            : matchedBuilder.lastSeenDate,
        firstSeenDate:
          args.issueDate < matchedBuilder.firstSeenDate
            ? args.issueDate
            : matchedBuilder.firstSeenDate,
      });

      builderId = matchedBuilder._id;
    } else {
      // Create new builder
      builderId = await ctx.db.insert("builders", {
        canonicalName: args.applicantName,
        nameVariants: [args.applicantName],
        firstSeenDate: args.issueDate,
        lastSeenDate: args.issueDate,
        totalPermits: 1,
        jurisdictions: [args.jurisdiction],
        classification: "unknown",
        createdAt: Date.now(),
      });
    }

    // Create permit-builder link
    const existingLink = await ctx.db
      .query("permitBuilderLinks")
      .withIndex("by_permit", (q) => q.eq("permitId", args.permitId))
      .first();

    if (!existingLink) {
      await ctx.db.insert("permitBuilderLinks", {
        permitId: args.permitId,
        builderId,
        confidenceScore: 1.0, // exact match
      });
    }

    return { builderId, isNew: !matchedBuilder };
  },
});

// List builders with optional filters
export const listBuilders = query({
  args: {
    classification: v.optional(
      v.union(v.literal("custom"), v.literal("production"), v.literal("unknown"))
    ),
    manualStatus: v.optional(
      v.union(v.literal("good"), v.literal("trash"), v.literal("unsure"))
    ),
    excludeTrashed: v.optional(v.boolean()),
    limit: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    // Collect all builders and filter in-memory
    let builders = await ctx.db.query("builders").collect();

    // Filter by manual status
    if (args.manualStatus) {
      builders = builders.filter((b) => b.manualStatus === args.manualStatus);
    }

    // Filter by classification
    if (args.classification) {
      builders = builders.filter((b) => b.classification === args.classification);
    }

    // Filter out trashed if requested
    if (args.excludeTrashed) {
      builders = builders.filter((b) => b.manualStatus !== "trash");
    }

    // Sort by creation time descending
    builders.sort((a, b) => b._creationTime - a._creationTime);

    // Apply limit
    if (args.limit) {
      builders = builders.slice(0, args.limit);
    }

    return builders;
  },
});

// Get a single builder
export const getBuilder = query({
  args: { id: v.id("builders") },
  handler: async (ctx, args) => {
    return await ctx.db.get(args.id);
  },
});

// Set builder manual status (good/trash/unsure)
export const setBuilderStatus = mutation({
  args: {
    id: v.id("builders"),
    status: v.union(v.literal("good"), v.literal("trash"), v.literal("unsure")),
    reason: v.string(),
  },
  handler: async (ctx, args) => {
    const builder = await ctx.db.get(args.id);
    if (!builder) {
      throw new Error("Builder not found");
    }

    await ctx.db.patch(args.id, {
      manualStatus: args.status,
      manualReason: args.reason,
    });

    // If trashed, add to exclusion log
    if (args.status === "trash") {
      await ctx.db.insert("exclusions", {
        entityType: "builder",
        entityId: args.id,
        exclusionReason: args.reason,
        excludedAt: Date.now(),
      });
    }

    return { success: true };
  },
});

// Set builder classification
export const setBuilderClassification = mutation({
  args: {
    id: v.id("builders"),
    classification: v.union(
      v.literal("custom"),
      v.literal("production"),
      v.literal("unknown")
    ),
  },
  handler: async (ctx, args) => {
    await ctx.db.patch(args.id, {
      classification: args.classification,
    });
    return { success: true };
  },
});

// Merge builders (combine name variants)
export const mergeBuilders = mutation({
  args: {
    primaryId: v.id("builders"),
    secondaryIds: v.array(v.id("builders")),
  },
  handler: async (ctx, args) => {
    const primary = await ctx.db.get(args.primaryId);
    if (!primary) {
      throw new Error("Primary builder not found");
    }

    let allVariants = [...primary.nameVariants];
    let allJurisdictions = [...primary.jurisdictions];
    let totalPermits = primary.totalPermits;
    let firstSeen = primary.firstSeenDate;
    let lastSeen = primary.lastSeenDate;

    for (const secondaryId of args.secondaryIds) {
      const secondary = await ctx.db.get(secondaryId);
      if (!secondary) continue;

      // Merge data
      allVariants = [...new Set([...allVariants, ...secondary.nameVariants])];
      allJurisdictions = [...new Set([...allJurisdictions, ...secondary.jurisdictions])];
      totalPermits += secondary.totalPermits;

      if (secondary.firstSeenDate < firstSeen) {
        firstSeen = secondary.firstSeenDate;
      }
      if (secondary.lastSeenDate > lastSeen) {
        lastSeen = secondary.lastSeenDate;
      }

      // Update links to point to primary
      const links = await ctx.db
        .query("permitBuilderLinks")
        .withIndex("by_builder", (q) => q.eq("builderId", secondaryId))
        .collect();

      for (const link of links) {
        await ctx.db.patch(link._id, { builderId: args.primaryId });
      }

      // Delete secondary builder
      await ctx.db.delete(secondaryId);
    }

    // Update primary builder
    await ctx.db.patch(args.primaryId, {
      nameVariants: allVariants,
      jurisdictions: allJurisdictions,
      totalPermits,
      firstSeenDate: firstSeen,
      lastSeenDate: lastSeen,
    });

    return { success: true, mergedCount: args.secondaryIds.length };
  },
});

// Get builder count
export const getBuilderCount = query({
  args: {},
  handler: async (ctx) => {
    const builders = await ctx.db.query("builders").collect();
    return builders.length;
  },
});

// Get builders needing review (no manual status set)
export const getPendingReviewCount = query({
  args: {},
  handler: async (ctx) => {
    const builders = await ctx.db.query("builders").collect();
    return builders.filter((b) => !b.manualStatus).length;
  },
});

// Compute soft signals for a builder
export const getBuilderSignals = query({
  args: { id: v.id("builders") },
  handler: async (ctx, args) => {
    const builder = await ctx.db.get(args.id);
    if (!builder) return null;

    const signals: string[] = [];

    // Check for "Custom" in name
    if (
      builder.canonicalName.toLowerCase().includes("custom") ||
      builder.nameVariants.some((v) => v.toLowerCase().includes("custom"))
    ) {
      signals.push("custom_in_name");
    }

    // Low volume
    if (builder.totalPermits <= 10) {
      signals.push("low_volume");
    }

    // Check for county permits
    if (builder.jurisdictions.some((j) => j.toLowerCase().includes("county"))) {
      signals.push("county_permit");
    }

    // Get high valuation permits
    const links = await ctx.db
      .query("permitBuilderLinks")
      .withIndex("by_builder", (q) => q.eq("builderId", args.id))
      .collect();

    for (const link of links) {
      const permit = await ctx.db.get(link.permitId);
      if (permit?.valuationRaw) {
        const value = parseFloat(permit.valuationRaw.replace(/[^0-9.]/g, ""));
        if (value >= 750000) {
          signals.push("high_valuation");
          break;
        }
      }
    }

    return signals;
  },
});
