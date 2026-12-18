import NextAuth, { CredentialsSignin } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { authConfig } from "@/lib/auth.config";
import { connectDB } from "@/lib/db";
import { loginSchema } from "@/lib/validators";
import { User } from "@/models/User";
import { LoginAttempt } from "@/models/LoginAttempt";

const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_WINDOW_MS = 15 * 60 * 1000; // 15 minutes

/**
 * Custom Auth.js error so the login form can distinguish rate-limiting
 * from wrong credentials without leaking whether an email is registered.
 */
class RateLimitedError extends CredentialsSignin {
  code = "rate_limited";
}

/**
 * Checks if an email is currently locked out (5+ failed attempts within 15 min).
 */
async function isLoginRateLimited(email: string): Promise<boolean> {
  const attempt = await LoginAttempt.findOne({ email });
  if (!attempt) return false;

  const elapsed = Date.now() - attempt.windowStart.getTime();
  if (elapsed > LOCKOUT_WINDOW_MS) {
    // Window expired — reset cleanly
    await LoginAttempt.deleteOne({ email });
    return false;
  }

  return attempt.count >= MAX_FAILED_ATTEMPTS;
}

/**
 * Records a failed login attempt for the given email within a 15-minute window.
 */
async function recordFailedLogin(email: string): Promise<void> {
  const now = new Date();
  const attempt = await LoginAttempt.findOne({ email });

  if (!attempt || now.getTime() - attempt.windowStart.getTime() > LOCKOUT_WINDOW_MS) {
    await LoginAttempt.findOneAndUpdate(
      { email },
      { email, count: 1, windowStart: now },
      { upsert: true }
    );
    return;
  }

  await LoginAttempt.updateOne({ email }, { $inc: { count: 1 } });
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  providers: [
    Credentials({
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(rawCredentials) {
        const parsed = loginSchema.safeParse(rawCredentials);
        if (!parsed.success) return null;

        const { email, password } = parsed.data;
        await connectDB();

        // 1. Enforce login rate limit (5 failed attempts per 15 min per email)
        if (await isLoginRateLimited(email)) {
          throw new RateLimitedError();
        }

        // 2. Verify user & bcrypt hash (never log passwords)
        const user = await User.findOne({ email }).select(
          "_id name email passwordHash language"
        );
        if (!user) {
          await recordFailedLogin(email);
          return null;
        }

        const passwordMatches = await bcrypt.compare(password, user.passwordHash);
        if (!passwordMatches) {
          await recordFailedLogin(email);
          return null;
        }

        // 3. Clear failed-attempt counter on successful sign-in
        await LoginAttempt.deleteOne({ email });

        return {
          id: user._id.toString(),
          name: user.name,
          email: user.email,
          language: user.language as "en" | "ur",
        };
      },
    }),
  ],
});

/**
 * Convenience helper for API route handlers and Server Components.
 * Returns the authenticated user's id, name, email, and preferred language,
 * or null if unauthenticated.
 */
export interface CurrentUser {
  id: string;
  name: string;
  email: string;
  language: "en" | "ur";
}

export async function getCurrentUser(): Promise<CurrentUser | null> {
  const session = await auth();
  if (!session?.user?.id) return null;

  return {
    id: session.user.id,
    name: session.user.name ?? "User",
    email: session.user.email ?? "",
    language:
      (session.user as { language?: "en" | "ur" }).language === "ur"
        ? "ur"
        : "en",
  };
}
