import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { getServerSession } from "@/lib/auth";
import { db } from "@/lib/db";
import {
  MAX_DOCUMENT_SIZE_BYTES,
  resolveDocumentType,
  uploadTitleSchema,
} from "@/features/documents/schemas/document-schema";
import { ingestDocument } from "@/features/documents/services/ingest-document";

export async function POST(request: Request) {
  const session = await getServerSession();
  if (!session) {
    return NextResponse.json(
      { success: false, message: "Unauthorized." },
      { status: 401 }
    );
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json(
      { success: false, message: "Invalid multipart form payload." },
      { status: 400 }
    );
  }

  const fileEntry = formData.get("file");
  if (!(fileEntry instanceof File)) {
    return NextResponse.json(
      { success: false, message: "No file was provided." },
      { status: 400 }
    );
  }

  if (fileEntry.size <= 0) {
    return NextResponse.json(
      { success: false, message: "Uploaded file cannot be empty." },
      { status: 400 }
    );
  }

  if (fileEntry.size > MAX_DOCUMENT_SIZE_BYTES) {
    return NextResponse.json(
      { success: false, message: "File exceeds the 10 MB maximum limit." },
      { status: 413 }
    );
  }

  const fileType = resolveDocumentType(fileEntry.name, fileEntry.type);
  if (!fileType) {
    return NextResponse.json(
      {
        success: false,
        message: "Only PDF and CSV files are supported.",
      },
      { status: 415 }
    );
  }

  const rawTitle = formData.get("title");
  const fallbackTitle = fileEntry.name.replace(/\.(pdf|csv)$/i, "").trim();
  const titleCandidate =
    typeof rawTitle === "string" && rawTitle.trim().length > 0
      ? rawTitle.trim()
      : fallbackTitle || fileEntry.name;

  const parsedTitle = uploadTitleSchema.safeParse(titleCandidate);
  if (!parsedTitle.success) {
    return NextResponse.json(
      {
        success: false,
        message: parsedTitle.error.issues[0]?.message || "Invalid title.",
      },
      { status: 400 }
    );
  }

  const document = await db.document.create({
    data: {
      userId: session.user.id,
      title: parsedTitle.data,
      fileName: fileEntry.name,
      fileType,
      fileSize: fileEntry.size,
      status: "PROCESSING",
      totalChunks: 0,
    },
    select: {
      id: true,
      title: true,
      fileName: true,
      fileType: true,
    },
  });

  try {
    const arrayBuffer = await fileEntry.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    const { totalChunks } = await ingestDocument({
      documentId: document.id,
      title: document.title,
      fileType: document.fileType,
      buffer,
    });

    revalidatePath("/documents");
    revalidatePath("/chat");

    return NextResponse.json(
      {
        success: true,
        message: `Successfully indexed "${document.title}" (${totalChunks} chunks).`,
        data: {
          documentId: document.id,
          totalChunks,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "Failed to process and index the uploaded document.";

    return NextResponse.json(
      {
        success: false,
        message,
      },
      { status: 422 }
    );
  }
}
