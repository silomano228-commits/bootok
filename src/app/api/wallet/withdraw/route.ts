import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

export async function POST(request: NextRequest) {
  try {
    const { userId, amount, phoneNumber, method } = await request.json();

    if (!userId || !amount || amount <= 0 || !phoneNumber) {
      return NextResponse.json({ error: "userId, montant et numéro de téléphone requis" }, { status: 400 });
    }

    const result = await db.$transaction(async (tx) => {
      // Check wallet balance
      const wallet = await tx.wallet.findUnique({ where: { userId } });
      if (!wallet || wallet.balanceAvailable < amount) {
        throw new Error("Solde insuffisant pour ce retrait");
      }

      // Debit wallet
      await tx.wallet.update({
        where: { userId },
        data: {
          balanceAvailable: { decrement: amount },
        },
      });

      // Create withdrawal
      const withdrawal = await tx.withdrawal.create({
        data: {
          userId,
          amount,
          method: method || "MOBILE_MONEY",
          phoneNumber,
          status: "PENDING",
        },
      });

      // Create transaction
      await tx.transaction.create({
        data: {
          userId,
          type: "WITHDRAWAL",
          amount,
          status: "PENDING",
          description: `Demande de retrait de ${amount} XOF vers ${phoneNumber}`,
        },
      });

      // Audit log
      await tx.auditLog.create({
        data: {
          userId,
          action: "WITHDRAWAL_REQUESTED",
          details: `Retrait de ${amount} XOF demandé vers ${phoneNumber}`,
        },
      });

      return withdrawal;
    });

    return NextResponse.json(result, { status: 201 });
  } catch (error: any) {
    if (error.message.includes("Solde insuffisant")) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}