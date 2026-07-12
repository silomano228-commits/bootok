import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { Prisma } from "@prisma/client";

export async function GET() {
  try {
    // Run all independent queries in parallel
    const [
      totalParticipants,
      totalPromoteurs,
      totalCampaigns,
      commissionResult,
      pendingWithdrawals,
      pendingCampaigns,
      recentTransactions,
      campaignStatusCounts,
      monthlyRevenueRaw,
    ] = await Promise.all([
      db.user.count({ where: { role: "PARTICIPANT" } }),
      db.user.count({ where: { role: "PROMOTEUR" } }),
      db.campaign.count(),
      // Platform revenue = sum of all COMMISSION transactions (VALIDATED)
      db.transaction.aggregate({
        where: { type: "COMMISSION", status: "VALIDATED" },
        _sum: { amount: true },
      }),
      db.withdrawal.count({ where: { status: "PENDING" } }),
      db.campaign.count({ where: { status: "PENDING_VALIDATION" } }),
      db.transaction.findMany({
        orderBy: { createdAt: "desc" },
        take: 10,
        include: {
          user: { select: { id: true, name: true, email: true, avatar: true, role: true } },
        },
      }),
      db.campaign.groupBy({
        by: ["status"],
        _count: { status: true },
      }),
      // Monthly revenue from COMMISSION transactions
      db.$queryRaw<Array<{ month: string; revenue: bigint }>>(Prisma.sql`
        SELECT 
          strftime('%Y-%m', "createdAt") as month,
          SUM(amount) as revenue
        FROM "Transaction"
        WHERE type = 'COMMISSION' AND status = 'VALIDATED'
        GROUP BY strftime('%Y-%m', "createdAt")
        ORDER BY month DESC
        LIMIT 6
      `),
    ]);

    // Build campaignsByStatus record
    const campaignsByStatus: Record<string, number> = {
      DRAFT: 0,
      PENDING_VALIDATION: 0,
      PUBLISHED: 0,
      COMPLETED: 0,
      REFUSED: 0,
      SUSPENDED: 0,
    };
    for (const cs of campaignStatusCounts) {
      campaignsByStatus[cs.status] = cs._count.status;
    }

    const stats = {
      totalParticipants,
      totalPromoteurs,
      totalCampaigns,
      totalRevenue: commissionResult._sum.amount || 0,
      pendingWithdrawals,
      pendingCampaigns,
      recentTransactions,
      campaignsByStatus,
      monthlyRevenue: monthlyRevenueRaw.map((r) => ({
        month: r.month,
        revenue: Number(r.revenue),
      })),
    };

    return NextResponse.json(stats);
  } catch (error: any) {
    console.error("Admin stats error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}