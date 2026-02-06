"use client";

import { useMutation } from "convex/react";
import { api } from "../../../convex/_generated/api";
import { useState, useCallback } from "react";

interface ParsedPermit {
  permitId: string;
  sourceJurisdiction: string;
  issueDate: string;
  address: string;
  applicantName: string;
  city?: string;
  county?: string;
  valuationRaw?: string;
  permitType?: string;
}

export default function UploadPage() {
  const [jurisdiction, setJurisdiction] = useState("");
  const [parsedData, setParsedData] = useState<ParsedPermit[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [importing, setImporting] = useState(false);
  const [importResult, setImportResult] = useState<{
    added: number;
    skipped: number;
    errors: string[];
  } | null>(null);

  const createPermitsBatch = useMutation(api.permits.createPermitsBatch);
  const upsertBuilder = useMutation(api.builders.upsertBuilder);

  const handleFileUpload = useCallback(
    (event: React.ChangeEvent<HTMLInputElement>) => {
      setError(null);
      setImportResult(null);
      const file = event.target.files?.[0];
      if (!file) return;

      const reader = new FileReader();
      reader.onload = (e) => {
        try {
          const text = e.target?.result as string;

          if (file.name.endsWith(".json")) {
            const data = JSON.parse(text);
            const permits = Array.isArray(data) ? data : [data];
            setParsedData(
              permits.map((p: Record<string, string>) => ({
                permitId: p.permitId || p.permit_id || p.id || "",
                sourceJurisdiction: jurisdiction,
                issueDate: p.issueDate || p.issue_date || p.date || "",
                address: p.address || p.property_address || "",
                applicantName: p.applicantName || p.applicant_name || p.builder || p.contractor || "",
                city: p.city || "",
                county: p.county || "",
                valuationRaw: p.valuation || p.valuationRaw || p.value || "",
                permitType: p.permitType || p.permit_type || p.type || "",
              }))
            );
          } else if (file.name.endsWith(".csv")) {
            const lines = text.split("\n").filter((line) => line.trim());
            if (lines.length < 2) {
              setError("CSV file must have a header row and at least one data row");
              return;
            }

            const headers = lines[0].split(",").map((h) => h.trim().toLowerCase());
            const permits: ParsedPermit[] = [];

            for (let i = 1; i < lines.length; i++) {
              const values = parseCSVLine(lines[i]);
              const row: Record<string, string> = {};
              headers.forEach((header, index) => {
                row[header] = values[index] || "";
              });

              permits.push({
                permitId:
                  row["permitid"] ||
                  row["permit_id"] ||
                  row["id"] ||
                  row["permit number"] ||
                  `${jurisdiction}-${i}`,
                sourceJurisdiction: jurisdiction,
                issueDate:
                  row["issuedate"] ||
                  row["issue_date"] ||
                  row["date"] ||
                  row["issued"] ||
                  "",
                address:
                  row["address"] ||
                  row["property_address"] ||
                  row["site_address"] ||
                  row["location"] ||
                  "",
                applicantName:
                  row["applicantname"] ||
                  row["applicant_name"] ||
                  row["applicant"] ||
                  row["builder"] ||
                  row["contractor"] ||
                  row["owner"] ||
                  "",
                city: row["city"] || "",
                county: row["county"] || "",
                valuationRaw:
                  row["valuation"] ||
                  row["value"] ||
                  row["project_value"] ||
                  row["estimated_value"] ||
                  "",
                permitType:
                  row["permittype"] ||
                  row["permit_type"] ||
                  row["type"] ||
                  row["description"] ||
                  "",
              });
            }

            setParsedData(permits);
          } else {
            setError("Please upload a .csv or .json file");
          }
        } catch (err) {
          setError(`Error parsing file: ${err}`);
        }
      };
      reader.readAsText(file);
    },
    [jurisdiction]
  );

  const handleImport = async () => {
    if (!jurisdiction || parsedData.length === 0) return;

    setImporting(true);
    setError(null);

    try {
      // Create permits
      const result = await createPermitsBatch({
        permits: parsedData.map((p) => ({
          permitId: p.permitId,
          sourceJurisdiction: p.sourceJurisdiction,
          issueDate: p.issueDate,
          address: p.address,
          applicantName: p.applicantName,
          city: p.city || undefined,
          county: p.county || undefined,
          valuationRaw: p.valuationRaw || undefined,
          permitType: p.permitType || undefined,
        })),
      });

      setImportResult(result);

      // Upsert builders for newly added permits
      // This is a simplified version - in production you'd want to batch this
      if (result.added > 0) {
        // Re-fetch permits to get their IDs, then upsert builders
        // For now, we'll skip this step and let the user manually trigger builder rollup
      }

      setParsedData([]);
    } catch (err) {
      setError(`Import failed: ${err}`);
    } finally {
      setImporting(false);
    }
  };

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">Upload Permits</h1>

      {/* Step 1: Select Jurisdiction */}
      <div className="bg-gray-50 p-4 rounded mb-6">
        <h2 className="text-lg font-semibold mb-4">Step 1: Select Jurisdiction</h2>
        <input
          type="text"
          value={jurisdiction}
          onChange={(e) => setJurisdiction(e.target.value)}
          placeholder="e.g., dallas_county, plano, frisco"
          className="border rounded px-3 py-2 w-full max-w-md"
        />
        <p className="text-sm text-gray-600 mt-2">
          Use lowercase with underscores (e.g., dallas_county)
        </p>
      </div>

      {/* Step 2: Upload File */}
      <div className="bg-gray-50 p-4 rounded mb-6">
        <h2 className="text-lg font-semibold mb-4">Step 2: Upload File</h2>
        <input
          type="file"
          accept=".csv,.json"
          onChange={handleFileUpload}
          disabled={!jurisdiction}
          className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100 disabled:opacity-50"
        />
        <p className="text-sm text-gray-600 mt-2">
          Accepts CSV or JSON files. Common column names are automatically mapped.
        </p>
      </div>

      {/* Error Display */}
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 p-4 rounded mb-6">
          {error}
        </div>
      )}

      {/* Import Result */}
      {importResult && (
        <div className="bg-green-50 border border-green-200 p-4 rounded mb-6">
          <h3 className="font-semibold text-green-800">Import Complete</h3>
          <p className="text-green-700">
            Added: {importResult.added} | Skipped (duplicates): {importResult.skipped}
          </p>
          {importResult.errors.length > 0 && (
            <div className="mt-2">
              <p className="text-red-700">Errors:</p>
              <ul className="list-disc list-inside text-sm text-red-600">
                {importResult.errors.slice(0, 5).map((err, i) => (
                  <li key={i}>{err}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      {/* Step 3: Preview & Import */}
      {parsedData.length > 0 && (
        <div className="bg-gray-50 p-4 rounded mb-6">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-lg font-semibold">
              Step 3: Preview ({parsedData.length} permits)
            </h2>
            <button
              onClick={handleImport}
              disabled={importing}
              className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700 disabled:bg-gray-400"
            >
              {importing ? "Importing..." : "Import All"}
            </button>
          </div>

          <div className="overflow-x-auto max-h-96">
            <table className="min-w-full bg-white border rounded text-sm">
              <thead className="bg-gray-100 sticky top-0">
                <tr>
                  <th className="px-3 py-2 text-left">Permit ID</th>
                  <th className="px-3 py-2 text-left">Address</th>
                  <th className="px-3 py-2 text-left">Applicant</th>
                  <th className="px-3 py-2 text-left">Issue Date</th>
                  <th className="px-3 py-2 text-left">Valuation</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {parsedData.slice(0, 50).map((permit, i) => (
                  <tr key={i} className="hover:bg-gray-50">
                    <td className="px-3 py-2">{permit.permitId || "-"}</td>
                    <td className="px-3 py-2">{permit.address || "-"}</td>
                    <td className="px-3 py-2">{permit.applicantName || "-"}</td>
                    <td className="px-3 py-2">{permit.issueDate || "-"}</td>
                    <td className="px-3 py-2">{permit.valuationRaw || "-"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {parsedData.length > 50 && (
              <p className="text-sm text-gray-600 mt-2">
                Showing first 50 of {parsedData.length} permits
              </p>
            )}
          </div>
        </div>
      )}

      {/* Column Mapping Info */}
      <div className="bg-blue-50 p-4 rounded">
        <h3 className="font-semibold text-blue-800 mb-2">Column Mapping</h3>
        <p className="text-sm text-blue-700 mb-2">
          The following column names are automatically recognized:
        </p>
        <ul className="text-sm text-blue-600 list-disc list-inside">
          <li>Permit ID: permitId, permit_id, id, permit number</li>
          <li>Address: address, property_address, site_address, location</li>
          <li>Applicant: applicantName, applicant, builder, contractor, owner</li>
          <li>Issue Date: issueDate, issue_date, date, issued</li>
          <li>Valuation: valuation, value, project_value, estimated_value</li>
          <li>City: city</li>
          <li>County: county</li>
          <li>Type: permitType, permit_type, type, description</li>
        </ul>
      </div>
    </div>
  );
}

// Helper function to parse CSV line (handles quoted values)
function parseCSVLine(line: string): string[] {
  const result: string[] = [];
  let current = "";
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const char = line[i];

    if (char === '"') {
      inQuotes = !inQuotes;
    } else if (char === "," && !inQuotes) {
      result.push(current.trim());
      current = "";
    } else {
      current += char;
    }
  }

  result.push(current.trim());
  return result;
}
