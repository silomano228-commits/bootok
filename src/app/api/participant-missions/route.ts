import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get("userId");
    const status = searchParams.get("status");

    if (!userId) {
      return NextResponse.json({ error: "userId requis" }, { status: 400 });
    }

    const where: Record<string, unknown> = { userId };
    if (status) where.status = status;

    const missions = await db.participantMission.findMany({
      where,
      include: {
        mission: {
          include: {
            campaign: {
              include: {
                promoteur: { select: { id: true, name: true } },
              },
            },
          },
        },
        comments: true,
      },
      orderBy: { updatedAt: "desc" },
    });

    return NextResponse.json(missions);
  } catch (error) {
    console.error("Error fetching participant missions:", error);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}