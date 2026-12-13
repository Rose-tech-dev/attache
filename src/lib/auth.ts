import NextAuth, { CredentialsSignin } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { verifySignInPassword } from "@/lib/password";
import { prisma } from "@/lib/prisma";
import { loginSchema } from "@/lib/validation/auth";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { sessionAuthConfig } from "@/lib/auth-session";
import { isSessionCurrent } from "@/lib/session-security";

class TooManyAttemptsError extends CredentialsSignin {
  code = "too_many_attempts";
}

class RateLimitStorageUnavailableError extends CredentialsSignin {
  code = "rate_limit_unavailable";
}

class InvalidCredentialsError extends CredentialsSignin {
  code = "invalid_credentials";
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...sessionAuthConfig,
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
          if (rateLimit.storageUnavailable) throw new RateLimitStorageUnavailableError();
          throw new TooManyAttemptsError();
        }

        const parsed = loginSchema.safeParse(credentials);
        if (!parsed.success) return null;

        const accountLimit = await checkRateLimit(`login-account:${parsed.data.email}`, { limit: 10, windowSeconds: 900 });
        if (!accountLimit.allowed) {
          if (accountLimit.storageUnavailable) throw new RateLimitStorageUnavailableError();
          throw new TooManyAttemptsError();
        }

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
    ...sessionAuthConfig.callbacks,
    async jwt(params) {
      const token = await sessionAuthConfig.callbacks.jwt(params);
      if (!token || params.user) return token;
      const account = await prisma.user.findUnique({ where: { id: token.id as string }, select: { id: true, role: true, sessionVersion: true } });
      // Every protected page, action and API checks current database state.
      // Client session updates cannot change identity, role or revocation.
      return isSessionCurrent({ id: token.id, role: token.role, sessionVersion: token.sessionVersion, signedInAt: token.signedInAt }, account) ? token : null;
    },
  },
});
