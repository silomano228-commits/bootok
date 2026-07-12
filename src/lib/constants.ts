import type { TaskType, CampaignStatus, ParticipantMissionStatus, TransactionType, TransactionStatus, ModerationStatus, UserRole } from "./types";

// ==================== Budget Tiers (amounts in XOF, stored as cents in DB) ====================
export const BUDGET_TIERS = [
  { label: "Pack Starter", amount: 5000, maxParticipants: 10 },
  { label: "Pack Pro", amount: 20000, maxParticipants: 50 },
  { label: "Pack Business", amount: 50000, maxParticipants: 150 },
  { label: "Pack Enterprise", amount: 100000, maxParticipants: 500 },
] as const;

export const COMMISSION_RATE = 10; // 10%

// ==================== Task Labels ====================
export const TASK_LABELS: Record<TaskType, { label: string; icon: string }> = {
  WATCH: { label: "Regarder la vidéo", icon: "Eye" },
  LIKE: { label: "Liker la vidéo", icon: "ThumbsUp" },
  COMMENT: { label: "Commenter la vidéo", icon: "MessageSquare" },
  SUBSCRIBE: { label: "S'abonner à la chaîne", icon: "UserPlus" },
  SHARE: { label: "Partager la vidéo", icon: "Share2" },
};

export const ALL_TASKS: TaskType[] = ["WATCH", "LIKE", "COMMENT", "SUBSCRIBE", "SHARE"];

// ==================== Status Labels ====================
export const CAMPAIGN_STATUS_LABELS: Record<CampaignStatus, { label: string; variant: "default" | "secondary" | "destructive" | "outline" }> = {
  DRAFT: { label: "Brouillon", variant: "secondary" },
  PENDING_VALIDATION: { label: "En attente", variant: "outline" },
  PUBLISHED: { label: "Publiée", variant: "default" },
  COMPLETED: { label: "Terminée", variant: "secondary" },
  REFUSED: { label: "Refusée", variant: "destructive" },
  SUSPENDED: { label: "Suspendue", variant: "destructive" },
};

export const MISSION_STATUS_LABELS: Record<ParticipantMissionStatus, { label: string; variant: "default" | "secondary" | "destructive" | "outline" }> = {
  ACCEPTED: { label: "Acceptée", variant: "outline" },
  IN_PROGRESS: { label: "En cours", variant: "default" },
  COMPLETED: { label: "Terminée", variant: "secondary" },
  VALIDATED: { label: "Validée", variant: "default" },
  REFUSED: { label: "Refusée", variant: "destructive" },
};

export const TRANSACTION_TYPE_LABELS: Record<TransactionType, string> = {
  DEPOSIT: "Dépôt",
  WITHDRAWAL: "Retrait",
  MISSION_PAYMENT: "Paiement mission",
  COMMISSION: "Commission",
  BUDGET_BLOCK: "Budget bloqué",
  BUDGET_UNBLOCK: "Budget débloqué",
};

export const TRANSACTION_STATUS_LABELS: Record<TransactionStatus, { label: string; variant: "default" | "secondary" | "destructive" | "outline" }> = {
  PENDING: { label: "En attente", variant: "outline" },
  VALIDATED: { label: "Validé", variant: "default" },
  REFUSED: { label: "Refusé", variant: "destructive" },
};

export const MODERATION_STATUS_LABELS: Record<ModerationStatus, { label: string; variant: "default" | "secondary" | "destructive" | "outline" }> = {
  PENDING: { label: "En attente", variant: "outline" },
  APPROVED: { label: "Approuvé", variant: "default" },
  REJECTED: { label: "Rejeté", variant: "destructive" },
  FLAGGED: { label: "Signalé", variant: "destructive" },
};

export const ROLE_LABELS: Record<UserRole, { label: string; color: string }> = {
  ADMIN: { label: "Administrateur", color: "text-rose-600" },
  PROMOTEUR: { label: "Promoteur", color: "text-amber-600" },
  PARTICIPANT: { label: "Participant", color: "text-emerald-600" },
};

// ==================== Campaign Status Transitions ====================
export const CAMPAIGN_TRANSITIONS: Record<CampaignStatus, CampaignStatus[]> = {
  DRAFT: ["PENDING_VALIDATION"],
  PENDING_VALIDATION: ["PUBLISHED", "REFUSED"],
  PUBLISHED: ["COMPLETED", "SUSPENDED"],
  COMPLETED: [],
  REFUSED: [],
  SUSPENDED: ["PUBLISHED"],
};

// ==================== Navigation ====================
export const ADMIN_NAV = [
  { key: "dashboard", label: "Tableau de bord", icon: "LayoutDashboard" },
  { key: "users", label: "Utilisateurs", icon: "Users" },
  { key: "campaigns", label: "Campagnes", icon: "Video" },
  { key: "missions", label: "Missions", icon: "Target" },
  { key: "financial", label: "Gestion financière", icon: "Wallet" },
  { key: "reputation", label: "Réputation IA", icon: "Brain" },
  { key: "messages", label: "Messagerie", icon: "MessageSquare" },
] as const;

export const PROMOTEUR_NAV = [
  { key: "dashboard", label: "Tableau de bord", icon: "LayoutDashboard" },
  { key: "create-campaign", label: "Créer une campagne", icon: "PlusCircle" },
  { key: "my-campaigns", label: "Mes campagnes", icon: "Video" },
  { key: "wallet", label: "Portefeuille", icon: "Wallet" },
  { key: "messages", label: "Messagerie", icon: "MessageSquare" },
] as const;

export const PARTICIPANT_NAV = [
  { key: "dashboard", label: "Tableau de bord", icon: "LayoutDashboard" },
  { key: "available-missions", label: "Missions disponibles", icon: "Search" },
  { key: "my-missions", label: "Mes missions", icon: "ClipboardList" },
  { key: "wallet", label: "Portefeuille", icon: "Wallet" },
  { key: "reputation", label: "Ma réputation", icon: "Star" },
  { key: "messages", label: "Messagerie", icon: "MessageSquare" },
] as const;