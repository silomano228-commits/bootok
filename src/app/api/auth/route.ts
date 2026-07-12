import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

export async function POST(request: NextRequest) {
  try {
    const { email } = await request.json();

    if (!email) {
      return NextResponse.json({ error: "Email requis" }, { status: 400 });
    }

    // Find existing user
    let user = await db.user.findUnique({
      where: { email },
      include: { wallet: true },
    });

    // If not found, create new PARTICIPANT
    if (!user) {
      user = await db.user.create({
        data: {
          email,
          name: email.split("@")[0],
          role: "PARTICIPANT",
          status: "ACTIVE",
          reputation: 50,
          kycVerified: false,
        },
        include: { wallet: true },
      });

      // Create wallet for new user
      await db.wallet.create({
        data: {
          userId: user.id,
          balanceAvailable: 0,
          balancePending: 0,
          balanceBlocked: 0,
          currency: "XOF",
        },
      });

      // Re-fetch with wallet
      user = await db.user.findUnique({
        where: { id: user.id },
        include: { wallet: true },
      })!;
    }

    if (user.status === "BANNED") {
      return NextResponse.json({ error: "Compte banni" }, { status: 403 });
    }

    return NextResponse.json(user);
  } catch (error: any) {
    console.error("Auth error:", error);
    return NextResponse.json(
      { error: "Erreur d'authentification", details: error.message },
      { status: 500 }
    );
  }
}