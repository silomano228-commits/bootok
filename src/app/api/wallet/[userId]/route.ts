import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

type RouteContext = { params: Promise<{ userId: string }> };

export async function GET(
  _request: NextRequest,
  context: RouteContext
) {
  try {
    const { userId } = await context.params;

    const wallet = await db.wallet.findUnique({
      where: { userId },
    });

    if (!wallet) {
      return NextResponse.json({ error: "Portefeuille non trouvé" }, { status: 404 });
    }

    // Get recent transactions
    const transactions = await db.transaction.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      take: 20,
    });

    return NextResponse.json({ ...wallet, recentTransactions: transactions });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}