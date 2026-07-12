import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { COMMISSION_RATE } from "@/lib/constants";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const status = searchParams.get("status");
    const role = searchParams.get("role");
    const userId = searchParams.get("userId");
    const page = parseInt(searchParams.get("page") || "1");
    const limit = parseInt(searchParams.get("limit") || "20");

    const where: any = {};
    if (status) where.status = status;

    // Role-based filtering
    if (role === "PROMOTEUR" && userId) {
      where.promoteurId = userId;
    } else if (role === "PARTICIPANT") {
      where.status = "PUBLISHED";
    }

    const [campaigns, total] = await Promise.all([
      db.campaign.findMany({
        where,
        include: {
          promoteur: { select: { id: true, name: true, email: true, avatar: true } },
          budgetTier: true,
          missions: {
            include: {
              _count: { select: { participantMissions: true } },
            },
          },
          _count: {
            select: { missions: true },
          },
        },
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * limit,
        take: limit,
      }),
      db.campaign.count({ where }),
    ]);

    return NextResponse.json({ data: campaigns, total });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { promoteurId, videoUrl, videoTitle, videoPlatform, budgetTierId, tasks, description } = body;

    if (!promoteurId || !videoUrl || !budgetTierId || !tasks || tasks.length === 0) {
      return NextResponse.json(
        { error: "Champs requis manquants (promoteurId, videoUrl, budgetTierId, tasks)" },
        { status: 400 }
      );
    }

    // Verify user is a promoteur
    const user = await db.user.findUnique({ where: { id: promoteurId } });
    if (!user || user.role !== "PROMOTEUR") {
      return NextResponse.json({ error: "Utilisateur non trouvé ou n'est pas un promoteur" }, { status: 403 });
    }

    // Look up budget tier
    const tier = await db.budgetTier.findUnique({ where: { id: budgetTierId } });
    if (!tier) {
      return NextResponse.json({ error: "Tier budgétaire non trouvé" }, { status: 404 });
    }

    const amount = tier.amount;
    const commission = Math.round(amount * (COMMISSION_RATE / 100));
    const rewardPerParticipant = Math.floor((amount - commission) / tier.maxParticipants);

    const result = await db.$transaction(async (tx) => {
      // Check wallet has enough balance
      const wallet = await tx.wallet.findUnique({ where: { userId: promoteurId } });
      if (!wallet || wallet.balanceAvailable < amount) {
        throw new Error("Solde insuffisant pour bloquer le budget");
      }

      // Block budget from wallet
      await tx.wallet.update({
        where: { userId: promoteurId },
        data: {
          balanceAvailable: { decrement: amount },
          balanceBlocked: { increment: amount },
        },
      });

      // Create campaign
      const campaign = await tx.campaign.create({
        data: {
          promoteurId,
          videoUrl,
          videoTitle: videoTitle || null,
          videoPlatform: videoPlatform || null,
          maxParticipants: tier.maxParticipants,
          budgetTierId: tier.id,
          budget: amount,
          rewardPerParticipant,
          commissionAmount: commission,
          commissionRate: COMMISSION_RATE,
          currentParticipants: 0,
          status: "PENDING_VALIDATION",
          tasks: JSON.stringify(tasks),
          description: description || null,
        },
      });

      // Create initial mission (will be activated when campaign is published)
      const mission = await tx.mission.create({
        data: {
          campaignId: campaign.id,
          tasks: JSON.stringify(tasks),
          reward: rewardPerParticipant,
          maxSlots: tier.maxParticipants,
          currentSlots: 0,
          status: "CLOSED", // Closed until campaign is published
        },
      });

      // Create BUDGET_BLOCK transaction
      await tx.transaction.create({
        data: {
          userId: promoteurId,
          type: "BUDGET_BLOCK",
          amount,
          status: "VALIDATED",
          description: `Budget bloqué pour la campagne "${videoTitle || campaign.id}"`,
          referenceId: campaign.id,
        },
      });

      // Create audit log
      await tx.auditLog.create({
        data: {
          userId: promoteurId,
          campaignId: campaign.id,
          action: "CAMPAIGN_CREATED",
          details: `Campagne créée avec un budget de ${amount} XOF (tier: ${tier.label})`,
        },
      });

      return { campaign, mission };
    });

    return NextResponse.json(result.campaign, { status: 201 });
  } catch (error: any) {
    console.error("Campaign creation error:", error);
    if (error.message.includes("Solde insuffisant")) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}