import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

// GET all budget tiers
export async function GET() {
  try {
    const tiers = await db.budgetTier.findMany({
      orderBy: { amount: "asc" },
      include: {
        _count: { select: { campaigns: true } },
      },
    });
    return NextResponse.json({ data: tiers });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// POST: create a new budget tier
export async function POST(request: NextRequest) {
  try {
    const { label, amount, maxParticipants, commissionRate } = await request.json();

    if (!label || !amount || !maxParticipants) {
      return NextResponse.json(
        { error: "label, amount et maxParticipants sont requis" },
        { status: 400 }
      );
    }

    if (amount < 100 || maxParticipants < 1) {
      return NextResponse.json(
        { error: "Le montant minimum est 100 F CFA et au moins 1 participant" },
        { status: 400 }
      );
    }

    const tier = await db.budgetTier.create({
      data: {
        label,
        amount: Number(amount),
        maxParticipants: Number(maxParticipants),
        isActive: true,
      },
    });

    // Store commission rate in audit log (no dedicated settings table yet)
    if (commissionRate !== undefined) {
      await db.auditLog.create({
        data: {
          action: "COMMISSION_RATE_UPDATED",
          details: JSON.stringify({ rate: commissionRate }),
        },
      });
    }

    return NextResponse.json(tier, { status: 201 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// PATCH: update a budget tier
export async function PATCH(request: NextRequest) {
  try {
    const { id, label, amount, maxParticipants, isActive } = await request.json();

    if (!id) {
      return NextResponse.json({ error: "ID requis" }, { status: 400 });
    }

    const data: any = {};
    if (label !== undefined) data.label = label;
    if (amount !== undefined) {
      if (amount < 100) return NextResponse.json({ error: "Le montant minimum est 100 F CFA" }, { status: 400 });
      data.amount = Number(amount);
    }
    if (maxParticipants !== undefined) {
      if (maxParticipants < 1) return NextResponse.json({ error: "Au moins 1 participant requis" }, { status: 400 });
      data.maxParticipants = Number(maxParticipants);
    }
    if (typeof isActive === "boolean") data.isActive = isActive;

    const tier = await db.budgetTier.update({
      where: { id },
      data,
      include: { _count: { select: { campaigns: true } } },
    });

    await db.auditLog.create({
      data: {
        action: "BUDGET_TIER_UPDATED",
        details: JSON.stringify({ tierId: id, changes: data }),
      },
    });

    return NextResponse.json(tier);
  } catch (error: any) {
    if (error.code === "P2025") {
      return NextResponse.json({ error: "Tier non trouvé" }, { status: 404 });
    }
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// DELETE: delete a budget tier
export async function DELETE(request: NextRequest) {
  try {
    const { id } = await request.json();

    if (!id) {
      return NextResponse.json({ error: "ID requis" }, { status: 400 });
    }

    // Check if tier is used by any active campaigns
    const activeCampaigns = await db.campaign.count({
      where: {
        budgetTierId: id,
        status: { in: ["PENDING_VALIDATION", "PUBLISHED"] },
      },
    });

    if (activeCampaigns > 0) {
      return NextResponse.json(
        { error: `Impossible de supprimer : ${activeCampaigns} campagne(s) active(s) utilisent ce tarif` },
        { status: 400 }
      );
    }

    await db.budgetTier.delete({ where: { id } });

    await db.auditLog.create({
      data: {
        action: "BUDGET_TIER_DELETED",
        details: JSON.stringify({ tierId: id }),
      },
    });

    return NextResponse.json({ success: true });
  } catch (error: any) {
    if (error.code === "P2025") {
      return NextResponse.json({ error: "Tier non trouvé" }, { status: 404 });
    }
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}