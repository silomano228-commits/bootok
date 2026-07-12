import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

type RouteContext = { params: Promise<{ id: string }> };

export async function POST(
  request: NextRequest,
  context: RouteContext
) {
  try {
    const { id } = await context.params;
    const { adminId, adminDecision } = await request.json();

    if (!adminDecision || !["CONFIRMED", "OVERRIDDEN_VALIDATED", "OVERRIDDEN_REJECTED"].includes(adminDecision)) {
      return NextResponse.json(
        { error: "adminDecision doit être CONFIRMED, OVERRIDDEN_VALIDATED ou OVERRIDDEN_REJECTED" },
        { status: 400 }
      );
    }

    const comment = await db.comment.findUnique({ where: { id } });
    if (!comment) {
      return NextResponse.json({ error: "Commentaire non trouvé" }, { status: 404 });
    }

    // Determine moderation status based on admin decision
    let moderationStatus: string;
    switch (adminDecision) {
      case "CONFIRMED":
        moderationStatus = comment.score && comment.score >= 50 ? "APPROVED" : "REJECTED";
        break;
      case "OVERRIDDEN_VALIDATED":
        moderationStatus = "APPROVED";
        break;
      case "OVERRIDDEN_REJECTED":
        moderationStatus = "REJECTED";
        break;
      default:
        moderationStatus = comment.moderationStatus;
    }

    const updated = await db.$transaction(async (tx) => {
      const result = await tx.comment.update({
        where: { id },
        data: {
          adminDecision,
          moderationStatus,
        },
        include: {
          participantMission: {
            include: {
              user: { select: { id: true, name: true } },
              mission: {
                include: {
                  campaign: { select: { videoTitle: true } },
                },
              },
            },
          },
        },
      });

      // Audit log
      await tx.auditLog.create({
        data: {
          userId: adminId || null,
          action: "COMMENT_MODERATED",
          details: `Commentaire modéré - décision: ${adminDecision}, statut: ${moderationStatus}`,
        },
      });

      return result;
    });

    return NextResponse.json(updated);
  } catch (error: any) {
    if (error.code === "P2025") {
      return NextResponse.json({ error: "Commentaire non trouvé" }, { status: 404 });
    }
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}