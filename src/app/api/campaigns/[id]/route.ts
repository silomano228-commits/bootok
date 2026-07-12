import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(
  _request: NextRequest,
  context: RouteContext
) {
  try {
    const { id } = await context.params;

    const campaign = await db.campaign.findUnique({
      where: { id },
      include: {
        promoteur: { select: { id: true, name: true, email: true, avatar: true, phone: true } },
        budgetTier: true,
        missions: {
          include: {
            participantMissions: {
              include: {
                user: { select: { id: true, name: true, email: true, avatar: true, reputation: true } },
              },
              orderBy: { createdAt: "desc" },
            },
          },
        },
      },
    });

    if (!campaign) {
      return NextResponse.json({ error: "Campagne non trouvée" }, { status: 404 });
    }

    return NextResponse.json(campaign);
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
    const { action, adminId, reason } = body;

    const campaign = await db.campaign.findUnique({ where: { id } });
    if (!campaign) {
      return NextResponse.json({ error: "Campagne non trouvée" }, { status: 404 });
    }

    if (action === "approve") {
      // Set PUBLISHED + activate mission
      await db.$transaction(async (tx) => {
        await tx.campaign.update({
          where: { id },
          data: { status: "PUBLISHED" },
        });

        // Activate the mission
        const mission = await tx.mission.findFirst({ where: { campaignId: id } });
        if (mission) {
          await tx.mission.update({
            where: { id: mission.id },
            data: { status: "ACTIVE" },
          });
        }

        // Create audit log
        await tx.auditLog.create({
          data: {
            userId: adminId || null,
            campaignId: id,
            action: "CAMPAIGN_APPROVED",
            details: "Campagne approuvée et publiée",
          },
        });
      });

      const updated = await db.campaign.findUnique({
        where: { id },
        include: {
          promoteur: { select: { id: true, name: true, email: true, avatar: true } },
          budgetTier: true,
        },
      });
      return NextResponse.json(updated);

    } else if (action === "refuse") {
      // Set REFUSED + reason + unblock budget
      await db.$transaction(async (tx) => {
        await tx.campaign.update({
          where: { id },
          data: {
            status: "REFUSED",
            rejectedReason: reason || "Campagne refusée par l'administration",
          },
        });

        // Unblock budget
        await tx.wallet.update({
          where: { userId: campaign.promoteurId },
          data: {
            balanceAvailable: { increment: campaign.budget },
            balanceBlocked: { decrement: campaign.budget },
          },
        });

        // Create BUDGET_UNBLOCK transaction
        await tx.transaction.create({
          data: {
            userId: campaign.promoteurId,
            type: "BUDGET_UNBLOCK",
            amount: campaign.budget,
            status: "VALIDATED",
            description: `Budget débloqué - campagne refusée: ${reason || "Non spécifié"}`,
            referenceId: id,
          },
        });

        await tx.auditLog.create({
          data: {
            userId: adminId || null,
            campaignId: id,
            action: "CAMPAIGN_REFUSED",
            details: `Campagne refusée: ${reason || "Non spécifié"}`,
          },
        });
      });

      const updated = await db.campaign.findUnique({
        where: { id },
        include: {
          promoteur: { select: { id: true, name: true, email: true, avatar: true } },
          budgetTier: true,
        },
      });
      return NextResponse.json(updated);

    } else if (action === "suspend") {
      await db.$transaction(async (tx) => {
        await tx.campaign.update({
          where: { id },
          data: { status: "SUSPENDED" },
        });

        // Close missions
        await tx.mission.updateMany({
          where: { campaignId: id },
          data: { status: "CLOSED" },
        });

        await tx.auditLog.create({
          data: {
            userId: adminId || null,
            campaignId: id,
            action: "CAMPAIGN_SUSPENDED",
            details: `Campagne suspendue: ${reason || "Non spécifié"}`,
          },
        });
      });

      const updated = await db.campaign.findUnique({
        where: { id },
        include: {
          promoteur: { select: { id: true, name: true, email: true, avatar: true } },
          budgetTier: true,
        },
      });
      return NextResponse.json(updated);

    } else {
      return NextResponse.json({ error: "Action non reconnue" }, { status: 400 });
    }
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}