import { prisma } from "@/lib/prisma";
import { requirePageInstitutionStaff } from "@/lib/rbac";
import { ProposePartnershipForm } from "@/components/partnership/propose-partnership-form";
import { PartnershipStatusButton } from "@/components/partnership/partnership-status-button";
import { Badge, partnershipStatusColor } from "@/components/badge";

export default async function InstitutionPartnershipsPage() {
  const { institutionId } = await requirePageInstitutionStaff();

  const [partnerships, companies] = await Promise.all([
    prisma.partnership.findMany({
      where: { institutionId },
      include: { company: true },
      orderBy: { createdAt: "desc" },
    }),
    prisma.company.findMany({ select: { id: true, name: true }, orderBy: { name: "asc" } }),
  ]);

  return (
    <main className="mx-auto w-full max-w-md flex-1 px-4 py-6">
      <h1 className="text-xl font-semibold text-gray-900 dark:text-gray-100">Partnerships</h1>

      <div className="mt-4">
        <ProposePartnershipForm companies={companies} />
      </div>

      <div className="mt-6 flex flex-col gap-3">
        {partnerships.length === 0 ? (
          <p className="text-sm text-gray-500 dark:text-gray-400">No partnerships yet.</p>
        ) : (
          partnerships.map((partnership) => (
            <div key={partnership.id} className="rounded-xl border border-gray-200 p-4 dark:border-gray-800">
              <div className="flex items-center justify-between">
                <p className="font-medium text-gray-900 dark:text-gray-100">{partnership.company.name}</p>
                <Badge color={partnershipStatusColor(partnership.status)}>{partnership.status}</Badge>
              </div>
              <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">
                {partnership.slotsOffered} slots offered · Contact: {partnership.contactPerson}
              </p>
              {partnership.status === "PROPOSED" && (
                <div className="mt-2">
                  <PartnershipStatusButton
                    partnershipId={partnership.id}
                    status="ENDED"
                    label="Withdraw proposal"
                    variant="danger"
                  />
                </div>
              )}
              {partnership.status === "ACTIVE" && (
                <div className="mt-2">
                  <PartnershipStatusButton
                    partnershipId={partnership.id}
                    status="ENDED"
                    label="End partnership"
                    variant="danger"
                  />
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </main>
  );
}
