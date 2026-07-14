import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get("userId");
    const status = searchParams.get("status");

    const where: Record<string, unknown> = {};
    if (userId) where.userId = userId;
    if (status) where.status = status;

    const includeForAdmin = {
      mission: {
        include: {
          campaign: {
            include: {
              promoteur: { select: { id: true, name: true } },
            },
          },
        },
      },
      user: { select: { id: true, name: true, avatar: true } },
      comments: true,
    };

    const includeForUser = {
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
    };

    const missions = await db.participantMission.findMany({
      where,
      include: userId ? includeForUser : includeForAdmin,
      orderBy: { updatedAt: "desc" },
    });

    return NextResponse.json(missions);
  } catch (error) {
    console.error("Error fetching participant missions:", error);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}