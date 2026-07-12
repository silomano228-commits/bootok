import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

export async function POST(request: NextRequest) {
  try {
    const { userId, amount, method } = await request.json();

    if (!userId || !amount || amount <= 0) {
      return NextResponse.json({ error: "userId et montant valides requis" }, { status: 400 });
    }

    // Demo mode: immediately validate
    const result = await db.$transaction(async (tx) => {
      // Create deposit
      const deposit = await tx.deposit.create({
        data: {
          userId,
          amount,
          method: method || "MOBILE_MONEY",
          status: "VALIDATED",
          providerRef: `DEMO-${Date.now()}-${userId.slice(0, 6)}`,
        },
      });

      // Credit wallet
      const wallet = await tx.wallet.upsert({
        where: { userId },
        create: {
          userId,
          balanceAvailable: amount,
          balancePending: 0,
          balanceBlocked: 0,
          currency: "XOF",
        },
        update: {
          balanceAvailable: { increment: amount },
        },
      });

      // Create transaction
      await tx.transaction.create({
        data: {
          userId,
          type: "DEPOSIT",
          amount,
          status: "VALIDATED",
          description: `Dépôt ${method || "Mobile Money"} validé (démo)`,
        },
      });

      // Audit log
      await tx.auditLog.create({
        data: {
          userId,
          action: "DEPOSIT_CREATED",
          details: `Dépôt de ${amount} XOF via ${method || "MOBILE_MONEY"} - validé automatiquement (démo)`,
        },
      });

      return { deposit, wallet };
    });

    return NextResponse.json(result, { status: 201 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}