import type { TaskType, CampaignStatus, ParticipantMissionStatus, TransactionType, TransactionStatus, ModerationStatus, UserRole, LevelInfo } from "./types";

// ==================== Video Themes ====================
export const VIDEO_THEMES = [
  { value: "CUISINE", label: "Cuisine & Recettes", emoji: "🍳" },
  { value: "MUSIQUE", label: "Musique & Chanson", emoji: "🎵" },
  { value: "DANSE", label: "Danse & Choregraphie", emoji: "💃" },
  { value: "HUMOUR", label: "Humour & Comédie", emoji: "😂" },
  { value: "MODE", label: "Mode & Beauté", emoji: "👗" },
  { value: "TECH", label: "Tech & Informatique", emoji: "📱" },
  { value: "SPORT", label: "Sport & Fitness", emoji: "⚽" },
  { value: "EDUCATION", label: "Education & Conseils", emoji: "📚" },
  { value: "VOYAGE", label: "Voyage & Découverte", emoji: "✈️" },
  { value: "GAMING", label: "Gaming & Jeux vidéo", emoji: "🎮" },
  { value: "BUSINESS", label: "Business & Entrepreneuriat", emoji: "💼" },
  { value: "SANTE", label: "Santé & Bien-être", emoji: "🌿" },
  { value: "CULTURE", label: "Culture & Tradition", emoji: "🥁" },
  { value: "ACTUALITE", label: "Actualité & Info", emoji: "📰" },
  { value: "AUTRE", label: "Autre", emoji: "🎬" },
] as const;

export function getThemeLabel(value?: string | null): string {
  if (!value) return 'Non défini';
  const theme = VIDEO_THEMES.find((t) => t.value === value);
  return theme ? `${theme.emoji} ${theme.label}` : value;
}

// ==================== Budget Tiers (amounts in XOF) ====================
export const BUDGET_TIERS = [
  { label: "Pack Starter", amount: 5000, maxParticipants: 10 },
  { label: "Pack Pro", amount: 20000, maxParticipants: 50 },
  { label: "Pack Business", amount: 50000, maxParticipants: 150 },
  { label: "Pack Enterprise", amount: 100000, maxParticipants: 500 },
] as const;

export const COMMISSION_RATE = 10; // 10%

// ==================== Gamification Levels ====================
export const LEVELS: LevelInfo[] = [
  { level: 1, name: "Débutant", minMissions: 0, icon: "🌱", color: "text-slate-500" },
  { level: 2, name: "Actif", minMissions: 3, icon: "⚡", color: "text-green-500" },
  { level: 3, name: "Expérimenté", minMissions: 10, icon: "🔥", color: "text-orange-500" },
  { level: 4, name: "Expert", minMissions: 25, icon: "⭐", color: "text-amber-500" },
  { level: 5, name: "Champion", minMissions: 50, icon: "🏆", color: "text-yellow-500" },
  { level: 6, name: "Légende", minMissions: 100, icon: "💎", color: "text-purple-500" },
];

export const MAX_DAILY_MISSIONS = 10;

// ==================== Task Labels ====================
export const TASK_LABELS: Record<TaskType, { label: string; icon: string; needsProof: boolean }> = {
  WATCH: { label: "Regarder la vidéo", icon: "Eye", needsProof: false },
  LIKE: { label: "Liker la vidéo", icon: "ThumbsUp", needsProof: false },
  COMMENT: { label: "Commenter la vidéo", icon: "MessageSquare", needsProof: false },
  SUBSCRIBE: { label: "S'abonner à la chaîne", icon: "UserPlus", needsProof: false },
  SHARE: { label: "Partager la vidéo", icon: "Share2", needsProof: false },
  FAVORITE: { label: "Mettre en favori", icon: "Heart", needsProof: false },
};

export const ALL_TASKS: TaskType[] = ["WATCH", "LIKE", "COMMENT", "SUBSCRIBE", "SHARE", "FAVORITE"];

// ==================== Mobile Money Methods ====================
export const PAYMENT_METHODS = [
  { value: "TOGOCELTE", label: "Togocel (Moov Money)", placeholder: "+228 90 XX XX XX" },
  { value: "ORANGE_MONEY", label: "Orange Money", placeholder: "+228 91 XX XX XX" },
  { value: "WAVE", label: "Wave", placeholder: "+228 90 XX XX XX" },
] as const;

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
  { key: "leaderboard", label: "Classement", icon: "Trophy" },
  { key: "messages", label: "Messagerie", icon: "MessageSquare" },
] as const;

export const PROMOTEUR_NAV = [
  { key: "dashboard", label: "Tableau de bord", icon: "LayoutDashboard" },
  { key: "create-campaign", label: "Créer une campagne", icon: "PlusCircle" },
  { key: "my-campaigns", label: "Mes campagnes", icon: "Video" },
  { key: "wallet", label: "Portefeuille", icon: "Wallet" },
  { key: "leaderboard", label: "Classement", icon: "Trophy" },
  { key: "messages", label: "Messagerie", icon: "MessageSquare" },
] as const;

export const PARTICIPANT_NAV = [
  { key: "dashboard", label: "Tableau de bord", icon: "LayoutDashboard" },
  { key: "available-missions", label: "Missions disponibles", icon: "Search" },
  { key: "my-missions", label: "Mes missions", icon: "ClipboardList" },
  { key: "wallet", label: "Portefeuille", icon: "Wallet" },
  { key: "profile", label: "Mon profil", icon: "User" },
  { key: "leaderboard", label: "Classement", icon: "Trophy" },
  { key: "messages", label: "Messagerie", icon: "MessageSquare" },
] as const;

// ==================== Helper Functions ====================
export function getLevelInfo(level: number): LevelInfo {
  return LEVELS[Math.min(level - 1, LEVELS.length - 1)] || LEVELS[0];
}

export function getLevelFromMissions(completed: number): number {
  let lvl = 1;
  for (const l of LEVELS) {
    if (completed >= l.minMissions) lvl = l.level;
  }
  return lvl;
}