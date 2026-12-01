const COLOR_CLASSES = {
  emerald: "bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-400",
  amber: "bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-400",
  blue: "bg-blue-100 text-blue-800 dark:bg-blue-500/15 dark:text-blue-400",
  red: "bg-red-100 text-red-800 dark:bg-red-500/15 dark:text-red-400",
  gray: "bg-gray-100 text-gray-700 dark:bg-gray-500/15 dark:text-gray-400",
} as const;

export type BadgeColor = keyof typeof COLOR_CLASSES;

export function Badge({
  children,
  color = "gray",
  className = "",
}: {
  children: React.ReactNode;
  color?: BadgeColor;
  className?: string;
}) {
  return (
    <span
      className={`inline-flex shrink-0 items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${COLOR_CLASSES[color]} ${className}`}
    >
      {children}
    </span>
  );
}

// Central mapping from domain status values to a badge color, so every list
// (postings, applications, logbook, placements) reads consistently instead
// of each page inventing its own palette.

export function postingTypeColor(type: string): BadgeColor {
  return type === "INTERNSHIP" ? "amber" : "emerald";
}

export function postingStatusColor(status: string): BadgeColor {
  return status === "OPEN" ? "emerald" : "gray";
}

export function applicationStatusColor(status: string): BadgeColor {
  switch (status) {
    case "ACCEPTED":
      return "emerald";
    case "SHORTLISTED":
      return "blue";
    case "REJECTED":
      return "red";
    case "WITHDRAWN":
      return "gray";
    default:
      return "amber"; // APPLIED
  }
}

export function approvalStatusColor(status: string): BadgeColor {
  switch (status) {
    case "APPROVED":
      return "emerald";
    case "REJECTED":
      return "red";
    default:
      return "amber"; // PENDING
  }
}

export function placementStatusColor(status: string): BadgeColor {
  switch (status) {
    case "ACTIVE":
      return "emerald";
    case "TERMINATED":
      return "red";
    default:
      return "gray"; // COMPLETED
  }
}

export function partnershipStatusColor(status: string): BadgeColor {
  switch (status) {
    case "ACTIVE":
      return "emerald";
    case "PROPOSED":
      return "amber";
    default:
      return "gray"; // ENDED
  }
}
