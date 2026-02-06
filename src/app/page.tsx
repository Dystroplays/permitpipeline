"use client";

import { useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import Link from "next/link";

export default function Dashboard() {
  const stats = useQuery(api.exports.getDashboardStats);

  if (!stats) {
    return (
      <div className="animate-pulse">
        <div className="h-8 bg-gray-200 rounded w-1/4 mb-6"></div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="h-32 bg-gray-200 rounded"></div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">Dashboard</h1>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <StatCard
          title="Total Permits"
          value={stats.totalPermits}
          href="/permits"
        />
        <StatCard
          title="Total Builders"
          value={stats.totalBuilders}
          href="/builders"
        />
        <StatCard
          title="Pending Review"
          value={stats.pendingReview}
          href="/builders"
          highlight={stats.pendingReview > 0}
        />
        <StatCard title="Good Builders" value={stats.goodBuilders} />
        <StatCard title="Trashed" value={stats.trashedBuilders} />
        <StatCard
          title="Jurisdictions"
          value={stats.jurisdictionCount}
        />
      </div>

      {/* Quick Actions */}
      <div className="mb-8">
        <h2 className="text-lg font-semibold mb-4">Quick Actions</h2>
        <div className="flex gap-4">
          <Link
            href="/upload"
            className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700"
          >
            Upload Permits
          </Link>
          <Link
            href="/export"
            className="bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700"
          >
            Export Spreadsheet
          </Link>
          <Link
            href="/builders"
            className="bg-gray-600 text-white px-4 py-2 rounded hover:bg-gray-700"
          >
            Review Builders
          </Link>
        </div>
      </div>

      {/* Data Range */}
      {stats.dateRange.earliest && (
        <div className="bg-gray-50 p-4 rounded">
          <h2 className="text-lg font-semibold mb-2">Data Coverage</h2>
          <p className="text-gray-600">
            Permits from{" "}
            <span className="font-medium">{stats.dateRange.earliest}</span> to{" "}
            <span className="font-medium">{stats.dateRange.latest}</span>
          </p>
          <p className="text-gray-600 mt-1">
            Jurisdictions: {stats.jurisdictions.join(", ") || "None yet"}
          </p>
        </div>
      )}

      {/* Empty State */}
      {stats.totalPermits === 0 && (
        <div className="text-center py-12 bg-gray-50 rounded">
          <h3 className="text-lg font-medium text-gray-900 mb-2">
            No permit data yet
          </h3>
          <p className="text-gray-600 mb-4">
            Get started by uploading permit data from a jurisdiction.
          </p>
          <Link
            href="/upload"
            className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700"
          >
            Upload First Permits
          </Link>
        </div>
      )}
    </div>
  );
}

function StatCard({
  title,
  value,
  href,
  highlight = false,
}: {
  title: string;
  value: number;
  href?: string;
  highlight?: boolean;
}) {
  const content = (
    <div
      className={`p-6 rounded-lg border ${
        highlight ? "bg-yellow-50 border-yellow-200" : "bg-white border-gray-200"
      }`}
    >
      <p className="text-sm text-gray-600">{title}</p>
      <p className="text-3xl font-bold mt-1">{value.toLocaleString()}</p>
    </div>
  );

  if (href) {
    return (
      <Link href={href} className="hover:shadow-md transition-shadow">
        {content}
      </Link>
    );
  }

  return content;
}
