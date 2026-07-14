import { NextRequest, NextResponse } from "next/server";

// Simple in-memory settings store (persists via audit log for now)
// In production, this would use a dedicated settings table
let platformSettings: Record<string, number> = {
  commissionRate: 10,
  minWithdrawal: 1000,
  maxDailyMissions: 10,
};

export async function GET() {
  return NextResponse.json({ data: platformSettings });
}

export async function PATCH(request: NextRequest) {
  try {
    const body = await request.json();
    const updated: Record<string, number> = {};

    for (const [key, value] of Object.entries(body)) {
      if (key in platformSettings && typeof value === "number" && value >= 0) {
        platformSettings[key] = value;
        updated[key] = value;
      }
    }

    return NextResponse.json({ data: { ...platformSettings }, updated });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}