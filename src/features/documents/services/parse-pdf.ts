import "server-only";

import { PDFParse } from "pdf-parse";
import type { ParsedSegment } from "@/features/documents/types/document.types";

function normalizeWhitespace(input: string): string {
  return input
    .replace(/\r\n/g, "\n")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export async function parsePdfBuffer(buffer: Buffer): Promise<ParsedSegment[]> {
  const parser = new PDFParse({ data: new Uint8Array(buffer) });

  try {
    const result = await parser.getText();
    const segments: ParsedSegment[] = [];

    for (const page of result.pages) {
      const cleaned = normalizeWhitespace(page.text || "");
      if (!cleaned) continue;

      segments.push({
        content: cleaned,
        metadata: {
          pageNumber: page.num,
        },
      });
    }

    if (segments.length === 0 && result.text) {
      const fallbackText = normalizeWhitespace(result.text);
      if (fallbackText) {
        segments.push({
          content: fallbackText,
          metadata: { pageNumber: 1 },
        });
      }
    }

    return segments;
  } finally {
    await parser.destroy();
  }
}
