import type { NextAuthOptions } from "next-auth";
import GoogleProvider from "next-auth/providers/google";
import CredentialsProvider from "next-auth/providers/credentials";
import { db } from "./db";
import bcrypt from "bcryptjs";

export const authOptions: NextAuthOptions = {
  providers: [
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID || "",
      clientSecret: process.env.GOOGLE_CLIENT_SECRET || "",
    }),
    // TikTok as a custom OAuth2 provider
    {
      id: "tiktok",
      name: "TikTok",
      type: "oauth",
      clientId: process.env.TIKTOK_CLIENT_ID || "",
      clientSecret: process.env.TIKTOK_CLIENT_SECRET || "",
      authorization: {
        url: "https://www.tiktok.com/auth/authorize/",
        params: {
          client_key: process.env.TIKTOK_CLIENT_ID || "",
          scope: "user.info.basic",
          response_type: "code",
          redirect_uri: process.env.NEXTAUTH_URL
            ? `${process.env.NEXTAUTH_URL}/api/auth/callback/tiktok`
            : "",
        },
      },
      token: {
        url: "https://open.tiktokapis.com/v2/oauth/token/",
      },
      userinfo: {
        url: "https://open.tiktokapis.com/v2/user/info/",
        async request({ tokens, provider }) {
          const res = await fetch("https://open.tiktokapis.com/v2/user/info/", {
            headers: {
              Authorization: `Bearer ${tokens.access_token}`,
            },
          });
          const data = await res.json();
          return {
            id: data.data?.user?.open_id || "",
            name: data.data?.user?.display_name || "",
            email: data.data?.user?.email || "",
            image: data.data?.user?.avatar_url || "",
          };
        },
      },
      checks: ["pkce"],
      profile(profile) {
        return {
          id: profile.id,
          name: profile.name || "Utilisateur TikTok",
          email: profile.email,
          image: profile.image,
        };
      },
    } as any,
    // Credentials provider (for email/password login)
    CredentialsProvider({
      name: "credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Mot de passe", type: "password" },
      },
      async authorize(credentials) {
        if (!credentials?.email) return null;

        const user = await db.user.findUnique({
          where: { email: credentials.email },
          include: { wallet: true },
        });

        if (!user || user.status === "BANNED") return null;

        // If password provided, verify it
        if (credentials.password && user.password) {
          const isValid = await bcrypt.compare(credentials.password, user.password);
          if (!isValid) return null;
        }
        // If no password on account (OAuth user), allow login without password
        // This is for demo compatibility

        return {
          id: user.id,
          email: user.email,
          name: user.name,
          image: user.avatar || undefined,
        };
      },
    }),
  ],
  session: {
    strategy: "jwt",
    maxAge: 30 * 24 * 60 * 60, // 30 days
  },
  callbacks: {
    async jwt({ token, account, user }) {
      // Initial sign in
      if (account && user) {
        token.id = user.id;

        // For OAuth providers, ensure user exists in DB
        if (account.provider === "google" || account.provider === "tiktok") {
          const existingUser = await db.user.findUnique({
            where: { email: user.email! },
            include: { wallet: true },
          });

          if (existingUser) {
            // Update provider info if this is the first time linking
            if (!existingUser.provider) {
              await db.user.update({
                where: { id: existingUser.id },
                data: {
                  provider: account.provider.toUpperCase(),
                  providerAccountId: account.providerAccountId,
                  avatar: user.image || existingUser.avatar,
                },
              });
            }
            token.id = existingUser.id;
          } else {
            // Create new user from OAuth
            const newUser = await db.user.create({
              data: {
                email: user.email!,
                name: user.name || "Utilisateur",
                avatar: user.image,
                provider: account.provider.toUpperCase(),
                providerAccountId: account.providerAccountId,
                role: "PARTICIPANT",
                status: "ACTIVE",
                reputation: 50,
              },
              include: { wallet: true },
            });

            // Create wallet
            await db.wallet.create({
              data: {
                userId: newUser.id,
                balanceAvailable: 0,
                balancePending: 0,
                balanceBlocked: 0,
                currency: "XOF",
              },
            });

            token.id = newUser.id;
          }
        }
      }
      return token;
    },
    async session({ session, token }) {
      if (token.id) {
        const user = await db.user.findUnique({
          where: { id: token.id as string },
          include: { wallet: true },
        });

        if (user) {
          session.user.id = user.id;
          session.user.role = user.role as any;
          session.user.name = user.name;
          session.user.email = user.email;
          session.user.image = user.avatar || session.user.image;
        }
      }
      return session;
    },
  },
  pages: {
    signIn: "/", // Use our custom login page
    error: "/", // Redirect errors to our login page
  },
  secret: process.env.NEXTAUTH_SECRET || "boostok-dev-secret-change-in-production",
};