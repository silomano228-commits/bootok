import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { LEVELS } from "@/lib/constants";
import type { LeaderboardEntry, LevelInfo } from "@/lib/types";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const type = searchParams.get("type");

    if (!type || !["participants", "promoteurs"].includes(type)) {
      return NextResponse.json(
        { error: "Paramètre 'type' requis (participants|promoteurs)" },
        { status: 400 }
      );
    }

    if (type === "participants") {
      const users = await db.user.findMany({
        where: { role: "PARTICIPANT" },
        select: {
          id: true,
          name: true,
          avatar: true,
          level: true,
          reputation: true,
          totalMissionsCompleted: true,
          totalEarnings: true,
          rating: true,
        },
        orderBy: { totalMissionsCompleted: "desc" },
        take: 20,
      });

      const data: (LeaderboardEntry & { levelInfo: LevelInfo })[] = users.map(
        (u) => ({
          userId: u.id,
          name: u.name,
          avatar: u.avatar ?? undefined,
          level: u.level,
          reputation: u.reputation,
          totalMissionsCompleted: u.totalMissionsCompleted,
          totalEarnings: u.totalEarnings,
          rating: u.rating,
          levelInfo: LEVELS[Math.min(u.level - 1, LEVELS.length - 1)],
        })
      );

      return NextResponse.json({ data });
    }

    // Promoteurs: ordered by total campaign budget spent
    const promoteurAgg = await db.campaign.groupBy({
      by: ["promoteurId"],
      _sum: { budget: true },
      orderBy: { _sum: { budget: "desc" } },
      take: 20,
    });

    const promoteurIds = promoteurAgg.map((p) => p.promoteurId);

    const promoteurs = promoteurIds.length
      ? await db.user.findMany({
          where: { id: { in: promoteurIds } },
          select: {
            id: true,
            name: true,
            avatar: true,
            reputation: true,
          },
        })
      : [];

    const userMap = new Map(promoteurs.map((p) => [p.id, p]));

    const data = promoteurAgg.map((agg) => {
      const user = userMap.get(agg.promoteurId);
      return {
        userId: agg.promoteurId,
        name: user?.name ?? "Inconnu",
        avatar: user?.avatar ?? undefined,
        reputation: user?.reputation ?? 0,
        totalSpending: agg._sum.budget ?? 0,
      };
    });

    return NextResponse.json({ data });
  } catch (error: any) {
    console.error("Leaderboard error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}