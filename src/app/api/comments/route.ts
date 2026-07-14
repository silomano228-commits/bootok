import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const moderationStatus = searchParams.get("moderationStatus");
    const userId = searchParams.get("userId");
    const page = parseInt(searchParams.get("page") || "1");
    const limit = parseInt(searchParams.get("limit") || "50");

    const where: any = {};
    if (moderationStatus) where.moderationStatus = moderationStatus;
    if (userId) {
      where.participantMission = { userId };
    }

    const [comments, total] = await Promise.all([
      db.comment.findMany({
        where,
        include: {
          participantMission: {
            include: {
              user: { select: { id: true, name: true, avatar: true } },
              mission: {
                include: {
                  campaign: { select: { videoTitle: true, videoPlatform: true, videoUrl: true } },
                },
              },
            },
          },
        },
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * limit,
        take: limit,
      }),
      db.comment.count({ where }),
    ]);

    return NextResponse.json({ data: comments, total });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}