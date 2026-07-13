---
Task ID: 1
Agent: Main Agent
Task: Add account creation (Sign Up), Google OAuth, and TikTok OAuth to Boostok login page

Work Log:
- Explored existing auth system: demo-only email-based login via Zustand, no real auth/session
- Installed bcryptjs for password hashing
- Updated Prisma schema: added `provider` and `providerAccountId` fields to User model, pushed to DB
- Moved `/api/auth/route.ts` → `/api/login/route.ts` to free up `/api/auth` namespace for NextAuth
- Updated 2 references: login-page.tsx and app-shell.tsx fetch('/api/login')
- Created NextAuth config at `src/lib/auth.ts` with Google provider, TikTok custom OAuth2 provider, and Credentials provider
- Created NextAuth route handler at `/api/auth/[...nextauth]/route.ts`
- Created `/api/register/route.ts` — full sign-up with validation, bcrypt hashing, wallet creation
- Created `/api/me/route.ts` — returns current user from NextAuth session
- Created `src/components/providers.tsx` — SessionProvider wrapper
- Updated `src/app/layout.tsx` — wrapped children with Providers
- Updated `src/lib/types.ts` — added AuthProvider type and fields to User interface
- Created `src/types/next-auth.d.ts` — NextAuth type augmentation for custom session fields
- Updated `.env` — added NEXTAUTH_SECRET, NEXTAUTH_URL, GOOGLE_CLIENT_ID/SECRET, TIKTOK_CLIENT_ID/SECRET placeholders
- Completely redesigned login page with:
  - Tabs: "Se connecter" / "Créer un compte"
  - Sign In: Google + TikTok OAuth buttons, email input, demo account quick access
  - Sign Up: Role selection (Participant/Promoteur), name, email, phone, password with show/hide toggle, confirm password, OAuth buttons
  - Form validation (required fields, email format, password length, password match)

Stage Summary:
- All features verified via Agent Browser:
  - ✅ Sign-up as Participant (Amina Diallo) — works
  - ✅ Sign-up as Promoteur (Fatou Sow) — works, shows Promoteur dashboard
  - ✅ Google OAuth demo login — creates mock user
  - ✅ TikTok OAuth demo login — creates mock user
  - ✅ Demo accounts (Admin, Promoteur, Participant) — still work
  - ✅ No console errors, clean compilation
- OAuth is fully configured for production use when real credentials are added to .env