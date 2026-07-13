import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

type RouteContext = { params: Promise<{ id: string }> };

export async function POST(
  request: NextRequest,
  context: RouteContext
) {
  try {
    const { id: missionId } = await context.params;
    const { userId } = await request.json();

    if (!missionId || !userId) {
      return NextResponse.json({ error: "missionId et userId requis" }, { status: 400 });
    }

    // Check mission is active and has slots
    const mission = await db.mission.findUnique({ where: { id: missionId } });
    if (!mission) {
      return NextResponse.json({ error: "Mission non trouvée" }, { status: 404 });
    }
    if (mission.status !== "ACTIVE") {
      return NextResponse.json({ error: "Cette mission n'est plus disponible" }, { status: 400 });
    }
    if (mission.currentSlots >= mission.maxSlots) {
      return NextResponse.json({ error: "Cette mission est complète" }, { status: 400 });
    }

    // Check user hasn't already joined
    const existing = await db.participantMission.findUnique({
      where: { userId_missionId: { userId, missionId } },
    });
    if (existing) {
      return NextResponse.json({ error: "Vous avez déjà rejoint cette mission" }, { status: 400 });
    }

    // Create participant mission and increment slots atomically
    const result = await db.$transaction(async (tx) => {
      // Re-check slots in transaction
      const freshMission = await tx.mission.findUnique({ where: { id: missionId } });
      if (!freshMission || freshMission.currentSlots >= freshMission.maxSlots) {
        throw new Error("Cette mission est complète");
      }

      const participantMission = await tx.participantMission.create({
        data: {
          userId,
          missionId,
          status: "ACCEPTED",
          tasksCompleted: "{}",
        },
      });

      // Increment mission slots
      await tx.mission.update({
        where: { id: missionId },
        data: { currentSlots: { increment: 1 } },
      });

      // Check if mission is now full
      const updatedMission = await tx.mission.findUnique({ where: { id: missionId } });
      if (updatedMission && updatedMission.currentSlots >= updatedMission.maxSlots) {
        await tx.mission.update({
          where: { id: missionId },
          data: { status: "FULL" },
        });
      }

      // Update campaign participant count
      await tx.campaign.update({
        where: { id: freshMission.campaignId },
        data: { currentParticipants: { increment: 1 } },
      });

      return participantMission;
    });

    // Create notification
    const fullMission = await db.mission.findUnique({
      where: { id: missionId },
      include: { campaign: { select: { videoTitle: true } } },
    });

    await db.notification.create({
      data: {
        userId,
        title: "Mission acceptée",
        message: `Vous avez rejoint la mission pour "${fullMission?.campaign.videoTitle || "Vidéo"}"`,
        type: "NEW_MISSION",
      },
    });

    return NextResponse.json(result, { status: 201 });
  } catch (error: any) {
    if (error.message.includes("complète")) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}