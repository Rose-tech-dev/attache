import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { buildAccountExport } from "@/lib/account-export";

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) return Response.json({ error: "Sign in to download your account information." }, { status: 401 });
  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: {
      email: true, role: true, createdAt: true,
      studentProfile: { select: { fullName: true, yearOfStudy: true, county: true, skills: true, bio: true, phone: true,
        institution: { select: { name: true } }, course: { select: { name: true } } } },
      company: { select: { name: true, industry: true, description: true, county: true, contactPersonName: true, contactEmail: true } },
      institution: { select: { name: true, type: true, county: true, contactPersonName: true, contactEmail: true, emailDomains: true } },
    },
  });
  if (!user) return Response.json({ error: "Account not found." }, { status: 404 });
  return new Response(JSON.stringify(buildAccountExport(user), null, 2), {
    headers: { "Content-Type": "application/json; charset=utf-8", "Content-Disposition": 'attachment; filename="attache-account.json"', "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" },
  });
}
