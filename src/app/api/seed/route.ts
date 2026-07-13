import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { BUDGET_TIERS, getLevelFromMissions } from "@/lib/constants";

export async function POST() {
  try {
    // Check if admin already exists (idempotent)
    const existingAdmin = await db.user.findUnique({
      where: { email: "admin@boostok.com" },
    });
    if (existingAdmin) {
      return NextResponse.json({
        message: "Database already seeded",
        adminId: existingAdmin.id,
      });
    }

    // ===== 1. Create Admin =====
    const admin = await db.user.create({
      data: {
        email: "admin@boostok.com",
        name: "Admin Boostok",
        role: "ADMIN",
        status: "ACTIVE",
        reputation: 100,
        kycVerified: true,
      },
    });

    // ===== 2. Create Budget Tiers =====
    for (const tier of BUDGET_TIERS) {
      await db.budgetTier.create({
        data: {
          label: tier.label,
          amount: tier.amount,
          maxParticipants: tier.maxParticipants,
          isActive: true,
        },
      });
    }

    // ===== 3. Create Promoteurs with wallets =====
    const promoteursData = [
      { email: "promoteur@boostok.com", name: "Komi Agbéko", phone: "+228 90 123 45 67", fundAmount: 200000 },
      { email: "afi@mensah.tg", name: "Afi Mensah", phone: "+228 91 234 56 78", fundAmount: 150000 },
      { email: "komlan@amouzou.tg", name: "Komlan Amouzou", phone: "+228 92 345 67 89", fundAmount: 300000 },
    ];

    const promoteurs: { user: any; wallet: any }[] = [];
    for (const p of promoteursData) {
      const user = await db.user.create({
        data: {
          email: p.email,
          name: p.name,
          phone: p.phone,
          role: "PROMOTEUR",
          status: "ACTIVE",
          reputation: 75,
          kycVerified: true,
        },
      });

      const wallet = await db.wallet.create({
        data: {
          userId: user.id,
          balanceAvailable: p.fundAmount,
          balancePending: 0,
          balanceBlocked: 0,
          currency: "XOF",
        },
      });

      // Create deposit transaction for the initial funding
      await db.deposit.create({
        data: {
          userId: user.id,
          amount: p.fundAmount,
          method: "MOBILE_MONEY",
          status: "VALIDATED",
          providerRef: `DEMO-${Date.now()}-${user.id.slice(0, 6)}`,
        },
      });

      await db.transaction.create({
        data: {
          userId: user.id,
          type: "DEPOSIT",
          amount: p.fundAmount,
          status: "VALIDATED",
          description: "Dépôt initial de démonstration",
        },
      });

      promoteurs.push({ user, wallet });
    }

    // ===== 4. Create Participants =====
    const participantsData = [
      { email: "participant@boostok.com", name: "Kossi Dzokoto", phone: "+228 90 456 78 90", reputation: 85, kycVerified: true },
      { email: "adjovi@lawson.tg", name: "Adjovi Lawson", phone: "+228 91 567 89 01", reputation: 72, kycVerified: true },
      { email: "essossinam@agbo.tg", name: "Essossinam Agbo", phone: "+228 92 678 90 12", reputation: 60, kycVerified: true },
      { email: "yawa@amevor.tg", name: "Yawa Amevor", phone: "+228 90 789 01 23", reputation: 90, kycVerified: true },
      { email: "sename@koku.tg", name: "Sename Koku", phone: "+228 91 890 12 34", reputation: 45, kycVerified: false },
      { email: "kofi@tchassa.tg", name: "Kofi Tchassa", phone: "+228 92 901 23 45", reputation: 55, kycVerified: true },
      { email: "dede@kodjo.tg", name: "Dédé Kodjo", phone: "+228 90 012 34 56", reputation: 38, kycVerified: false },
      { email: "ayaba@aho.tg", name: "Ayaba Aho", phone: "+228 91 111 22 33", reputation: 67, kycVerified: true },
    ];

    const participants: any[] = [];
    for (const p of participantsData) {
      const user = await db.user.create({
        data: {
          email: p.email,
          name: p.name,
          phone: p.phone,
          role: "PARTICIPANT",
          status: "ACTIVE",
          reputation: p.reputation,
          kycVerified: p.kycVerified,
        },
      });

      const wallet = await db.wallet.create({
        data: {
          userId: user.id,
          balanceAvailable: 0,
          balancePending: 0,
          balanceBlocked: 0,
          currency: "XOF",
        },
      });

      participants.push({ user, wallet });
    }

    // ===== 5. Get budget tiers from DB =====
    const tiers = await db.budgetTier.findMany();
    const starterTier = tiers.find((t) => t.label === "Pack Starter")!;
    const proTier = tiers.find((t) => t.label === "Pack Pro")!;
    const businessTier = tiers.find((t) => t.label === "Pack Business")!;

    // ===== 6. Create Campaigns =====
    const campaignsData = [
      {
        promoteurIdx: 0,
        videoUrl: "https://www.youtube.com/watch?v=demo1",
        videoTitle: "Recette Fufu Sauce Arachide Authentique",
        videoPlatform: "YOUTUBE",
        tier: starterTier,
        tasks: ["WATCH", "LIKE", "COMMENT", "SUBSCRIBE"],
        description: "Découvrez la recette traditionnelle du Fufu à la sauce arachide, un plat emblématique du Togo",
        status: "PUBLISHED",
      },
      {
        promoteurIdx: 0,
        videoUrl: "https://www.tiktok.com/@demo2",
        videoTitle: "Tutoriel Coiffure Africaine",
        videoPlatform: "TIKTOK",
        tier: starterTier,
        tasks: ["WATCH", "LIKE", "SHARE"],
        description: "Apprenez les techniques de tressage africain modernes tendance à Lomé",
        status: "PUBLISHED",
      },
      {
        promoteurIdx: 1,
        videoUrl: "https://www.youtube.com/watch?v=demo3",
        videoTitle: "Afrobeats Mix 2024 - Best of Wizkid & Burna Boy",
        videoPlatform: "YOUTUBE",
        tier: proTier,
        tasks: ["WATCH", "LIKE", "COMMENT", "SUBSCRIBE", "SHARE"],
        description: "Le meilleur mix Afrobeats de l'année avec les plus grands artistes",
        status: "PUBLISHED",
      },
      {
        promoteurIdx: 1,
        videoUrl: "https://www.youtube.com/watch?v=demo4",
        videoTitle: "Startup Tech Africa - Levee de fonds",
        videoPlatform: "YOUTUBE",
        tier: businessTier,
        tasks: ["WATCH", "LIKE", "COMMENT", "SUBSCRIBE"],
        description: "Comment lever des fonds pour votre startup technologique en Afrique de l'Ouest",
        status: "PENDING_VALIDATION",
      },
      {
        promoteurIdx: 2,
        videoUrl: "https://www.tiktok.com/@demo5",
        videoTitle: "Danse Akpala Traditionnelle",
        videoPlatform: "TIKTOK",
        tier: starterTier,
        tasks: ["WATCH", "LIKE", "SHARE"],
        description: "Les rythmes envoûtants de l'Akpala, danse traditionnelle togolaise",
        status: "DRAFT",
      },
      {
        promoteurIdx: 2,
        videoUrl: "https://www.youtube.com/watch?v=demo6",
        videoTitle: "Tourisme au Togo - Marché de Lomé",
        videoPlatform: "YOUTUBE",
        tier: proTier,
        tasks: ["WATCH", "LIKE", "COMMENT", "SUBSCRIBE"],
        description: "Découvrez le grand marché de Lomé et l'artisanat togolais authentique",
        status: "COMPLETED",
      },
    ];

    const campaigns: any[] = [];
    for (const c of campaignsData) {
      const promoteur = promoteurs[c.promoteurIdx].user;
      const amount = c.tier.amount;
      const commission = Math.round(amount * 0.1);
      const rewardPerParticipant = Math.floor((amount - commission) / c.tier.maxParticipants);

      const campaign = await db.campaign.create({
        data: {
          promoteurId: promoteur.id,
          videoUrl: c.videoUrl,
          videoTitle: c.videoTitle,
          videoPlatform: c.videoPlatform,
          maxParticipants: c.tier.maxParticipants,
          budgetTierId: c.tier.id,
          budget: amount,
          rewardPerParticipant,
          commissionAmount: commission,
          commissionRate: 10,
          currentParticipants: 0,
          status: c.status,
          tasks: JSON.stringify(c.tasks),
          description: c.description,
        },
      });

      // Block budget for non-draft campaigns
      if (c.status !== "DRAFT") {
        await db.wallet.update({
          where: { userId: promoteur.id },
          data: { balanceBlocked: { increment: amount } },
        });

        await db.transaction.create({
          data: {
            userId: promoteur.id,
            type: "BUDGET_BLOCK",
            amount,
            status: "VALIDATED",
            description: `Budget bloqué pour la campagne "${c.videoTitle}"`,
            referenceId: campaign.id,
          },
        });
      }

      campaigns.push(campaign);
    }

    // ===== 7. Create Missions for published/completed campaigns =====
    const missions: any[] = [];
    const campaignMissionMap: Record<string, any> = {};

    for (const campaign of campaigns) {
      if (campaign.status === "PUBLISHED" || campaign.status === "COMPLETED") {
        const mission = await db.mission.create({
          data: {
            campaignId: campaign.id,
            tasks: campaign.tasks,
            reward: campaign.rewardPerParticipant,
            maxSlots: campaign.maxParticipants,
            currentSlots: 0,
            status: campaign.status === "COMPLETED" ? "CLOSED" : "ACTIVE",
          },
        });
        missions.push(mission);
        campaignMissionMap[campaign.id] = mission;
      }
    }

    // ===== 8. Create ParticipantMissions for published campaigns =====
    // Campaign 0: 4 participants, various states
    // Campaign 1: 3 participants
    // Campaign 2: 6 participants

    const missionAssignments = [
      // Campaign 0 mission - 4 participants
      { missionIdx: 0, participantIdx: 0, status: "VALIDATED" },
      { missionIdx: 0, participantIdx: 1, status: "COMPLETED" },
      { missionIdx: 0, participantIdx: 2, status: "IN_PROGRESS" },
      { missionIdx: 0, participantIdx: 3, status: "ACCEPTED" },
      // Campaign 1 mission - 3 participants
      { missionIdx: 1, participantIdx: 4, status: "VALIDATED" },
      { missionIdx: 1, participantIdx: 5, status: "IN_PROGRESS" },
      { missionIdx: 1, participantIdx: 6, status: "ACCEPTED" },
      // Campaign 2 mission - 6 participants
      { missionIdx: 2, participantIdx: 0, status: "VALIDATED" },
      { missionIdx: 2, participantIdx: 1, status: "VALIDATED" },
      { missionIdx: 2, participantIdx: 2, status: "COMPLETED" },
      { missionIdx: 2, participantIdx: 3, status: "IN_PROGRESS" },
      { missionIdx: 2, participantIdx: 4, status: "ACCEPTED" },
      { missionIdx: 2, participantIdx: 7, status: "ACCEPTED" },
    ];

    for (const assignment of missionAssignments) {
      const mission = missions[assignment.missionIdx];
      const participant = participants[assignment.participantIdx];
      const tasks: Record<string, boolean> = {};

      if (assignment.status === "ACCEPTED") {
        // No tasks done
      } else if (assignment.status === "IN_PROGRESS") {
        // Some tasks done
        const parsedTasks: string[] = JSON.parse(mission.tasks);
        parsedTasks.forEach((t, i) => {
          tasks[t] = i < parsedTasks.length / 2;
        });
      } else if (assignment.status === "COMPLETED") {
        // All tasks done
        const parsedTasks: string[] = JSON.parse(mission.tasks);
        parsedTasks.forEach((t) => { tasks[t] = true; });
      } else if (assignment.status === "VALIDATED") {
        // All tasks done
        const parsedTasks: string[] = JSON.parse(mission.tasks);
        parsedTasks.forEach((t) => { tasks[t] = true; });
      }

      const commentTexts = [
        "Super vidéo ! J'ai beaucoup aimé le contenu, très instructif et bien réalisé.",
        "Très bon tutoriel, j'ai appris de nouvelles techniques. Merci pour le partage !",
        "Excellent contenu africain, continuez comme ça 👏",
        "La qualité de cette vidéo est impressionnante, je recommande vivement !",
        "Contenu très enrichissant, j'ai hâte de voir la suite de la série.",
      ];

      const pm = await db.participantMission.create({
        data: {
          userId: participant.user.id,
          missionId: mission.id,
          status: assignment.status,
          tasksCompleted: JSON.stringify(tasks),
          commentText: assignment.status === "VALIDATED" || assignment.status === "COMPLETED"
            ? commentTexts[Math.floor(Math.random() * commentTexts.length)]
            : null,
          validatedBy: assignment.status === "VALIDATED" ? admin.id : null,
          validatedAt: assignment.status === "VALIDATED" ? new Date() : null,
        },
      });

      // Update mission currentSlots
      await db.mission.update({
        where: { id: mission.id },
        data: { currentSlots: { increment: 1 } },
      });

      // Update campaign currentParticipants
      await db.campaign.update({
        where: { id: mission.campaignId },
        data: { currentParticipants: { increment: 1 } },
      });

      // For validated missions, create payment transactions and credit wallets
      if (assignment.status === "VALIDATED") {
        const reward = mission.reward;
        const commission = Math.round(reward * 0.1);
        const netReward = reward - commission;
        const campaignData = await db.campaign.findUnique({ where: { id: mission.campaignId } });

        // Credit participant
        await db.wallet.update({
          where: { userId: participant.user.id },
          data: { balanceAvailable: { increment: netReward } },
        });

        await db.transaction.create({
          data: {
            userId: participant.user.id,
            type: "MISSION_PAYMENT",
            amount: netReward,
            status: "VALIDATED",
            description: `Paiement pour mission validée`,
            referenceId: pm.id,
          },
        });

        // Commission transaction for the platform
        await db.transaction.create({
          data: {
            userId: campaignData!.promoteurId,
            type: "COMMISSION",
            amount: commission,
            status: "VALIDATED",
            description: `Commission plateforme (10%)`,
            referenceId: pm.id,
          },
        });
      }
    }

    // ===== 9. Create some withdrawals =====
    const validatedParticipants = participants.filter((_, idx) =>
      missionAssignments.some(a => a.participantIdx === idx && a.status === "VALIDATED")
    );

    // Create a pending withdrawal for the first validated participant
    await db.withdrawal.create({
      data: {
        userId: validatedParticipants[0].user.id,
        amount: 2000,
        method: "MOBILE_MONEY",
        phoneNumber: validatedParticipants[0].user.phone!,
        status: "PENDING",
      },
    });

    await db.transaction.create({
      data: {
        userId: validatedParticipants[0].user.id,
        type: "WITHDRAWAL",
        amount: 2000,
        status: "PENDING",
        description: "Demande de retrait Mobile Money",
      },
    });

    // Debit the wallet
    await db.wallet.update({
      where: { userId: validatedParticipants[0].user.id },
      data: { balanceAvailable: { decrement: 2000 } },
    });

    // Create a validated withdrawal for the second participant
    await db.withdrawal.create({
      data: {
        userId: validatedParticipants[1].user.id,
        amount: 3000,
        method: "ORANGE_MONEY",
        phoneNumber: validatedParticipants[1].user.phone!,
        status: "VALIDATED",
        validatedBy: admin.id,
        validatedAt: new Date(),
      },
    });

    await db.transaction.create({
      data: {
        userId: validatedParticipants[1].user.id,
        type: "WITHDRAWAL",
        amount: 3000,
        status: "VALIDATED",
        description: "Retrait Orange Money validé",
      },
    });

    // ===== 10. Create Notifications =====
    const notifications = [
      { userId: participants[0].user.id, title: "Mission validée !", message: "Votre mission pour 'Recette Fufu Sauce Arachide' a été validée. Récompense créditée.", type: "MISSION_VALIDATED" },
      { userId: participants[1].user.id, title: "Mission validée !", message: "Votre mission pour 'Afrobeats Mix 2024' a été validée.", type: "MISSION_VALIDATED" },
      { userId: participants[4].user.id, title: "Mission validée !", message: "Votre mission pour 'Tutoriel Coiffure Africaine' a été validée.", type: "MISSION_VALIDATED" },
      { userId: promoteurs[0].user.id, title: "Campagne publiée", message: "Votre campagne 'Recette Fufu Sauce Arachide' a été approuvée et publiée.", type: "CAMPAIGN_APPROVED" },
      { userId: promoteurs[0].user.id, title: "Campagne publiée", message: "Votre campagne 'Tutoriel Coiffure Africaine' a été approuvée et publiée.", type: "CAMPAIGN_APPROVED" },
      { userId: promoteurs[1].user.id, title: "Campagne en attente", message: "Votre campagne 'Startup Tech Africa' est en attente de validation.", type: "CAMPAIGN_APPROVED" },
      { userId: admin.id, title: "Nouveau retrait", message: "Une nouvelle demande de retrait est en attente de validation.", type: "WITHDRAWAL_ACCEPTED" },
      { userId: participants[7].user.id, title: "Nouvelle mission", message: "De nouvelles missions sont disponibles ! Consultez-les maintenant.", type: "NEW_MISSION" },
    ];

    for (const n of notifications) {
      await db.notification.create({
        data: { ...n, read: Math.random() > 0.5 },
      });
    }

    // ===== 11. Create Messages =====
    const conversations = [
      { senderIdx: 0, receiverIdx: 0, content: "Bonjour, j'ai une question sur la campagne." },
      { senderIdx: 0, receiverIdx: 0, content: "Bien sûr, quelle est votre question ?" },
      { senderIdx: 0, receiverIdx: 0, content: "Quand serai-je payé pour la mission ?" },
      { senderIdx: 0, receiverIdx: 0, content: "Le paiement est effectué dès que la mission est validée par l'admin." },
      { senderIdx: 1, receiverIdx: 1, content: "Merci pour votre participation !" },
      { senderIdx: 1, receiverIdx: 1, content: "Merci à vous, j'attends la prochaine campagne." },
    ];

    for (const msg of conversations) {
      const sender = msg.senderIdx < 3 ? promoteurs[msg.senderIdx].user : participants[msg.senderIdx - 3].user;
      const receiver = msg.receiverIdx < 3 ? promoteurs[msg.receiverIdx].user : participants[msg.receiverIdx - 3].user;
      await db.message.create({
        data: {
          senderId: sender.id,
          receiverId: receiver.id,
          content: msg.content,
          read: true,
        },
      });
    }

    // ===== 12. Update participant stats (levels, totalMissions, earnings) =====
    const validatedCounts: Record<string, number> = {};
    const validatedEarnings: Record<string, number> = {};
    for (const assignment of missionAssignments) {
      if (assignment.status === "VALIDATED") {
        const pId = participants[assignment.participantIdx].user.id;
        validatedCounts[pId] = (validatedCounts[pId] || 0) + 1;
        const m = missions[assignment.missionIdx];
        validatedEarnings[pId] = (validatedEarnings[pId] || 0) + Math.round(m.reward * 0.9); // net reward
      }
    }
    for (const [userId, count] of Object.entries(validatedCounts)) {
      const level = getLevelFromMissions(count);
      await db.user.update({
        where: { id: userId },
        data: {
          totalMissionsCompleted: count,
          totalEarnings: validatedEarnings[userId] || 0,
          level,
        },
      });
    }

    // Set some ratings for demo
    await db.rating.create({
      data: { fromUserId: promoteurs[0].user.id, toUserId: participants[0].user.id, participantMissionId: missionAssignments[0].missionIdx ? (await db.participantMission.findFirst({ where: { userId: participants[0].user.id, missionId: missions[0].id }, select: { id: true } }))?.id : undefined, score: 5, comment: "Excellent travail !" },
    });
    await db.rating.create({
      data: { fromUserId: promoteurs[1].user.id, toUserId: participants[1].user.id, participantMissionId: (await db.participantMission.findFirst({ where: { userId: participants[1].user.id, missionId: missions[2].id }, select: { id: true } }))?.id, score: 4, comment: "Bon participant" },
    });
    await db.rating.create({
      data: { fromUserId: promoteurs[1].user.id, toUserId: participants[4].user.id, participantMissionId: (await db.participantMission.findFirst({ where: { userId: participants[4].user.id, missionId: missions[1].id }, select: { id: true } }))?.id, score: 5, comment: "Très professionnel" },
    });
    // Recalculate ratings
    for (const [userId] of Object.entries(validatedCounts)) {
      const ratings = await db.rating.findMany({ where: { toUserId: userId } });
      const avgRating = ratings.length > 0 ? ratings.reduce((s, r) => s + r.score, 0) / ratings.length : 0;
      await db.user.update({
        where: { id: userId },
        data: { rating: Math.round(avgRating * 10) / 10, ratingCount: ratings.length },
      });
    }

    // ===== 13. Create Audit Logs =====
    await db.auditLog.create({
      data: {
        userId: admin.id,
        action: "SEED_DATABASE",
        details: "Initialisation de la base de données avec des données de démonstration",
      },
    });

    return NextResponse.json({
      message: "Database seeded successfully",
      stats: {
        users: 1 + promoteurs.length + participants.length,
        promoteurs: promoteurs.length,
        participants: participants.length,
        campaigns: campaigns.length,
        missions: missions.length,
        participantMissions: missionAssignments.length,
      },
    });
  } catch (error: any) {
    console.error("Seed error:", error);
    return NextResponse.json(
      { error: "Failed to seed database", details: error.message },
      { status: 500 }
    );
  }
}