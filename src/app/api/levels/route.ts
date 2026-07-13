import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { LEVELS, getLevelInfo, getLevelFromMissions } from "@/lib/constants";
import type { LevelInfo } from "@/lib/types";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get("userId");

    if (!userId) {
      return NextResponse.json(
        { error: "Paramètre 'userId' requis" },
        { status: 400 }
      );
    }

    const user = await db.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        name: true,
        level: true,
        totalMissionsCompleted: true,
      },
    });

    if (!user) {
      return NextResponse.json(
        { error: "Utilisateur non trouvé" },
        { status: 404 }
      );
    }

    // Recalculate level from missions (source of truth)
    const currentLevel = getLevelFromMissions(user.totalMissionsCompleted);
    const currentLevelInfo: LevelInfo = getLevelInfo(currentLevel);

    // Find next level
    const currentIndex = LEVELS.findIndex((l) => l.level === currentLevel);
    const nextLevelInfo: LevelInfo | null =
      currentIndex < LEVELS.length - 1 ? LEVELS[currentIndex + 1] : null;

    // Calculate progress
    const missionsCompleted = user.totalMissionsCompleted;
    const currentLevelMinMissions = currentLevelInfo.minMissions;
    let progress = 100;
    let missionsToNextLevel = 0;

    if (nextLevelInfo) {
      const range = nextLevelInfo.minMissions - currentLevelMinMissions;
      const completedInRange = missionsCompleted - currentLevelMinMissions;
      progress = Math.min(
        100,
        Math.round((completedInRange / range) * 100)
      );
      missionsToNextLevel = nextLevelInfo.minMissions - missionsCompleted;
    }

    return NextResponse.json({
      currentLevel,
      currentLevelInfo,
      nextLevelInfo,
      progress,
      missionsCompleted,
      missionsToNextLevel,
    });
  } catch (error: any) {
    console.error("Levels error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}