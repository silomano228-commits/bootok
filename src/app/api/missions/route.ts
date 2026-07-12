import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get("userId");
    const page = parseInt(searchParams.get("page") || "1");
    const limit = parseInt(searchParams.get("limit") || "20");

    if (!userId) {
      return NextResponse.json({ error: "userId requis" }, { status: 400 });
    }

    // Get mission IDs the user has already joined
    const existingParticipations = await db.participantMission.findMany({
      where: { userId },
      select: { missionId: true },
    });
    const joinedMissionIds = existingParticipations.map((p) => p.missionId);

    const where: any = {
      status: "ACTIVE",
      campaign: { status: "PUBLISHED" },
      currentSlots: { lt: db.mission.fields.maxSlots }, // has open slots
    };

    if (joinedMissionIds.length > 0) {
      where.id = { notIn: joinedMissionIds };
    }

    const [missions, total] = await Promise.all([
      db.mission.findMany({
        where,
        include: {
          campaign: {
            include: {
              promoteur: { select: { id: true, name: true, avatar: true } },
            },
          },
          _count: { select: { participantMissions: true } },
        },
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * limit,
        take: limit,
      }),
      db.mission.count({ where }),
    ]);

    return NextResponse.json({ data: missions, total });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}