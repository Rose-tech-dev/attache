import { formatPlacementDuration } from "@/lib/duration";

export function PlacementDuration({ startDate, endDate }: { startDate: Date; endDate: Date | null }) {
  return <span>Duration: {formatPlacementDuration(startDate, endDate)}</span>;
}
