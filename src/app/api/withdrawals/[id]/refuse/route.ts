import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

type RouteContext = { params: Promise<{ id: string }> };

export async function POST(
  request: NextRequest,
  context: RouteContext
) {
  try {
    const { id } = await context.params;
    const { adminId, reason } = await request.json();

    const withdrawal = await db.withdrawal.findUnique({ where: { id } });
    if (!withdrawal) {
      return NextResponse.json({ error: "Retrait non trouvé" }, { status: 404 });
    }

    if (withdrawal.status !== "PENDING") {
      return NextResponse.json({ error: "Ce retrait n'est plus en attente" }, { status: 400 });
    }

    const result = await db.$transaction(async (tx) => {
      const updated = await tx.withdrawal.update({
        where: { id },
        data: {
          status: "REFUSED",
          refusedReason: reason || "Retrait refusé par l'administration",
          validatedBy: adminId || null,
          validatedAt: new Date(),
        },
        include: { user: true },
      });

      // Refund balanceAvailable
      await tx.wallet.update({
        where: { userId: withdrawal.userId },
        data: {
          balanceAvailable: { increment: withdrawal.amount },
        },
      });

      // Update the corresponding transaction
      await tx.transaction.updateMany({
        where: {
          userId: withdrawal.userId,
          type: "WITHDRAWAL",
          amount: withdrawal.amount,
          status: "PENDING",
        },
        data: { status: "REFUSED" },
      });

      // Create notification
      await tx.notification.create({
        data: {
          userId: withdrawal.userId,
          title: "Retrait refusé",
          message: `Votre retrait de ${withdrawal.amount} XOF a été refusé. Le montant a été remboursé sur votre solde. Raison: ${reason || "Non spécifiée"}`,
          type: "WITHDRAWAL_REFUSED",
        },
      });

      // Audit log
      await tx.auditLog.create({
        data: {
          userId: adminId || null,
          action: "WITHDRAWAL_REFUSED",
          details: `Retrait de ${withdrawal.amount} XOF refusé pour ${updated.user.name} - raison: ${reason || "Non spécifiée"}`,
        },
      });

      return updated;
    });

    return NextResponse.json(result);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}