"use client";

import { useQuery, useMutation } from "convex/react";
import { api } from "../../../convex/_generated/api";
import { useState } from "react";
import { Id } from "../../../convex/_generated/dataModel";

type BuilderStatus = "good" | "trash" | "unsure";

export default function BuildersPage() {
  const [statusFilter, setStatusFilter] = useState<string>("");
  const [showTrashed, setShowTrashed] = useState(false);
  const [selectedBuilder, setSelectedBuilder] = useState<Id<"builders"> | null>(null);
  const [feedbackStatus, setFeedbackStatus] = useState<BuilderStatus>("good");
  const [feedbackReason, setFeedbackReason] = useState("");

  const builders = useQuery(api.builders.listBuilders, {
    manualStatus: statusFilter as BuilderStatus | undefined,
    excludeTrashed: !showTrashed,
    limit: 100,
  });

  const setBuilderStatus = useMutation(api.builders.setBuilderStatus);

  const handleSubmitFeedback = async () => {
    if (!selectedBuilder || !feedbackReason.trim()) return;

    await setBuilderStatus({
      id: selectedBuilder,
      status: feedbackStatus,
      reason: feedbackReason.trim(),
    });

    setSelectedBuilder(null);
    setFeedbackStatus("good");
    setFeedbackReason("");
  };

  const statusBadge = (status: string | undefined) => {
    switch (status) {
      case "good":
        return (
          <span className="px-2 py-1 text-xs rounded bg-green-100 text-green-800">
            Good
          </span>
        );
      case "trash":
        return (
          <span className="px-2 py-1 text-xs rounded bg-red-100 text-red-800">
            Trash
          </span>
        );
      case "unsure":
        return (
          <span className="px-2 py-1 text-xs rounded bg-yellow-100 text-yellow-800">
            Unsure
          </span>
        );
      default:
        return (
          <span className="px-2 py-1 text-xs rounded bg-gray-100 text-gray-800">
            Pending
          </span>
        );
    }
  };

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">Builders</h1>

      {/* Filters */}
      <div className="bg-gray-50 p-4 rounded mb-6 flex flex-wrap gap-4 items-center">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Status Filter
          </label>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="border rounded px-3 py-2"
          >
            <option value="">All Statuses</option>
            <option value="good">Good</option>
            <option value="trash">Trash</option>
            <option value="unsure">Unsure</option>
          </select>
        </div>
        <div className="flex items-center mt-6">
          <input
            type="checkbox"
            id="showTrashed"
            checked={showTrashed}
            onChange={(e) => setShowTrashed(e.target.checked)}
            className="mr-2"
          />
          <label htmlFor="showTrashed" className="text-sm text-gray-700">
            Show trashed builders
          </label>
        </div>
      </div>

      {/* Builders Table */}
      {builders === undefined ? (
        <div className="animate-pulse">
          <div className="h-10 bg-gray-200 rounded mb-2"></div>
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="h-16 bg-gray-100 rounded mb-2"></div>
          ))}
        </div>
      ) : builders.length === 0 ? (
        <div className="text-center py-12 bg-gray-50 rounded">
          <p className="text-gray-600">No builders found.</p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="min-w-full bg-white border rounded">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-3 text-left text-sm font-medium text-gray-600">
                  Builder Name
                </th>
                <th className="px-4 py-3 text-left text-sm font-medium text-gray-600">
                  Permits
                </th>
                <th className="px-4 py-3 text-left text-sm font-medium text-gray-600">
                  First Seen
                </th>
                <th className="px-4 py-3 text-left text-sm font-medium text-gray-600">
                  Last Seen
                </th>
                <th className="px-4 py-3 text-left text-sm font-medium text-gray-600">
                  Jurisdictions
                </th>
                <th className="px-4 py-3 text-left text-sm font-medium text-gray-600">
                  Status
                </th>
                <th className="px-4 py-3 text-left text-sm font-medium text-gray-600">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {builders.map((builder) => (
                <tr key={builder._id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 text-sm">
                    <div className="font-medium">{builder.canonicalName}</div>
                    {builder.nameVariants.length > 1 && (
                      <div className="text-gray-500 text-xs">
                        +{builder.nameVariants.length - 1} variants
                      </div>
                    )}
                  </td>
                  <td className="px-4 py-3 text-sm">{builder.totalPermits}</td>
                  <td className="px-4 py-3 text-sm">{builder.firstSeenDate}</td>
                  <td className="px-4 py-3 text-sm">{builder.lastSeenDate}</td>
                  <td className="px-4 py-3 text-sm">
                    {builder.jurisdictions.join(", ")}
                  </td>
                  <td className="px-4 py-3 text-sm">
                    {statusBadge(builder.manualStatus)}
                    {builder.manualReason && (
                      <div className="text-gray-500 text-xs mt-1 max-w-[200px] truncate">
                        {builder.manualReason}
                      </div>
                    )}
                  </td>
                  <td className="px-4 py-3 text-sm">
                    <button
                      onClick={() => setSelectedBuilder(builder._id)}
                      className="text-blue-600 hover:text-blue-800"
                    >
                      Set Status
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="mt-4 text-sm text-gray-600">
            Showing {builders.length} builders
          </div>
        </div>
      )}

      {/* Feedback Modal */}
      {selectedBuilder && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md">
            <h2 className="text-lg font-bold mb-4">Set Builder Status</h2>

            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Status
              </label>
              <div className="flex gap-2">
                {(["good", "trash", "unsure"] as const).map((status) => (
                  <button
                    key={status}
                    onClick={() => setFeedbackStatus(status)}
                    className={`px-4 py-2 rounded capitalize ${
                      feedbackStatus === status
                        ? status === "good"
                          ? "bg-green-600 text-white"
                          : status === "trash"
                            ? "bg-red-600 text-white"
                            : "bg-yellow-600 text-white"
                        : "bg-gray-200 text-gray-700"
                    }`}
                  >
                    {status}
                  </button>
                ))}
              </div>
            </div>

            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Reason (required)
              </label>
              <textarea
                value={feedbackReason}
                onChange={(e) => setFeedbackReason(e.target.value)}
                className="w-full border rounded px-3 py-2 h-24"
                placeholder="Why are you marking this builder as this status?"
              />
            </div>

            <div className="flex justify-end gap-2">
              <button
                onClick={() => {
                  setSelectedBuilder(null);
                  setFeedbackReason("");
                }}
                className="px-4 py-2 text-gray-600 hover:text-gray-800"
              >
                Cancel
              </button>
              <button
                onClick={handleSubmitFeedback}
                disabled={!feedbackReason.trim()}
                className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 disabled:bg-gray-400"
              >
                Save
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
