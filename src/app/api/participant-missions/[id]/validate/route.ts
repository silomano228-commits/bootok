import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { COMMISSION_RATE } from "@/lib/constants";

type RouteContext = { params: Promise<{ id: string }> };

export async function POST(
  request: NextRequest,
  context: RouteContext
) {
  try {
    const { id } = await context.params;
    const { adminId } = await request.json();

    const pm = await db.participantMission.findUnique({
      where: { id },
      include: {
        user: true,
        mission: {
          include: {
            campaign: {
              include: { promoteur: true },
            },
          },
        },
      },
    });

    if (!pm) {
      return NextResponse.json({ error: "Mission participant non trouvée" }, { status: 404 });
    }

    if (pm.status !== "COMPLETED") {
      return NextResponse.json({ error: "Seule une mission terminée peut être validée" }, { status: 400 });
    }

    const reward = pm.mission.reward;
    const commission = Math.round(reward * (COMMISSION_RATE / 100));
    const netReward = reward - commission;
    const promoteurId = pm.mission.campaign.promoteurId;

    const result = await db.$transaction(async (tx) => {
      // Update participant mission
      const updated = await tx.participantMission.update({
        where: { id },
        data: {
          status: "VALIDATED",
          validatedBy: adminId || null,
          validatedAt: new Date(),
        },
      });

      // Credit participant's wallet
      await tx.wallet.update({
        where: { userId: pm.userId },
        data: {
          balanceAvailable: { increment: netReward },
        },
      });

      // Create MISSION_PAYMENT transaction for participant
      await tx.transaction.create({
        data: {
          userId: pm.userId,
          type: "MISSION_PAYMENT",
          amount: netReward,
          status: "VALIDATED",
          description: `Paiement mission validée - ${pm.mission.campaign.videoTitle || "Campagne"}`,
          referenceId: pm.id,
        },
      });

      // Debit from promoteur's blocked balance
      await tx.wallet.update({
        where: { userId: promoteurId },
        data: {
          balanceBlocked: { decrement: reward },
        },
      });

      // Create COMMISSION transaction for platform
      await tx.transaction.create({
        data: {
          userId: promoteurId,
          type: "COMMISSION",
          amount: commission,
          status: "VALIDATED",
          description: `Commission plateforme (${COMMISSION_RATE}%) pour mission validée`,
          referenceId: pm.id,
        },
      });

      // Create notification for participant
      await tx.notification.create({
        data: {
          userId: pm.userId,
          title: "Mission validée !",
          message: `Votre mission a été validée. Vous avez reçu ${netReward} XOF.`,
          type: "MISSION_VALIDATED",
        },
      });

      // Create audit log
      await tx.auditLog.create({
        data: {
          userId: adminId || null,
          campaignId: pm.mission.campaignId,
          action: "PARTICIPANT_MISSION_VALIDATED",
          details: `Mission de ${pm.user.name} validée - récompense: ${netReward} XOF, commission: ${commission} XOF`,
        },
      });

      return updated;
    });

    return NextResponse.json(result);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}