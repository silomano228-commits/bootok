import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

type RouteContext = { params: Promise<{ id: string }> };

export async function POST(
  request: NextRequest,
  context: RouteContext
) {
  try {
    const { id } = await context.params;
    const { adminId } = await request.json();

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
          status: "VALIDATED",
          validatedBy: adminId || null,
          validatedAt: new Date(),
        },
        include: { user: true },
      });

      // Update the corresponding transaction
      await tx.transaction.updateMany({
        where: {
          userId: withdrawal.userId,
          type: "WITHDRAWAL",
          amount: withdrawal.amount,
          status: "PENDING",
        },
        data: { status: "VALIDATED" },
      });

      // Create notification
      await tx.notification.create({
        data: {
          userId: withdrawal.userId,
          title: "Retrait validé",
          message: `Votre retrait de ${withdrawal.amount} XOF a été validé et envoyé vers ${withdrawal.phoneNumber}.`,
          type: "WITHDRAWAL_ACCEPTED",
        },
      });

      // Audit log
      await tx.auditLog.create({
        data: {
          userId: adminId || null,
          action: "WITHDRAWAL_VALIDATED",
          details: `Retrait de ${withdrawal.amount} XOF validé pour ${updated.user.name} vers ${withdrawal.phoneNumber}`,
        },
      });

      return updated;
    });

    return NextResponse.json(result);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}