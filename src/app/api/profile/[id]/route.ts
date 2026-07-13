import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { LEVELS, getLevelInfo } from "@/lib/constants";
import type { LevelInfo } from "@/lib/types";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(
  _request: NextRequest,
  context: RouteContext
) {
  try {
    const { id } = await context.params;

    if (!id) {
      return NextResponse.json({ error: "ID utilisateur requis" }, { status: 400 });
    }

    const user = await db.user.findUnique({
      where: { id },
      select: {
        id: true,
        email: true,
        name: true,
        phone: true,
        avatar: true,
        role: true,
        status: true,
        reputation: true,
        level: true,
        totalMissionsCompleted: true,
        totalEarnings: true,
        rating: true,
        ratingCount: true,
        kycVerified: true,
        phoneVerified: true,
        createdAt: true,
        wallet: {
          select: {
            id: true,
            balanceAvailable: true,
            balancePending: true,
            balanceBlocked: true,
            currency: true,
          },
        },
        _count: {
          select: {
            participantMissions: {
              where: { status: "VALIDATED" },
            },
          },
        },
        ratingsReceived: {
          select: {
            id: true,
            score: true,
            comment: true,
            createdAt: true,
            rater: {
              select: { id: true, name: true, avatar: true },
            },
          },
          orderBy: { createdAt: "desc" },
          take: 10,
        },
      },
    });

    if (!user) {
      return NextResponse.json({ error: "Utilisateur non trouvé" }, { status: 404 });
    }

    // Compute level info
    const currentLevelInfo: LevelInfo = getLevelInfo(user.level);
    const currentLevelIndex = LEVELS.findIndex((l) => l.level === currentLevelInfo.level);
    const nextLevelInfo: LevelInfo | null =
      currentLevelIndex < LEVELS.length - 1
        ? LEVELS[currentLevelIndex + 1]
        : null;
    const missionsToNextLevel = nextLevelInfo
      ? nextLevelInfo.minMissions - user.totalMissionsCompleted
      : 0;

    return NextResponse.json({
      ...user,
      validatedMissionsCount: user._count.participantMissions,
      _count: undefined,
      ratingsReceived: user.ratingsReceived,
      levelInfo: currentLevelInfo,
      nextLevel: nextLevelInfo,
      missionsToNextLevel,
    });
  } catch (error: any) {
    console.error("Profile error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}