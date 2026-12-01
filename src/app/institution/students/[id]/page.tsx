import { notFound } from "next/navigation";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requirePageInstitutionStaff } from "@/lib/rbac";
import { formatPlacementDuration } from "@/lib/duration";
import { ConfirmPlacementForm } from "@/components/placement/confirm-placement-form";
import { SupervisorForm } from "@/components/placement/supervisor-form";
import { Badge, placementStatusColor } from "@/components/badge";

export default async function InstitutionStudentDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { institutionId } = await requirePageInstitutionStaff();
  const { id } = await params;

  const student = await prisma.studentProfile.findFirst({
    where: { id, institutionId },
    include: {
      course: true,
      applications: {
        where: { status: "ACCEPTED" },
        include: { posting: { include: { company: true } } },
      },
      placements: {
        orderBy: { createdAt: "desc" },
        include: { company: true, posting: true, academicSupervisor: true, industrySupervisor: true },
      },
    },
  });
  if (!student) notFound();

  const placedPostingIds = new Set(student.placements.map((p) => p.postingId));
  const pendingConfirmations = student.applications.filter((app) => !placedPostingIds.has(app.postingId));

  const academicStaff = await prisma.user.findMany({
    where: { institutionId, role: "INSTITUTION" },
    select: { id: true, email: true },
  });

  return (
    <main className="mx-auto w-full max-w-md flex-1 px-4 py-6">
      <h1 className="text-xl font-semibold text-gray-900 dark:text-gray-100">{student.fullName}</h1>
      <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">
        {student.course.name} · Year {student.yearOfStudy} · {student.county}
      </p>

      {pendingConfirmations.length > 0 && (
        <div className="mt-4 flex flex-col gap-3">
          {pendingConfirmations.map((application) => (
            <ConfirmPlacementFormWithStaff
              key={application.id}
              applicationId={application.id}
              companyId={application.posting.companyId}
              academicStaff={academicStaff}
              title={application.posting.title}
              companyName={application.posting.company.name}
            />
          ))}
        </div>
      )}

      <div className="mt-6">
        <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100">Placements</h2>
        {student.placements.length === 0 ? (
          <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">No placements yet.</p>
        ) : (
          <ul className="mt-2 flex flex-col gap-4">
            {student.placements.map((placement) => (
              <PlacementCard key={placement.id} placement={placement} academicStaff={academicStaff} />
            ))}
          </ul>
        )}
      </div>
    </main>
  );
}

async function ConfirmPlacementFormWithStaff({
  applicationId,
  companyId,
  academicStaff,
  title,
  companyName,
}: {
  applicationId: string;
  companyId: string;
  academicStaff: { id: string; email: string }[];
  title: string;
  companyName: string;
}) {
  const industryStaff = await prisma.user.findMany({
    where: { companyId, role: "COMPANY" },
    select: { id: true, email: true },
  });

  return (
    <div>
      <p className="mb-2 text-xs text-gray-500 dark:text-gray-400">
        Accepted: {title} at {companyName}
      </p>
      <ConfirmPlacementForm applicationId={applicationId} academicStaff={academicStaff} industryStaff={industryStaff} />
    </div>
  );
}

async function PlacementCard({
  placement,
  academicStaff,
}: {
  placement: {
    id: string;
    status: string;
    startDate: Date;
    endDate: Date | null;
    companyId: string;
    company: { name: string };
    posting: { title: string; type: string };
    academicSupervisorId: string | null;
    industrySupervisorId: string | null;
  };
  academicStaff: { id: string; email: string }[];
}) {
  const industryStaff = await prisma.user.findMany({
    where: { companyId: placement.companyId, role: "COMPANY" },
    select: { id: true, email: true },
  });

  return (
    <li className="rounded-lg border border-gray-200 p-4 dark:border-gray-800">
      <div className="flex items-center justify-between">
        <p className="font-medium text-gray-900 dark:text-gray-100">
          {placement.posting.title} at {placement.company.name}
        </p>
        <Badge color={placementStatusColor(placement.status)}>{placement.status}</Badge>
      </div>
      <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">
        {formatPlacementDuration(placement.startDate, placement.endDate)}
      </p>
      {placement.posting.type === "ATTACHMENT" && <div className="mt-1 flex gap-3">
        <Link
          href={`/institution/placements/${placement.id}/logbook`}
          className="text-xs font-medium text-emerald-600 dark:text-emerald-400"
        >
          View logbook →
        </Link>
        <Link
          href={`/institution/placements/${placement.id}/assessment`}
          className="text-xs font-medium text-emerald-600 dark:text-emerald-400"
        >
          School supervision & grading →
        </Link>
      </div>}
      <div className="mt-3">
        <SupervisorForm
          placementId={placement.id}
          academicSupervisorId={placement.academicSupervisorId}
          industrySupervisorId={placement.industrySupervisorId}
          academicStaff={academicStaff}
          industryStaff={industryStaff}
          status={placement.status}
        />
      </div>
    </li>
  );
}
