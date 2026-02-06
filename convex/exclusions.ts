import { v } from "convex/values";
import { mutation, query } from "./_generated/server";

// Add an entity to the exclusion log
export const excludeEntity = mutation({
  args: {
    entityType: v.union(v.literal("permit"), v.literal("builder")),
    entityId: v.string(),
    reason: v.string(),
  },
  handler: async (ctx, args) => {
    // Check if already excluded
    const existing = await ctx.db
      .query("exclusions")
      .withIndex("by_entity", (q) =>
        q.eq("entityType", args.entityType).eq("entityId", args.entityId)
      )
      .first();

    if (existing) {
      return { success: false, reason: "already_excluded", id: existing._id };
    }

    const id = await ctx.db.insert("exclusions", {
      entityType: args.entityType,
      entityId: args.entityId,
      exclusionReason: args.reason,
      excludedAt: Date.now(),
    });

    return { success: true, id };
  },
});

// Remove from exclusion log
export const removeExclusion = mutation({
  args: {
    entityType: v.union(v.literal("permit"), v.literal("builder")),
    entityId: v.string(),
  },
  handler: async (ctx, args) => {
    const existing = await ctx.db
      .query("exclusions")
      .withIndex("by_entity", (q) =>
        q.eq("entityType", args.entityType).eq("entityId", args.entityId)
      )
      .first();

    if (!existing) {
      return { success: false, reason: "not_found" };
    }

    await ctx.db.delete(existing._id);
    return { success: true };
  },
});

// List all exclusions
export const listExclusions = query({
  args: {
    entityType: v.optional(v.union(v.literal("permit"), v.literal("builder"))),
    limit: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    let exclusions = await ctx.db
      .query("exclusions")
      .withIndex("by_excluded_at")
      .order("desc")
      .collect();

    if (args.entityType) {
      exclusions = exclusions.filter((e) => e.entityType === args.entityType);
    }

    if (args.limit) {
      exclusions = exclusions.slice(0, args.limit);
    }

    return exclusions;
  },
});

// Get exclusion count
export const getExclusionCount = query({
  args: {},
  handler: async (ctx) => {
    const exclusions = await ctx.db.query("exclusions").collect();
    return exclusions.length;
  },
});

// Check if entity is excluded
export const isExcluded = query({
  args: {
    entityType: v.union(v.literal("permit"), v.literal("builder")),
    entityId: v.string(),
  },
  handler: async (ctx, args) => {
    const exclusion = await ctx.db
      .query("exclusions")
      .withIndex("by_entity", (q) =>
        q.eq("entityType", args.entityType).eq("entityId", args.entityId)
      )
      .first();

    return exclusion !== null;
  },
});
