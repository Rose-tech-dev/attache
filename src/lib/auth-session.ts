import type { NextAuthConfig } from "next-auth";
import type { UserRole } from "@/generated/prisma/client";
import { isSessionIdentityValid, SESSION_MAX_AGE_SECONDS } from "@/lib/session-security";

// Request middleware checks signed claims for navigation. Server-side auth
// additionally validates account state and revocation against the database.
export const sessionAuthConfig = {
  session: { strategy: "jwt", maxAge: SESSION_MAX_AGE_SECONDS },
  pages: { signIn: "/login" },
  providers: [],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id as string;
        token.role = user.role;
        token.sessionVersion = user.sessionVersion;
        token.signedInAt = Date.now();
        return token;
      }
      return isSessionIdentityValid({ id: token.id, role: token.role, sessionVersion: token.sessionVersion, signedInAt: token.signedInAt }) ? token : null;
    },
    session({ session, token }) {
      session.user.id = token.id as string;
      session.user.role = token.role as UserRole;
      return session;
    },
  },
} satisfies NextAuthConfig;
