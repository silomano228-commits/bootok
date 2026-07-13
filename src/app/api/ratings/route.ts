import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { fromUserId, toUserId, score, comment, participantMissionId } = body;

    if (!fromUserId || !toUserId || !score) {
      return NextResponse.json(
        { error: "fromUserId, toUserId et score requis" },
        { status: 400 }
      );
    }

    if (score < 1 || score > 5) {
      return NextResponse.json({ error: "Le score doit être entre 1 et 5" }, { status: 400 });
    }

    if (fromUserId === toUserId) {
      return NextResponse.json({ error: "Vous ne pouvez pas vous noter vous-même" }, { status: 400 });
    }

    // Check if participant mission exists and is VALIDATED
    if (participantMissionId) {
      const pm = await db.participantMission.findUnique({
        where: { id: participantMissionId },
      });

      if (!pm) {
        return NextResponse.json({ error: "Mission non trouvée" }, { status: 404 });
      }

      if (pm.status !== "VALIDATED") {
        return NextResponse.json(
          { error: "La mission doit être validée avant de pouvoir noter" },
          { status: 400 }
        );
      }
    }

    // Check if already rated
    const existing = await db.rating.findUnique({
      where: {
        fromUserId_toUserId_participantMissionId: {
          fromUserId,
          toUserId,
          participantMissionId: participantMissionId || "",
        },
      },
    });

    if (existing) {
      return NextResponse.json({ error: "Vous avez déjà noté cette mission" }, { status: 409 });
    }

    // Create rating and update user's average rating
    const rating = await db.$transaction(async (tx) => {
      const newRating = await tx.rating.create({
        data: {
          fromUserId,
          toUserId,
          participantMissionId: participantMissionId || null,
          score,
          comment: comment || null,
        },
      });

      // Recalculate average rating for the rated user
      const allRatings = await tx.rating.findMany({
        where: { toUserId },
        select: { score: true },
      });

      const totalScore = allRatings.reduce((sum, r) => sum + r.score, 0);
      const avgRating = parseFloat((totalScore / allRatings.length).toFixed(2));

      await tx.user.update({
        where: { id: toUserId },
        data: {
          rating: avgRating,
          ratingCount: allRatings.length,
        },
      });

      return newRating;
    });

    return NextResponse.json(rating, { status: 201 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}