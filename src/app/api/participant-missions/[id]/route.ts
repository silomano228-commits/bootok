import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getLevelFromMissions, LEVELS } from "@/lib/constants";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(
  _request: NextRequest,
  context: RouteContext
) {
  try {
    const { id } = await context.params;

    const participantMission = await db.participantMission.findUnique({
      where: { id },
      include: {
        user: { select: { id: true, name: true, email: true, avatar: true, reputation: true } },
        mission: {
          include: {
            campaign: {
              include: {
                promoteur: { select: { id: true, name: true, email: true, avatar: true } },
              },
            },
          },
        },
        comments: {
          orderBy: { createdAt: "desc" },
        },
        ratings: true,
      },
    });

    if (!participantMission) {
      return NextResponse.json({ error: "Mission participant non trouvée" }, { status: 404 });
    }

    return NextResponse.json(participantMission);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function PATCH(
  request: NextRequest,
  context: RouteContext
) {
  try {
    const { id } = await context.params;
    const body = await request.json();
    const { tasksCompleted, status, commentText, commentProofUrl, screenshotUrls } = body;

    const existing = await db.participantMission.findUnique({
      where: { id },
      include: {
        mission: {
          include: {
            campaign: { select: { promoteurId: true } },
          },
        },
      },
    });

    if (!existing) {
      return NextResponse.json({ error: "Mission participant non trouvée" }, { status: 404 });
    }

    const data: Record<string, unknown> = {};

    if (tasksCompleted) {
      data.tasksCompleted = JSON.stringify(tasksCompleted);
    }

    if (commentProofUrl !== undefined) {
      data.commentProofUrl = commentProofUrl;
    }

    if (screenshotUrls !== undefined) {
      data.screenshotUrls = typeof screenshotUrls === 'string' ? screenshotUrls : JSON.stringify(screenshotUrls);
    }

    if (status) {
      // Validate status transitions
      const validTransitions: Record<string, string[]> = {
        ACCEPTED: ["IN_PROGRESS", "COMPLETED"],
        IN_PROGRESS: ["COMPLETED"],
        COMPLETED: [],
        VALIDATED: [],
        REFUSED: [],
      };

      if (validTransitions[existing.status] && !validTransitions[existing.status].includes(status)) {
        return NextResponse.json(
          { error: `Transition invalide: ${existing.status} → ${status}` },
          { status: 400 }
        );
      }
      data.status = status;
    }

    // If all tasks completed and status is COMPLETED, update accordingly
    if (tasksCompleted) {
      const allTasks: string[] = JSON.parse(existing.mission.tasks);
      const allCompleted = allTasks.every((t) => tasksCompleted[t] === true);
      if (allCompleted && (!status || status === "COMPLETED")) {
        data.status = "COMPLETED";
      } else if (tasksCompleted && !allCompleted && !status) {
        data.status = "IN_PROGRESS";
      }
    }

    const updated = await db.$transaction(async (tx) => {
      const pm = await tx.participantMission.update({
        where: { id },
        data,
        include: {
          mission: {
            include: {
              campaign: { select: { videoTitle: true, id: true, promoteurId: true } },
            },
          },
          ratings: true,
        },
      });

      // Create comment if provided
      if (commentText) {
        await tx.comment.create({
          data: {
            participantMissionId: id,
            content: commentText,
            moderationStatus: "PENDING",
          },
        });
      }

      // When status changes to COMPLETED and all tasks are done, update user stats
      if (data.status === "COMPLETED" && existing.status !== "COMPLETED") {
        const user = await tx.user.findUnique({
          where: { id: existing.userId },
          select: { totalMissionsCompleted: true, level: true },
        });

        if (user) {
          const newCompletedCount = user.totalMissionsCompleted + 1;
          const newLevel = getLevelFromMissions(newCompletedCount);

          const updateData: Record<string, unknown> = {
            totalMissionsCompleted: newCompletedCount,
          };

          // Level up
          if (newLevel > user.level) {
            updateData.level = newLevel;
            const levelInfo = LEVELS[Math.min(newLevel - 1, LEVELS.length - 1)];

            // Create level up notification
            await tx.notification.create({
              data: {
                userId: existing.userId,
                title: "Niveau supérieur !",
                message: `Félicitations ! Vous êtes passé au niveau ${newLevel} : ${levelInfo.name}`,
                type: "LEVEL_UP",
              },
            });
          }

          // Create mission completed notification
          await tx.notification.create({
            data: {
              userId: existing.userId,
              title: "Mission soumise",
              message: `Votre mission "${pm.mission?.campaign?.videoTitle || 'Mission'}" a été soumise et est en attente de validation.`,
              type: "NEW_MISSION",
            },
          });

          await tx.user.update({
            where: { id: existing.userId },
            data: updateData,
          });
        }
      }

      return pm;
    });

    return NextResponse.json(updated);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}