import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import bcrypt from "bcryptjs";

export async function POST(request: NextRequest) {
  try {
    const { name, email, phone, password, role } = await request.json();

    // Validation
    if (!name || !email || !password) {
      return NextResponse.json(
        { error: "Nom, email et mot de passe sont requis" },
        { status: 400 }
      );
    }

    if (password.length < 6) {
      return NextResponse.json(
        { error: "Le mot de passe doit contenir au moins 6 caractères" },
        { status: 400 }
      );
    }

    const validRoles = ["PARTICIPANT", "PROMOTEUR"];
    const userRole = validRoles.includes(role) ? role : "PARTICIPANT";

    // Check if email already exists
    const existingUser = await db.user.findUnique({
      where: { email: email.toLowerCase().trim() },
    });

    if (existingUser) {
      return NextResponse.json(
        { error: "Cette adresse email est déjà utilisée" },
        { status: 409 }
      );
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 12);

    // Create user
    const user = await db.user.create({
      data: {
        email: email.toLowerCase().trim(),
        name: name.trim(),
        phone: phone?.trim() || null,
        password: hashedPassword,
        role: userRole,
        status: "ACTIVE",
        reputation: 50,
        kycVerified: false,
        provider: "CREDENTIALS",
      },
      include: { wallet: true },
    });

    // Create wallet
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
    const createdUser = await db.user.findUnique({
      where: { id: user.id },
      include: { wallet: true },
    });

    return NextResponse.json(createdUser, { status: 201 });
  } catch (error: any) {
    console.error("Register error:", error);
    return NextResponse.json(
      { error: "Erreur lors de la création du compte", details: error.message },
      { status: 500 }
    );
  }
}