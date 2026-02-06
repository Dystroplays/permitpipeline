import { v } from "convex/values";
import { query } from "./_generated/server";
import { Id } from "./_generated/dataModel";

// Get data for permits export tab
export const getPermitsExportData = query({
  args: {
    startDate: v.optional(v.string()),
    endDate: v.optional(v.string()),
    excludeTrashed: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    // Get all permits
    let permits = await ctx.db
      .query("permits")
      .withIndex("by_issue_date")
      .order("desc")
      .collect();

    // Filter by date range
    if (args.startDate) {
      permits = permits.filter((p) => p.issueDate >= args.startDate!);
    }
    if (args.endDate) {
      permits = permits.filter((p) => p.issueDate <= args.endDate!);
    }

    // Get builder info for each permit
    const result = [];
    for (const permit of permits) {
      const link = await ctx.db
        .query("permitBuilderLinks")
        .withIndex("by_permit", (q) => q.eq("permitId", permit._id))
        .first();

      let builder = null;
      let builderName = permit.applicantName;
      let signals: string[] = [];

      if (link) {
        builder = await ctx.db.get(link.builderId);
        if (builder) {
          builderName = builder.canonicalName;

          // Skip if builder is trashed and we're excluding trashed
          if (args.excludeTrashed && builder.manualStatus === "trash") {
            continue;
          }

          // Compute soft signals
          if (
            builder.canonicalName.toLowerCase().includes("custom") ||
            builder.nameVariants.some((v) => v.toLowerCase().includes("custom"))
          ) {
            signals.push("Custom in name");
          }
          if (builder.totalPermits <= 10) {
            signals.push("Low volume");
          }
          if (builder.jurisdictions.some((j) => j.toLowerCase().includes("county"))) {
            signals.push("County permit");
          }
          if (permit.valuationRaw) {
            const value = parseFloat(permit.valuationRaw.replace(/[^0-9.]/g, ""));
            if (value >= 750000) {
              signals.push("High valuation");
            }
          }
        }
      }

      result.push({
        builderName,
        address: permit.address,
        city: permit.city || "",
        issueDate: permit.issueDate,
        valuation: permit.valuationRaw || "",
        flags: signals.join(", "),
        jurisdiction: permit.sourceJurisdiction,
        permitId: permit.permitId,
      });
    }

    return result;
  },
});

// Get data for builder rollup export tab
export const getBuildersExportData = query({
  args: {
    excludeTrashed: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    let builders = await ctx.db.query("builders").collect();

    if (args.excludeTrashed) {
      builders = builders.filter((b) => b.manualStatus !== "trash");
    }

    // Sort by total permits descending
    builders.sort((a, b) => b.totalPermits - a.totalPermits);

    return builders.map((b) => ({
      builderName: b.canonicalName,
      permitCount: b.totalPermits,
      firstSeen: b.firstSeenDate,
      lastSeen: b.lastSeenDate,
      jurisdictions: b.jurisdictions.join(", "),
      classification: b.classification,
      status: b.manualStatus || "pending",
    }));
  },
});

// Get data for excluded export tab
export const getExcludedExportData = query({
  args: {},
  handler: async (ctx) => {
    const exclusions = await ctx.db
      .query("exclusions")
      .withIndex("by_excluded_at")
      .order("desc")
      .collect();

    const result = [];
    for (const exclusion of exclusions) {
      let entityName = exclusion.entityId;

      // Try to get actual name
      if (exclusion.entityType === "builder") {
        try {
          const builder = await ctx.db.get(exclusion.entityId as Id<"builders">);
          if (builder) {
            entityName = builder.canonicalName;
          }
        } catch {
          // ID might be invalid, use as-is
        }
      } else if (exclusion.entityType === "permit") {
        try {
          const permit = await ctx.db.get(exclusion.entityId as Id<"permits">);
          if (permit) {
            entityName = `${permit.permitId} - ${permit.address}`;
          }
        } catch {
          // ID might be invalid, use as-is
        }
      }

      result.push({
        entityType: exclusion.entityType,
        entity: entityName,
        reason: exclusion.exclusionReason,
        excludedAt: new Date(exclusion.excludedAt).toISOString().split("T")[0],
      });
    }

    return result;
  },
});

// Get dashboard stats
export const getDashboardStats = query({
  args: {},
  handler: async (ctx) => {
    const permits = await ctx.db.query("permits").collect();
    const builders = await ctx.db.query("builders").collect();
    const exclusions = await ctx.db.query("exclusions").collect();

    const pendingReview = builders.filter((b) => !b.manualStatus).length;
    const goodBuilders = builders.filter((b) => b.manualStatus === "good").length;
    const trashedBuilders = builders.filter((b) => b.manualStatus === "trash").length;

    // Get jurisdictions
    const jurisdictions = [...new Set(permits.map((p) => p.sourceJurisdiction))];

    // Get date range
    const issueDates = permits.map((p) => p.issueDate).sort();
    const earliestPermit = issueDates[0] || null;
    const latestPermit = issueDates[issueDates.length - 1] || null;

    return {
      totalPermits: permits.length,
      totalBuilders: builders.length,
      pendingReview,
      goodBuilders,
      trashedBuilders,
      totalExclusions: exclusions.length,
      jurisdictionCount: jurisdictions.length,
      jurisdictions,
      dateRange: {
        earliest: earliestPermit,
        latest: latestPermit,
      },
    };
  },
});
