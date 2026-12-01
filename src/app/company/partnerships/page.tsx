import { prisma } from "@/lib/prisma";
import { requirePageCompanyStaff } from "@/lib/rbac";
import { PartnershipStatusButton } from "@/components/partnership/partnership-status-button";
import { Badge, partnershipStatusColor } from "@/components/badge";

export default async function CompanyPartnershipsPage() {
  const { companyId } = await requirePageCompanyStaff();

  const partnerships = await prisma.partnership.findMany({
    where: { companyId },
    include: { institution: true },
    orderBy: { createdAt: "desc" },
  });

  return (
    <main className="mx-auto w-full max-w-md flex-1 px-4 py-6">
      <h1 className="text-xl font-semibold text-gray-900 dark:text-gray-100">Partnerships</h1>

      {partnerships.length === 0 ? (
        <p className="mt-6 text-sm text-gray-500 dark:text-gray-400">
          No institution partnerships yet. Institutions can propose a partnership once they know you.
        </p>
      ) : (
        <div className="mt-4 flex flex-col gap-3">
          {partnerships.map((partnership) => (
            <div key={partnership.id} className="rounded-xl border border-gray-200 p-4 dark:border-gray-800">
              <div className="flex items-center justify-between">
                <p className="font-medium text-gray-900 dark:text-gray-100">{partnership.institution.name}</p>
                <Badge color={partnershipStatusColor(partnership.status)}>{partnership.status}</Badge>
              </div>
              <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">
                {partnership.slotsOffered} slots offered · Contact: {partnership.contactPerson}
              </p>
              <div className="mt-2 flex gap-2">
                {partnership.status === "PROPOSED" && (
                  <>
                    <PartnershipStatusButton partnershipId={partnership.id} status="ACTIVE" label="Accept" />
                    <PartnershipStatusButton
                      partnershipId={partnership.id}
                      status="ENDED"
                      label="Decline"
                      variant="danger"
                    />
                  </>
                )}
                {partnership.status === "ACTIVE" && (
                  <PartnershipStatusButton
                    partnershipId={partnership.id}
                    status="ENDED"
                    label="Withdraw"
                    variant="danger"
                  />
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </main>
  );
}
