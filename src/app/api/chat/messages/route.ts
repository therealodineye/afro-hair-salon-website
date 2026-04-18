import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

// GET /api/chat/messages?sessionId=xxx&after=<iso-timestamp>
// Returns new messages from human agents since `after`
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const sessionId = searchParams.get("sessionId");
  const after = searchParams.get("after");

  if (!sessionId) {
    return NextResponse.json({ error: "sessionId required" }, { status: 400 });
  }

  const session = await prisma.chatSession.findUnique({
    where: { id: sessionId },
  });
  if (!session) {
    return NextResponse.json({ error: "Session not found" }, { status: 404 });
  }

  const whereClause: {
    sessionId: string;
    role: string;
    createdAt?: { gt: Date };
  } = {
    sessionId,
    role: "human_agent",
  };

  if (after) {
    whereClause.createdAt = { gt: new Date(after) };
  }

  const messages = await prisma.chatMessage.findMany({
    where: whereClause,
    orderBy: { createdAt: "asc" },
  });

  return NextResponse.json({
    sessionStatus: session.status,
    messages: messages.map((m) => ({
      id: m.id,
      content: m.content,
      createdAt: m.createdAt.toISOString(),
    })),
  });
}
