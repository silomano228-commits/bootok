import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { Prisma } from "@prisma/client";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get("userId");

    if (!userId) {
      return NextResponse.json({ error: "userId requis" }, { status: 400 });
    }

    // Get all messages involving this user, grouped by the other user
    // Use a subquery approach to get the latest message for each conversation
    const conversations = await db.$queryRaw<
      Array<{
        otherUserId: string;
        otherUserName: string;
        otherUserAvatar: string | null;
        lastMessageContent: string;
        lastMessageAt: Date;
        unreadCount: number;
      }>
    >(Prisma.sql`
      SELECT 
        u.id as "otherUserId",
        u.name as "otherUserName",
        u.avatar as "otherUserAvatar",
        m.content as "lastMessageContent",
        m."createdAt" as "lastMessageAt",
        (SELECT COUNT(*) FROM Message WHERE "senderId" = u.id AND "receiverId" = ${userId} AND "read" = 0) as "unreadCount"
      FROM Message m
      JOIN User u ON (
        (m."senderId" = ${userId} AND m."receiverId" = u.id) OR 
        (m."receiverId" = ${userId} AND m."senderId" = u.id)
      )
      WHERE m."createdAt" = (
        SELECT MAX(m2."createdAt") 
        FROM Message m2 
        WHERE (m2."senderId" = ${userId} AND m2."receiverId" = u.id) OR 
              (m2."receiverId" = ${userId} AND m2."senderId" = u.id)
      )
      GROUP BY u.id, u.name, u.avatar, m.content, m."createdAt"
      ORDER BY m."createdAt" DESC
    `);

    return NextResponse.json(conversations);
  } catch (error: any) {
    console.error("Conversations error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}