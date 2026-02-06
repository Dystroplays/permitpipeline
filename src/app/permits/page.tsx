"use client";

import { useQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";
import { useState } from "react";

export default function PermitsPage() {
  const [jurisdiction, setJurisdiction] = useState<string>("");
  const [startDate, setStartDate] = useState<string>("");
  const [endDate, setEndDate] = useState<string>("");

  const jurisdictions = useQuery(api.permits.getJurisdictions);
  const permits = useQuery(api.permits.listPermits, {
    jurisdiction: jurisdiction || undefined,
    startDate: startDate || undefined,
    endDate: endDate || undefined,
    limit: 100,
  });

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">Permits</h1>

      {/* Filters */}
      <div className="bg-gray-50 p-4 rounded mb-6 flex flex-wrap gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Jurisdiction
          </label>
          <select
            value={jurisdiction}
            onChange={(e) => setJurisdiction(e.target.value)}
            className="border rounded px-3 py-2 min-w-[200px]"
          >
            <option value="">All Jurisdictions</option>
            {jurisdictions?.map((j) => (
              <option key={j} value={j}>
                {j}
              </option>
            ))}
          </select>
        </div>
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
        <div className="flex items-end">
          <button
            onClick={() => {
              setJurisdiction("");
              setStartDate("");
              setEndDate("");
            }}
            className="text-gray-600 hover:text-gray-800 px-3 py-2"
          >
            Clear Filters
          </button>
        </div>
      </div>

      {/* Permits Table */}
      {permits === undefined ? (
        <div className="animate-pulse">
          <div className="h-10 bg-gray-200 rounded mb-2"></div>
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="h-16 bg-gray-100 rounded mb-2"></div>
          ))}
        </div>
      ) : permits.length === 0 ? (
        <div className="text-center py-12 bg-gray-50 rounded">
          <p className="text-gray-600">No permits found matching your filters.</p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="min-w-full bg-white border rounded">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-3 text-left text-sm font-medium text-gray-600">
                  Permit ID
                </th>
                <th className="px-4 py-3 text-left text-sm font-medium text-gray-600">
                  Address
                </th>
                <th className="px-4 py-3 text-left text-sm font-medium text-gray-600">
                  Applicant
                </th>
                <th className="px-4 py-3 text-left text-sm font-medium text-gray-600">
                  Issue Date
                </th>
                <th className="px-4 py-3 text-left text-sm font-medium text-gray-600">
                  Jurisdiction
                </th>
                <th className="px-4 py-3 text-left text-sm font-medium text-gray-600">
                  Valuation
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {permits.map((permit) => (
                <tr key={permit._id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 text-sm">{permit.permitId}</td>
                  <td className="px-4 py-3 text-sm">
                    <div>{permit.address}</div>
                    {permit.city && (
                      <div className="text-gray-500 text-xs">{permit.city}</div>
                    )}
                  </td>
                  <td className="px-4 py-3 text-sm">{permit.applicantName}</td>
                  <td className="px-4 py-3 text-sm">{permit.issueDate}</td>
                  <td className="px-4 py-3 text-sm">{permit.sourceJurisdiction}</td>
                  <td className="px-4 py-3 text-sm">{permit.valuationRaw || "-"}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="mt-4 text-sm text-gray-600">
            Showing {permits.length} permits
          </div>
        </div>
      )}
    </div>
  );
}
