import "server-only";
import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { nextCookies } from "better-auth/next-js";
import { APIError } from "better-auth/api";
import { after as afterResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { PRIMARY_SUPER_ADMIN_EMAIL, resolveRole } from "@/lib/roles";
import {
  enqueueWelcomeEmail,
  retryPendingEmailsForUser,
} from "@/lib/email-notifications";

export const googleEnabled = Boolean(
  process.env.AUTH_GOOGLE_ID && process.env.AUTH_GOOGLE_SECRET,
);

export const auth = betterAuth({
  appName: "Taxedco",
  baseURL: process.env.BETTER_AUTH_URL,
  secret: process.env.BETTER_AUTH_SECRET,
  database: prismaAdapter(db, { provider: "postgresql" }),
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 12,
    maxPasswordLength: 128,
  },
  socialProviders: googleEnabled
    ? {
        google: {
          clientId: process.env.AUTH_GOOGLE_ID!,
          clientSecret: process.env.AUTH_GOOGLE_SECRET!,
          scope: ["openid", "email", "profile"],
          requireEmailVerification: true,
        },
      }
    : {},
  user: {
    additionalFields: {
      role: { type: "string", defaultValue: "USER", input: false },
    },
  },
  databaseHooks: {
    user: {
      create: {
        before: async (user) => {
          if (
            user.email.toLowerCase() === PRIMARY_SUPER_ADMIN_EMAIL &&
            !user.emailVerified
          )
            throw new APIError("BAD_REQUEST", {
              message:
                "Gunakan Google untuk memverifikasi akun pemilik Taxedco.",
            });
          const name = z.string().trim().min(2).max(100).safeParse(user.name);
          if (!name.success)
            throw new APIError("BAD_REQUEST", {
              message: "Nama harus berisi 2 sampai 100 karakter.",
            });
          return {
            data: {
              ...user,
              name: name.data,
              role: resolveRole({ ...user, role: "USER" }),
            },
          };
        },
        after: async (user) => {
          try {
            await enqueueWelcomeEmail(user);
          } catch {
            console.error("Welcome email could not be queued.");
          }
        },
      },
    },
    session: {
      create: {
        before: async (session) => {
          const user = await db.user.findUnique({
            where: { id: session.userId },
            select: { isActive: true },
          });
          if (!user?.isActive)
            throw new APIError("FORBIDDEN", {
              message: "Akun dinonaktifkan. Hubungi administrator.",
            });
          return { data: session };
        },
        after: async (session) => {
          afterResponse(() => retryPendingEmailsForUser(session.userId));
        },
      },
    },
  },
  rateLimit: {
    enabled: true,
    storage: "database",
    window: 60,
    max: 60,
    customRules: {
      "/sign-in/email": { window: 60, max: 10 },
      "/sign-up/email": { window: 60, max: 5 },
    },
  },
  session: { expiresIn: 60 * 60 * 24 * 7, updateAge: 60 * 60 * 24 },
  plugins: [nextCookies()],
});
