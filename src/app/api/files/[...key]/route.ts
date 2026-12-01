import { NextResponse, type NextRequest } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { extensionToContentType, readUpload, sanitizeKey } from "@/lib/storage";

async function canAccessCv(
  sessionUserId: string,
  sessionRole: string,
  key: string
): Promise<boolean> {
  const owner = await prisma.studentProfile.findFirst({
    where: { cvFileUrl: key },
    select: { id: true, institutionId: true, userId: true },
  });
  if (!owner) return false;
  if (owner.userId === sessionUserId) return true;

  if (sessionRole === "INSTITUTION") {
    const staff = await prisma.user.findUnique({ where: { id: sessionUserId } });
    return !!staff?.institutionId && staff.institutionId === owner.institutionId;
  }

  if (sessionRole === "COMPANY") {
    const staff = await prisma.user.findUnique({ where: { id: sessionUserId } });
    if (!staff?.companyId) return false;
    const application = await prisma.application.findFirst({
      where: { studentId: owner.id, status: { in: ["APPLIED", "SHORTLISTED", "ACCEPTED"] }, posting: { companyId: staff.companyId } },
      select: { id: true },
    });
    return !!application;
  }

  return false;
}

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ key: string[] }> }
) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthenticated" }, { status: 401 });
  }

  const { key: keyParts } = await context.params;
  const rawKey = keyParts.join("/");
  const key = sanitizeKey(rawKey);
  if (!key) {
    return NextResponse.json({ error: "Invalid file key" }, { status: 400 });
  }

  const isCv = key.startsWith("cv/");
  const authorized = isCv
    ? await canAccessCv(session.user.id, session.user.role, key)
    : false;

  if (!authorized) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  try {
    const buffer = await readUpload(key);
    if (!buffer) return NextResponse.json({ error: "Not found" }, { status: 404 });
    return new NextResponse(new Uint8Array(buffer), {
      headers: {
        "Content-Type": extensionToContentType(key),
        "Content-Disposition": "inline",
        "Cache-Control": "private, no-store",
        "Content-Security-Policy": "default-src 'none'; sandbox",
        "Cross-Origin-Resource-Policy": "same-origin",
      },
    });
  } catch {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
}
