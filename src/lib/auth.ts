import NextAuth, { CredentialsSignin } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { verifySignInPassword } from "@/lib/password";
import { prisma } from "@/lib/prisma";
import { loginSchema } from "@/lib/validation/auth";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import type { UserRole } from "@/generated/prisma/client";
import { isSessionCurrent, SESSION_MAX_AGE_SECONDS } from "@/lib/session-security";

class TooManyAttemptsError extends CredentialsSignin {
  code = "too_many_attempts";
}

class InvalidCredentialsError extends CredentialsSignin {
  code = "invalid_credentials";
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  session: { strategy: "jwt", maxAge: SESSION_MAX_AGE_SECONDS },
  pages: { signIn: "/login" },
  providers: [
    Credentials({
      credentials: {
        email: { label: "Email" },
        password: { label: "Password", type: "password" },
      },
      authorize: async (credentials, request) => {
        const ip = getClientIp(request.headers);
        const rateLimit = await checkRateLimit(`login:${ip}`, { limit: ip === "unattributed" ? 100 : 30, windowSeconds: 300 });
        if (!rateLimit.allowed) {
          throw new TooManyAttemptsError();
        }

        const parsed = loginSchema.safeParse(credentials);
        if (!parsed.success) return null;

        const accountLimit = await checkRateLimit(`login-account:${parsed.data.email}`, { limit: 10, windowSeconds: 900 });
        if (!accountLimit.allowed) throw new TooManyAttemptsError();

        const user = await prisma.user.findUnique({
          where: { email: parsed.data.email },
        });
        // Unknown accounts still pay the Argon2 verification cost and return
        // the same error as an incorrect password.
        const valid = await verifySignInPassword(user?.passwordHash ?? null, parsed.data.password);
        if (!user || !valid) {
          throw new InvalidCredentialsError();
        }

        return { id: user.id, email: user.email, role: user.role, sessionVersion: user.sessionVersion };
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id as string;
        token.role = user.role;
        token.sessionVersion = user.sessionVersion;
        token.signedInAt = Date.now();
        return token;
      }
      if (typeof token.id !== "string") return null;
      const account = await prisma.user.findUnique({ where: { id: token.id }, select: { id: true, role: true, sessionVersion: true } });
      // Never accept client session-update data as an authorization source.
      return isSessionCurrent({ id: token.id, role: token.role, sessionVersion: token.sessionVersion, signedInAt: token.signedInAt }, account) ? token : null;
    },
    session({ session, token }) {
      session.user.id = token.id as string;
      session.user.role = token.role as UserRole;
      return session;
    },
  },
});
