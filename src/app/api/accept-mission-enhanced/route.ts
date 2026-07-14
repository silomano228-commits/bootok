import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { MAX_DAILY_MISSIONS, getLevelFromMissions } from "@/lib/constants";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { missionId, userId } = body;

    if (!missionId || !userId) {
      return NextResponse.json({ error: "missionId et userId requis" }, { status: 400 });
    }

    // Fetch user
    const user = await db.user.findUnique({ where: { id: userId } });
    if (!user) {
      return NextResponse.json({ error: "Utilisateur non trouvé" }, { status: 404 });
    }

    // Check daily limit
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const todayStart = new Date(today);
    const todayEnd = new Date(today);
    todayEnd.setHours(23, 59, 59, 999);

    const dailyCount = await db.participantMission.count({
      where: {
        userId,
        createdAt: {
          gte: todayStart,
          lte: todayEnd,
        },
      },
    });

    if (dailyCount >= MAX_DAILY_MISSIONS) {
      return NextResponse.json(
        {
          error: `Limite quotidienne atteinte`,
          message: `Vous avez accepté ${MAX_DAILY_MISSIONS} missions aujourd'hui. Revenez demain !`,
          code: "DAILY_LIMIT_REACHED",
          dailyCount,
          maxDaily: MAX_DAILY_MISSIONS,
        },
        { status: 429 }
      );
    }

    // Fetch mission with campaign
    const mission = await db.mission.findUnique({
      where: { id: missionId },
      include: { campaign: true },
    });

    if (!mission) {
      return NextResponse.json({ error: "Mission non trouvée" }, { status: 404 });
    }

    if (mission.status !== "ACTIVE") {
      return NextResponse.json({ error: "Cette mission n'est plus disponible" }, { status: 400 });
    }

    if (mission.currentSlots >= mission.maxSlots) {
      return NextResponse.json({ error: "Cette mission est complète" }, { status: 400 });
    }

    // Check if already accepted
    const existing = await db.participantMission.findUnique({
      where: { userId_missionId: { userId, missionId } },
    });

    if (existing) {
      return NextResponse.json({ error: "Vous avez déjà accepté cette mission" }, { status: 409 });
    }

    // Create participant mission and increment slots in transaction
    const participantMission = await db.$transaction(async (tx) => {
      const pm = await tx.participantMission.create({
        data: {
          userId,
          missionId,
          status: "ACCEPTED",
          tasksCompleted: "{}",
        },
        include: {
          mission: {
            include: {
              campaign: { select: { videoTitle: true, videoUrl: true, videoPlatform: true } },
            },
          },
        },
      });

      await tx.mission.update({
        where: { id: missionId },
        data: { currentSlots: { increment: 1 } },
      });

      // Increment campaign currentParticipants
      await tx.campaign.update({
        where: { id: mission.campaignId },
        data: { currentParticipants: { increment: 1 } },
      });

      // Reset daily counter if new day
      const needsReset =
        !user.lastMissionDate ||
        new Date(user.lastMissionDate).toDateString() !== new Date().toDateString();

      await tx.user.update({
        where: { id: userId },
        data: {
          dailyMissionCount: needsReset ? 1 : { increment: 1 },
          lastMissionDate: new Date(),
        },
      });

      return pm;
    });

    return NextResponse.json(participantMission, { status: 201 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}