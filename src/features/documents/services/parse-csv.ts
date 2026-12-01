import "server-only";

import Papa from "papaparse";
import type { ParsedSegment } from "@/features/documents/types/document.types";

const ROWS_PER_SEGMENT = 5;

export function parseCsvBuffer(buffer: Buffer): ParsedSegment[] {
  const text = buffer.toString("utf-8").replace(/^\uFEFF/, "");

  const parsed = Papa.parse<Record<string, unknown>>(text, {
    header: true,
    skipEmptyLines: "greedy",
    transformHeader: (header) => header.trim(),
  });

  if (parsed.errors.length > 0 && parsed.data.length === 0) {
    throw new Error(
      `Failed to parse CSV: ${parsed.errors[0]?.message || "Invalid CSV format."}`
    );
  }

  const formattedRows: { rowNumber: number; text: string }[] = [];

  parsed.data.forEach((row, index) => {
    const entries = Object.entries(row)
      .map(([key, value]) => {
        const cleanKey = key.trim();
        const cleanVal = value == null ? "" : String(value).trim();
        return cleanKey && cleanVal ? `${cleanKey}: ${cleanVal}` : null;
      })
      .filter((item): item is string => item !== null);

    if (entries.length > 0) {
      const rowNumber = index + 1;
      formattedRows.push({
        rowNumber,
        text: `Row ${rowNumber} — ${entries.join(" | ")}`,
      });
    }
  });

  const segments: ParsedSegment[] = [];
  for (let i = 0; i < formattedRows.length; i += ROWS_PER_SEGMENT) {
    const group = formattedRows.slice(i, i + ROWS_PER_SEGMENT);
    const startRow = group[0].rowNumber;
    const endRow = group[group.length - 1].rowNumber;
    const rowRange =
      startRow === endRow ? `Row ${startRow}` : `Rows ${startRow}-${endRow}`;

    segments.push({
      content: group.map((item) => item.text).join("\n"),
      metadata: {
        rowRange,
      },
    });
  }

  return segments;
}
