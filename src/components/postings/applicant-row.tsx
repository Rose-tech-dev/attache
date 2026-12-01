"use client";

import { useTransition } from "react";
import Link from "next/link";
import { updateApplicationStatusAction } from "@/lib/actions/application";

type Applicant = {
  applicationId: string;
  studentId: string;
  fullName: string;
  courseName: string;
  county: string;
  status: string;
  appliedAt: Date;
};

const STATUS_OPTIONS = ["APPLIED", "SHORTLISTED", "ACCEPTED", "REJECTED"] as const;

export function ApplicantRow({ applicant }: { applicant: Applicant }) {
  const [isPending, startTransition] = useTransition();

  function handleChange(status: string) {
    const formData = new FormData();
    formData.set("applicationId", applicant.applicationId);
    formData.set("status", status);
    startTransition(() => {
      updateApplicationStatusAction(undefined, formData);
    });
  }

  return (
    <li className="rounded-lg border border-gray-200 p-3 dark:border-gray-800">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="font-medium text-gray-900 dark:text-gray-100">{applicant.fullName}</p>
          <p className="text-sm text-gray-600 dark:text-gray-400">
            {applicant.courseName} · {applicant.county}
          </p>
        </div>
        {applicant.status !== "WITHDRAWN" && applicant.status !== "REJECTED" && <Link
          href={`/company/applicants/${applicant.studentId}`}
          className="shrink-0 text-xs font-medium text-emerald-600 dark:text-emerald-400"
        >
          View CV
        </Link>}
      </div>

      <div className="mt-2 flex items-center gap-2">
        <select
          value={applicant.status}
          disabled={isPending || applicant.status === "WITHDRAWN"}
          onChange={(e) => handleChange(e.target.value)}
          className="rounded-md border border-gray-300 px-2 py-1 text-xs dark:border-gray-700 dark:bg-gray-900"
        >
          {STATUS_OPTIONS.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
          {applicant.status === "WITHDRAWN" && <option value="WITHDRAWN">WITHDRAWN</option>}
        </select>
        {isPending && <span className="text-xs text-gray-500">Saving…</span>}
      </div>
    </li>
  );
}
