import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

export async function DELETE(request: NextRequest) {
  try {
    const body = await request.json();
    const { id, adminId } = body;

    if (!id) {
      return NextResponse.json({ error: "ID utilisateur requis" }, { status: 400 });
    }

    if (!adminId) {
      return NextResponse.json({ error: "ID admin requis" }, { status: 400 });
    }

    // Verify the requester is an admin
    const admin = await db.user.findUnique({ where: { id: adminId } });
    if (!admin || admin.role !== "ADMIN") {
      return NextResponse.json({ error: "Accès non autorisé" }, { status: 403 });
    }

    // Prevent self-deletion
    if (id === adminId) {
      return NextResponse.json({ error: "Vous ne pouvez pas supprimer votre propre compte" }, { status: 400 });
    }

    // Check target user exists
    const targetUser = await db.user.findUnique({
      where: { id },
      include: { wallet: true, campaigns: true, participantMissions: true },
    });

    if (!targetUser) {
      return NextResponse.json({ error: "Utilisateur non trouvé" }, { status: 404 });
    }

    // Prevent deleting other admins
    if (targetUser.role === "ADMIN") {
      return NextResponse.json({ error: "Vous ne pouvez pas supprimer un administrateur" }, { status: 400 });
    }

    // Delete the user (cascade handles all related records)
    await db.user.delete({ where: { id } });

    // Create audit log (with nullified userId since user is deleted)
    await db.auditLog.create({
      data: {
        userId: adminId,
        action: "USER_DELETE",
        details: JSON.stringify({
          deletedUserId: id,
          deletedUserName: targetUser.name,
          deletedUserRole: targetUser.role,
        }),
      },
    });

    return NextResponse.json({ success: true, message: `Utilisateur ${targetUser.name} supprimé avec succès` });
  } catch (error: any) {
    if (error.code === "P2025") {
      return NextResponse.json({ error: "Utilisateur non trouvé" }, { status: 404 });
    }
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const role = searchParams.get("role");
    const status = searchParams.get("status");
    const search = searchParams.get("search");
    const page = parseInt(searchParams.get("page") || "1");
    const limit = parseInt(searchParams.get("limit") || "20");

    const where: any = {};
    if (role) where.role = role;
    if (status) where.status = status;
    if (search) {
      where.OR = [
        { name: { contains: search } },
        { email: { contains: search } },
      ];
    }

    const [users, total] = await Promise.all([
      db.user.findMany({
        where,
        include: { wallet: true },
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * limit,
        take: limit,
      }),
      db.user.count({ where }),
    ]);

    return NextResponse.json({ data: users, total });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const body = await request.json();
    const { id, status, kycVerified, reputation, name, phone } = body;

    if (!id) {
      return NextResponse.json({ error: "ID utilisateur requis" }, { status: 400 });
    }

    const data: any = {};
    if (status) data.status = status;
    if (typeof kycVerified === "boolean") data.kycVerified = kycVerified;
    if (typeof reputation === "number") data.reputation = reputation;
    if (name) data.name = name;
    if (phone) data.phone = phone;

    const user = await db.user.update({
      where: { id },
      data,
      include: { wallet: true },
    });

    // Create audit log
    await db.auditLog.create({
      data: {
        userId: id,
        action: "USER_UPDATE",
        details: JSON.stringify(data),
      },
    });

    return NextResponse.json(user);
  } catch (error: any) {
    if (error.code === "P2025") {
      return NextResponse.json({ error: "Utilisateur non trouvé" }, { status: 404 });
    }
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}