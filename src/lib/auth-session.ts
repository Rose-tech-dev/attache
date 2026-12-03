import type { NextAuthConfig } from "next-auth";
import type { UserRole } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { isSessionCurrent, SESSION_MAX_AGE_SECONDS } from "@/lib/session-security";

// Request middleware validates sessions without loading the native password
// verifier. Credentials are handled only by the server-side auth provider.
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
} satisfies NextAuthConfig;
