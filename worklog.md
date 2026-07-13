---
Task ID: 1
Agent: Main Agent
Task: Implement all professional features for Boostok platform

Work Log:
- Updated Prisma schema: Added User fields (level, totalMissionsCompleted, totalEarnings, rating, ratingCount, phoneVerified, otpCode, otpExpiry, dailyMissionCount, lastMissionDate), ParticipantMission fields (commentProofUrl, screenshotUrls), new Rating model, new VideoClick model
- Updated types.ts: Added Rating, VideoClick, LeaderboardEntry, LevelInfo interfaces and all new fields
- Updated constants.ts: Added LEVELS (6 tiers), MAX_DAILY_MISSIONS, PAYMENT_METHODS (Togocel, Orange Money, Wave), getLevelInfo/getLevelFromMissions helpers, updated TASK_LABELS with needsProof, added leaderboard/profile to all 3 nav arrays
- Created 8 new API routes: /api/leaderboard, /api/profile/[id], /api/ratings, /api/video-click, /api/accept-mission-enhanced (with daily limits), /api/upload-proof (multipart), /api/phone-verify (OTP), /api/levels
- Updated /api/participant-missions/[id] PATCH: supports commentProofUrl, screenshotUrls, auto-updates user stats on completion
- Created 4 new UI components: LeaderboardView, ProfileView, HowItWorks, VideoTracker
- Fixed accept mission button: now uses enhanced API, shows success animation, auto-navigates to mission detail
- Enhanced MissionDetail: video tracker integration, file upload for proof screenshots, comment proof URL field, rating section after validation
- Enhanced WalletView: Mobile Money method selector (Togocel/Orange Money/Wave), phone number validation, withdrawal fees
- Updated ParticipantDashboard: level card with progress bar
- Updated seed data: participant stats (level, totalMissionsCompleted, totalEarnings), demo ratings
- Fixed critical bug: LayoutDashboard not imported in app-shell.tsx causing PARTICIPANT crash
- Wired all components in page.tsx with proper subView navigation
- Added Trophy icon to app-shell ICON_MAP

Stage Summary:
- All features verified working via Agent Browser
- Lint passes clean
- Accept mission → auto-navigate to mission detail ✓
- Profile, Leaderboard, Video Tracker, Mobile Money wallet all functional
- Daily mission limit (10/day) enforced
- Screenshot upload for task proofs ready
- Gamification levels (6 tiers from Débutant to Légende)