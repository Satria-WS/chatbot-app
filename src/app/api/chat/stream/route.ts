import { NextResponse } from "next/server";
import { getServerSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { DEEPSEEK_MODEL, getDeepSeekClient } from "@/lib/deepseek";
import { searchSimilarChunks } from "@/features/chat/queries/search-similar-chunks";
import { streamChatSchema } from "@/features/chat/schemas/chat-schema";
import type { CitationItem } from "@/features/chat/types/chat.types";

const NO_CONTEXT_RESPONSE =
  "I could not find relevant information in your uploaded documents to answer that question. Try rephrasing your query, broadening the document scope, or uploading a document that covers this topic.";

function formatSseEvent(event: string, data: unknown): Uint8Array {
  return new TextEncoder().encode(
    `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`
  );
}

function deriveSessionTitle(prompt: string): string {
  const clean = prompt.replace(/\s+/g, " ").trim();
  if (clean.length <= 56) return clean;
  return `${clean.slice(0, 53)}...`;
}

export async function POST(request: Request) {
  const authSession = await getServerSession();
  if (!authSession) {
    return NextResponse.json(
      { success: false, message: "Unauthorized." },
      { status: 401 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { success: false, message: "Invalid JSON payload." },
      { status: 400 }
    );
  }

  const parsed = streamChatSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        success: false,
        message: parsed.error.issues[0]?.message || "Invalid chat request.",
      },
      { status: 400 }
    );
  }

  const { sessionId, prompt, documentIds } = parsed.data;

  const chatSession = await db.chatSession.findFirst({
    where: {
      id: sessionId,
      userId: authSession.user.id,
    },
    select: {
      id: true,
      title: true,
      documentIds: true,
    },
  });

  if (!chatSession) {
    return NextResponse.json(
      { success: false, message: "Chat session not found." },
      { status: 404 }
    );
  }

  let scopedDocumentIds = chatSession.documentIds;
  if (documentIds !== undefined) {
    if (documentIds.length === 0) {
      scopedDocumentIds = [];
    } else {
      const ownedDocs = await db.document.findMany({
        where: {
          id: { in: documentIds },
          userId: authSession.user.id,
          status: "READY",
        },
        select: { id: true },
      });
      scopedDocumentIds = ownedDocs.map((d) => d.id);
    }
  }

  const recentHistory = await db.chatMessage.findMany({
    where: { sessionId: chatSession.id },
    orderBy: { createdAt: "desc" },
    take: 6,
    select: {
      role: true,
      content: true,
    },
  });

  const nextTitle =
    chatSession.title === "New Conversation"
      ? deriveSessionTitle(prompt)
      : chatSession.title;

  await db.$transaction([
    db.chatMessage.create({
      data: {
        sessionId: chatSession.id,
        role: "user",
        content: prompt,
      },
    }),
    db.chatSession.update({
      where: { id: chatSession.id },
      data: {
        title: nextTitle,
        documentIds: scopedDocumentIds,
      },
    }),
  ]);

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      try {
        const chunks = await searchSimilarChunks({
          userId: authSession.user.id,
          query: prompt,
          documentIds: scopedDocumentIds,
          topK: 5,
          minSimilarity: 0.45,
        });

        const citations: CitationItem[] = chunks.map((chunk, index) => ({
          sourceIndex: index + 1,
          chunkId: chunk.chunkId,
          documentId: chunk.documentId,
          documentTitle: chunk.documentTitle,
          fileName: chunk.fileName,
          location: chunk.location,
          snippet:
            chunk.content.length > 320
              ? `${chunk.content.slice(0, 317)}...`
              : chunk.content,
          similarity: chunk.similarity,
        }));

        if (chunks.length === 0) {
          controller.enqueue(
            formatSseEvent("token", { delta: NO_CONTEXT_RESPONSE })
          );
          controller.enqueue(formatSseEvent("citations", { citations: [] }));

          const saved = await db.chatMessage.create({
            data: {
              sessionId: chatSession.id,
              role: "assistant",
              content: NO_CONTEXT_RESPONSE,
              citations: [],
            },
            select: { id: true },
          });

          controller.enqueue(
            formatSseEvent("done", {
              messageId: saved.id,
              sessionTitle: nextTitle,
            })
          );
          controller.close();
          return;
        }

        const contextBlock = chunks
          .map(
            (chunk, index) =>
              `[Source ${index + 1}] (${chunk.documentTitle} | ${chunk.fileName} | ${chunk.location} | similarity: ${(chunk.similarity * 100).toFixed(1)}%)\n${chunk.content}`
          )
          .join("\n\n---\n\n");

        const systemPrompt = [
          "You are DocuMind AI, an accurate enterprise knowledge assistant.",
          "Answer the user's question using ONLY the numbered context excerpts below.",
          "Cite every factual claim inline using the exact bracketed marker, such as [Source 1] or [Source 2].",
          "If the provided sources do not contain enough information to answer any part of the question, state clearly that the uploaded documents do not cover that part. Never invent facts or extrapolate beyond the sources.",
          "",
          "CONTEXT EXCERPTS:",
          contextBlock,
        ].join("\n");

        const orderedHistory = [...recentHistory]
          .reverse()
          .map((item) => ({
            role: (item.role === "assistant" ? "assistant" : "user") as
              | "user"
              | "assistant",
            content: item.content,
          }));

        const deepseek = getDeepSeekClient();
        const completion = await deepseek.chat.completions.create({
          model: DEEPSEEK_MODEL,
          stream: true,
          temperature: 0.2,
          messages: [
            { role: "system", content: systemPrompt },
            ...orderedHistory,
            { role: "user", content: prompt },
          ],
        });

        let fullAnswer = "";
        for await (const part of completion) {
          const delta = part.choices[0]?.delta?.content ?? "";
          if (!delta) continue;
          fullAnswer += delta;
          controller.enqueue(formatSseEvent("token", { delta }));
        }

        const finalAnswer = fullAnswer.trim() || NO_CONTEXT_RESPONSE;

        controller.enqueue(formatSseEvent("citations", { citations }));

        const savedMessage = await db.chatMessage.create({
          data: {
            sessionId: chatSession.id,
            role: "assistant",
            content: finalAnswer,
            citations,
          },
          select: { id: true },
        });

        await db.chatSession.update({
          where: { id: chatSession.id },
          data: { updatedAt: new Date() },
        });

        controller.enqueue(
          formatSseEvent("done", {
            messageId: savedMessage.id,
            sessionTitle: nextTitle,
          })
        );
        controller.close();
      } catch (error) {
        const message =
          error instanceof Error
            ? error.message
            : "An error occurred while generating the response.";
        controller.enqueue(formatSseEvent("error", { message }));
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    },
  });
}
