import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

type RouteContext = { params: Promise<{ id: string }> };

export async function POST(
  request: NextRequest,
  context: RouteContext
) {
  try {
    const { id } = await context.params;
    const { adminId, reason } = await request.json();

    const pm = await db.participantMission.findUnique({
      where: { id },
      include: {
        user: true,
        mission: {
          include: {
            campaign: { include: { promoteur: true } },
          },
        },
      },
    });

    if (!pm) {
      return NextResponse.json({ error: "Mission participant non trouvée" }, { status: 404 });
    }

    if (pm.status !== "COMPLETED") {
      return NextResponse.json({ error: "Seule une mission terminée peut être refusée" }, { status: 400 });
    }

    const reward = pm.mission.reward;
    const promoteurId = pm.mission.campaign.promoteurId;

    const result = await db.$transaction(async (tx) => {
      // Update participant mission
      const updated = await tx.participantMission.update({
        where: { id },
        data: {
          status: "REFUSED",
          refusedReason: reason || "Mission refusée par l'administration",
        },
      });

      // Unblock the reward back to promoteur
      // The reward was already in blocked balance from the campaign creation
      // When validated, we debit from blocked. When refused, we move from blocked back to available
      await tx.wallet.update({
        where: { userId: promoteurId },
        data: {
          balanceBlocked: { decrement: reward },
          balanceAvailable: { increment: reward },
        },
      });

      // Create BUDGET_UNBLOCK transaction
      await tx.transaction.create({
        data: {
          userId: promoteurId,
          type: "BUDGET_UNBLOCK",
          amount: reward,
          status: "VALIDATED",
          description: `Budget débloqué - mission refusée pour ${pm.user.name}`,
          referenceId: pm.id,
        },
      });

      // Create notification for participant
      await tx.notification.create({
        data: {
          userId: pm.userId,
          title: "Mission refusée",
          message: `Votre mission a été refusée. Raison: ${reason || "Non spécifiée"}`,
          type: "CAMPAIGN_REFUSED",
        },
      });

      // Create audit log
      await tx.auditLog.create({
        data: {
          userId: adminId || null,
          campaignId: pm.mission.campaignId,
          action: "PARTICIPANT_MISSION_REFUSED",
          details: `Mission de ${pm.user.name} refusée - raison: ${reason || "Non spécifiée"}`,
        },
      });

      return updated;
    });

    return NextResponse.json(result);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}