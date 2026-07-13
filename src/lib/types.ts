// ==================== User ====================
export type UserRole = "ADMIN" | "PROMOTEUR" | "PARTICIPANT";
export type UserStatus = "ACTIVE" | "SUSPENDED" | "BANNED";
export type AuthProvider = "CREDENTIALS" | "GOOGLE" | "TIKTOK";

export interface User {
  id: string;
  email: string;
  name: string;
  phone?: string;
  avatar?: string;
  provider?: AuthProvider;
  providerAccountId?: string;
  role: UserRole;
  status: UserStatus;
  reputation: number;
  level: number;
  totalMissionsCompleted: number;
  totalEarnings: number;
  rating: number;
  ratingCount: number;
  kycVerified: boolean;
  phoneVerified: boolean;
  createdAt: string;
  updatedAt: string;
  wallet?: Wallet;
}

// ==================== Wallet ====================
export interface Wallet {
  id: string;
  userId: string;
  balanceAvailable: number;
  balancePending: number;
  balanceBlocked: number;
  currency: string;
}

// ==================== Budget Tier ====================
export interface BudgetTier {
  id: string;
  label: string;
  amount: number;
  maxParticipants: number;
  isActive: boolean;
}

// ==================== Campaign ====================
export type CampaignStatus =
  | "DRAFT"
  | "PENDING_VALIDATION"
  | "PUBLISHED"
  | "COMPLETED"
  | "REFUSED"
  | "SUSPENDED";

export type TaskType = "WATCH" | "LIKE" | "COMMENT" | "SUBSCRIBE" | "SHARE" | "CONNECT" | "FAVORITE";

export interface Campaign {
  id: string;
  promoteurId: string;
  videoUrl: string;
  videoTitle?: string;
  videoPlatform?: string;
  maxParticipants: number;
  budgetTierId?: string;
  budget: number;
  rewardPerParticipant: number;
  commissionAmount: number;
  commissionRate: number;
  currentParticipants: number;
  status: CampaignStatus;
  tasks: TaskType[];
  description?: string;
  rejectedReason?: string;
  createdAt: string;
  updatedAt: string;
  promoteur?: User;
  _count?: { missions: number; participantMissions: number };
}

// ==================== Mission ====================
export type MissionStatus = "ACTIVE" | "FULL" | "CLOSED";

export interface Mission {
  id: string;
  campaignId: string;
  tasks: TaskType[];
  reward: number;
  maxSlots: number;
  currentSlots: number;
  status: MissionStatus;
  createdAt: string;
  campaign?: Campaign;
  _count?: { participantMissions: number };
}

// ==================== Participant Mission ====================
export type ParticipantMissionStatus =
  | "ACCEPTED"
  | "IN_PROGRESS"
  | "COMPLETED"
  | "VALIDATED"
  | "REFUSED";

export interface ParticipantMission {
  id: string;
  userId: string;
  missionId: string;
  status: ParticipantMissionStatus;
  tasksCompleted: Record<TaskType, boolean>;
  commentText?: string;
  commentProofUrl?: string;
  screenshotUrls?: string[];
  validatedBy?: string;
  validatedAt?: string;
  refusedReason?: string;
  createdAt: string;
  updatedAt: string;
  user?: User;
  mission?: Mission;
  comments?: Comment[];
  ratings?: Rating[];
}

// ==================== Comment ====================
export type ModerationStatus = "PENDING" | "APPROVED" | "REJECTED" | "FLAGGED";
export type AdminDecision = "CONFIRMED" | "OVERRIDDEN_VALIDATED" | "OVERRIDDEN_REJECTED";

export interface Comment {
  id: string;
  participantMissionId: string;
  content: string;
  score?: number;
  justification?: string;
  moderationStatus: ModerationStatus;
  adminDecision?: AdminDecision;
  createdAt: string;
  participantMission?: ParticipantMission;
}

// ==================== Transaction ====================
export type TransactionType =
  | "DEPOSIT"
  | "WITHDRAWAL"
  | "MISSION_PAYMENT"
  | "COMMISSION"
  | "BUDGET_BLOCK"
  | "BUDGET_UNBLOCK";

export type TransactionStatus = "PENDING" | "VALIDATED" | "REFUSED";

export interface Transaction {
  id: string;
  userId: string;
  type: TransactionType;
  amount: number;
  status: TransactionStatus;
  description?: string;
  referenceId?: string;
  createdAt: string;
  user?: User;
}

// ==================== Deposit ====================
export interface Deposit {
  id: string;
  userId: string;
  amount: number;
  method: string;
  status: TransactionStatus;
  providerRef?: string;
  createdAt: string;
  user?: User;
}

// ==================== Withdrawal ====================
export interface Withdrawal {
  id: string;
  userId: string;
  amount: number;
  method: string;
  phoneNumber: string;
  status: TransactionStatus;
  validatedBy?: string;
  validatedAt?: string;
  refusedReason?: string;
  createdAt: string;
  user?: User;
}

// ==================== Notification ====================
export type NotificationType =
  | "NEW_MISSION"
  | "MISSION_VALIDATED"
  | "WITHDRAWAL_ACCEPTED"
  | "CAMPAIGN_COMPLETED"
  | "CAMPAIGN_APPROVED"
  | "CAMPAIGN_REFUSED"
  | "WITHDRAWAL_REFUSED"
  | "REPUTATION_WARNING"
  | "RATING_RECEIVED"
  | "LEVEL_UP";

export interface Notification {
  id: string;
  userId: string;
  title: string;
  message: string;
  type: NotificationType;
  read: boolean;
  createdAt: string;
}

// ==================== Message ====================
export interface Message {
  id: string;
  senderId: string;
  receiverId: string;
  content: string;
  read: boolean;
  createdAt: string;
  sender?: User;
  receiver?: User;
}

// ==================== Audit Log ====================
export interface AuditLog {
  id: string;
  userId?: string;
  campaignId?: string;
  action: string;
  details?: string;
  ipAddress?: string;
  createdAt: string;
  user?: User;
  campaign?: Campaign;
}

// ==================== Rating ====================
export interface Rating {
  id: string;
  fromUserId: string;
  toUserId: string;
  participantMissionId?: string;
  score: number;
  comment?: string;
  createdAt: string;
  rater?: User;
  rated?: User;
}

// ==================== Video Click ====================
export interface VideoClick {
  id: string;
  missionId: string;
  userId: string;
  clickedAt: string;
  completed: boolean;
  duration: number;
}

// ==================== Admin Stats ====================
export interface AdminStats {
  totalParticipants: number;
  totalPromoteurs: number;
  totalCampaigns: number;
  totalRevenue: number;
  pendingWithdrawals: number;
  pendingCampaigns: number;
  recentTransactions: Transaction[];
  campaignsByStatus: Record<CampaignStatus, number>;
  monthlyRevenue: { month: string; revenue: number }[];
}

// ==================== Reputation AI ====================
export interface ReputationScore {
  score: number;
  reasons: string[];
  decision: "valider" | "refuser" | "a_verifier";
}

// ==================== Gamification ====================
export interface LevelInfo {
  level: number;
  name: string;
  minMissions: number;
  icon: string;
  color: string;
}

// ==================== Leaderboard ====================
export interface LeaderboardEntry {
  userId: string;
  name: string;
  avatar?: string;
  level: number;
  reputation: number;
  totalMissionsCompleted: number;
  totalEarnings: number;
  rating: number;
}