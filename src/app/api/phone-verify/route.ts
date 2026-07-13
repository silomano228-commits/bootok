import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

function generateOtp(): string {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    // Mode 1: Send OTP
    if ("phone" in body) {
      const { userId, phone } = body;

      if (!userId || !phone) {
        return NextResponse.json(
          { error: "userId et phone sont requis" },
          { status: 400 }
        );
      }

      const user = await db.user.findUnique({ where: { id: userId } });
      if (!user) {
        return NextResponse.json(
          { error: "Utilisateur non trouvé" },
          { status: 404 }
        );
      }

      const otpCode = generateOtp();
      const otpExpiry = new Date(Date.now() + 5 * 60 * 1000); // 5 minutes

      await db.user.update({
        where: { id: userId },
        data: {
          phone,
          otpCode,
          otpExpiry,
        },
      });

      // Demo mode: return the OTP directly
      return NextResponse.json({
        otp: otpCode,
        message: "Code envoyé",
      });
    }

    // Mode 2: Verify OTP
    if ("otp" in body) {
      const { userId, otp } = body;

      if (!userId || !otp) {
        return NextResponse.json(
          { error: "userId et otp sont requis" },
          { status: 400 }
        );
      }

      const user = await db.user.findUnique({ where: { id: userId } });
      if (!user) {
        return NextResponse.json(
          { error: "Utilisateur non trouvé" },
          { status: 404 }
        );
      }

      // Check if OTP exists and hasn't expired
      if (!user.otpCode) {
        return NextResponse.json(
          { error: "Aucun code OTP en attente. Veuillez d'abord demander un code." },
          { status: 400 }
        );
      }

      if (user.otpExpiry && new Date() > user.otpExpiry) {
        // Clear expired OTP
        await db.user.update({
          where: { id: userId },
          data: { otpCode: null, otpExpiry: null },
        });
        return NextResponse.json(
          { error: "Le code OTP a expiré. Veuillez en demander un nouveau." },
          { status: 400 }
        );
      }

      if (user.otpCode !== otp) {
        return NextResponse.json(
          { error: "Code OTP invalide" },
          { status: 400 }
        );
      }

      // Verify phone and clear OTP
      await db.user.update({
        where: { id: userId },
        data: {
          phoneVerified: true,
          otpCode: null,
          otpExpiry: null,
        },
      });

      return NextResponse.json({
        success: true,
        message: "Numéro de téléphone vérifié avec succès",
      });
    }

    return NextResponse.json(
      { error: "Paramètres invalides. Fournissez { userId, phone } ou { userId, otp }" },
      { status: 400 }
    );
  } catch (error: any) {
    console.error("Phone verify error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}