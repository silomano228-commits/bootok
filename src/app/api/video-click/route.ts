import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

const MIN_VIDEO_DURATION = 15; // seconds

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { missionId, userId, duration } = body;

    if (!missionId || !userId) {
      return NextResponse.json(
        { error: "missionId et userId sont requis" },
        { status: 400 }
      );
    }

    // Verify mission exists
    const mission = await db.mission.findUnique({ where: { id: missionId } });
    if (!mission) {
      return NextResponse.json(
        { error: "Mission non trouvée" },
        { status: 404 }
      );
    }

    // Verify user exists
    const user = await db.user.findUnique({ where: { id: userId } });
    if (!user) {
      return NextResponse.json(
        { error: "Utilisateur non trouvé" },
        { status: 404 }
      );
    }

    const durationSec = typeof duration === "number" ? duration : 0;
    const completed = durationSec >= MIN_VIDEO_DURATION;

    const videoClick = await db.$transaction(async (tx) => {
      const click = await tx.videoClick.create({
        data: {
          missionId,
          userId,
          duration: durationSec,
          completed,
        },
      });

      // If video watching completed, auto-check WATCH task on participant mission
      if (completed) {
        const pm = await tx.participantMission.findUnique({
          where: { userId_missionId: { userId, missionId } },
        });

        if (pm) {
          const currentTasks: Record<string, boolean> =
            typeof pm.tasksCompleted === "string"
              ? JSON.parse(pm.tasksCompleted)
              : pm.tasksCompleted || {};

          if (!currentTasks.WATCH) {
            currentTasks.WATCH = true;

            // Determine status
            const missionTasks: string[] = JSON.parse(mission.tasks);
            const allCompleted = missionTasks.every(
              (t) => currentTasks[t] === true
            );

            await tx.participantMission.update({
              where: { id: pm.id },
              data: {
                tasksCompleted: JSON.stringify(currentTasks),
                status: allCompleted ? "COMPLETED" : "IN_PROGRESS",
              },
            });
          }
        }
      }

      return click;
    });

    return NextResponse.json(videoClick, { status: 201 });
  } catch (error: any) {
    console.error("Video click error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}