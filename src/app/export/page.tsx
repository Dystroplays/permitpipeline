"use client";

import { useQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";
import { useState } from "react";
import * as XLSX from "xlsx";

export default function ExportPage() {
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [excludeTrashed, setExcludeTrashed] = useState(true);
  const [exporting, setExporting] = useState(false);

  const permitsData = useQuery(api.exports.getPermitsExportData, {
    startDate: startDate || undefined,
    endDate: endDate || undefined,
    excludeTrashed,
  });

  const buildersData = useQuery(api.exports.getBuildersExportData, {
    excludeTrashed,
  });

  const excludedData = useQuery(api.exports.getExcludedExportData);

  const stats = useQuery(api.exports.getDashboardStats);

  const handleExportExcel = async () => {
    if (!permitsData || !buildersData || !excludedData) return;

    setExporting(true);

    try {
      const wb = XLSX.utils.book_new();

      // Tab 1: Permits
      const permitsWs = XLSX.utils.json_to_sheet(
        permitsData.map((p) => ({
          "Builder Name": p.builderName,
          Address: p.address,
          City: p.city,
          "Issue Date": p.issueDate,
          Valuation: p.valuation,
          Flags: p.flags,
          Jurisdiction: p.jurisdiction,
          "Permit ID": p.permitId,
          Notes: "",
        }))
      );
      XLSX.utils.book_append_sheet(wb, permitsWs, "Permits");

      // Tab 2: Builder Rollup
      const buildersWs = XLSX.utils.json_to_sheet(
        buildersData.map((b) => ({
          "Builder Name": b.builderName,
          "Permit Count": b.permitCount,
          "First Seen": b.firstSeen,
          "Last Seen": b.lastSeen,
          Jurisdictions: b.jurisdictions,
          Classification: b.classification,
          Status: b.status,
        }))
      );
      XLSX.utils.book_append_sheet(wb, buildersWs, "Builder Rollup");

      // Tab 3: Excluded
      const excludedWs = XLSX.utils.json_to_sheet(
        excludedData.map((e) => ({
          Type: e.entityType,
          Entity: e.entity,
          Reason: e.reason,
          "Excluded Date": e.excludedAt,
        }))
      );
      XLSX.utils.book_append_sheet(wb, excludedWs, "Excluded");

      // Generate filename with date
      const dateStr = new Date().toISOString().split("T")[0];
      XLSX.writeFile(wb, `permit-export-${dateStr}.xlsx`);
    } finally {
      setExporting(false);
    }
  };

  const handleExportCSV = async () => {
    if (!permitsData || !buildersData || !excludedData) return;

    setExporting(true);

    try {
      const dateStr = new Date().toISOString().split("T")[0];

      // Export permits CSV
      downloadCSV(
        permitsData.map((p) => ({
          builder_name: p.builderName,
          address: p.address,
          city: p.city,
          issue_date: p.issueDate,
          valuation: p.valuation,
          flags: p.flags,
          jurisdiction: p.jurisdiction,
          permit_id: p.permitId,
        })),
        `permits-${dateStr}.csv`
      );

      // Export builders CSV
      downloadCSV(
        buildersData.map((b) => ({
          builder_name: b.builderName,
          permit_count: b.permitCount,
          first_seen: b.firstSeen,
          last_seen: b.lastSeen,
          jurisdictions: b.jurisdictions,
          classification: b.classification,
          status: b.status,
        })),
        `builders-${dateStr}.csv`
      );

      // Export excluded CSV
      downloadCSV(
        excludedData.map((e) => ({
          type: e.entityType,
          entity: e.entity,
          reason: e.reason,
          excluded_date: e.excludedAt,
        })),
        `excluded-${dateStr}.csv`
      );
    } finally {
      setExporting(false);
    }
  };

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">Export Data</h1>

      {/* Filters */}
      <div className="bg-gray-50 p-4 rounded mb-6">
        <h2 className="text-lg font-semibold mb-4">Export Options</h2>
        <div className="flex flex-wrap gap-4 items-end">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Start Date
            </label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="border rounded px-3 py-2"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              End Date
            </label>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="border rounded px-3 py-2"
            />
          </div>
          <div className="flex items-center">
            <input
              type="checkbox"
              id="excludeTrashed"
              checked={excludeTrashed}
              onChange={(e) => setExcludeTrashed(e.target.checked)}
              className="mr-2"
            />
            <label htmlFor="excludeTrashed" className="text-sm text-gray-700">
              Exclude trashed builders
            </label>
          </div>
        </div>
      </div>

      {/* Preview Stats */}
      <div className="bg-white border rounded p-4 mb-6">
        <h2 className="text-lg font-semibold mb-4">Export Preview</h2>
        {permitsData && buildersData && excludedData ? (
          <div className="grid grid-cols-3 gap-4">
            <div>
              <p className="text-sm text-gray-600">Permits</p>
              <p className="text-2xl font-bold">{permitsData.length}</p>
            </div>
            <div>
              <p className="text-sm text-gray-600">Builders</p>
              <p className="text-2xl font-bold">{buildersData.length}</p>
            </div>
            <div>
              <p className="text-sm text-gray-600">Excluded</p>
              <p className="text-2xl font-bold">{excludedData.length}</p>
            </div>
          </div>
        ) : (
          <div className="animate-pulse flex gap-4">
            <div className="h-12 bg-gray-200 rounded w-24"></div>
            <div className="h-12 bg-gray-200 rounded w-24"></div>
            <div className="h-12 bg-gray-200 rounded w-24"></div>
          </div>
        )}
      </div>

      {/* Export Buttons */}
      <div className="flex gap-4 mb-8">
        <button
          onClick={handleExportExcel}
          disabled={exporting || !permitsData}
          className="bg-green-600 text-white px-6 py-3 rounded hover:bg-green-700 disabled:bg-gray-400 flex items-center gap-2"
        >
          {exporting ? "Exporting..." : "Export Excel (.xlsx)"}
        </button>
        <button
          onClick={handleExportCSV}
          disabled={exporting || !permitsData}
          className="bg-blue-600 text-white px-6 py-3 rounded hover:bg-blue-700 disabled:bg-gray-400 flex items-center gap-2"
        >
          {exporting ? "Exporting..." : "Export CSV (3 files)"}
        </button>
      </div>

      {/* Export Info */}
      <div className="bg-blue-50 p-4 rounded">
        <h3 className="font-semibold text-blue-800 mb-2">Export Contents</h3>
        <div className="text-sm text-blue-700 space-y-2">
          <p>
            <strong>Tab 1 - Permits:</strong> One row per permit with builder name,
            address, issue date, valuation, and flags
          </p>
          <p>
            <strong>Tab 2 - Builder Rollup:</strong> Aggregated view by builder with
            permit count, date range, and jurisdictions
          </p>
          <p>
            <strong>Tab 3 - Excluded:</strong> Builders and permits marked as trash
            with exclusion reasons
          </p>
        </div>
      </div>
    </div>
  );
}

// Helper function to download CSV
function downloadCSV(data: Record<string, unknown>[], filename: string) {
  if (data.length === 0) return;

  const headers = Object.keys(data[0]);
  const csvContent = [
    headers.join(","),
    ...data.map((row) =>
      headers
        .map((header) => {
          const value = String(row[header] ?? "");
          // Escape quotes and wrap in quotes if contains comma or quote
          if (value.includes(",") || value.includes('"') || value.includes("\n")) {
            return `"${value.replace(/"/g, '""')}"`;
          }
          return value;
        })
        .join(",")
    ),
  ].join("\n");

  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = filename;
  link.click();
}
