import { StatusDot } from "@/components/page";
import type { ContractType, TicketStatus } from "@/types/service";

export function StatusBadge({ status }: { status: TicketStatus | string }) {
  const normalized = status === "Closed" || status === "Resolved" || status === "Done" ? "Closed" : "Pending";
  return <StatusDot tone={normalized === "Closed" ? "green" : "amber"}>{status === "Done" ? "Done" : normalized}</StatusDot>;
}

export function ContractBadge({ contract }: { contract: ContractType | string }) {
  const tone = contract === "Out of Warranty" ? "grey" : contract.includes("Warranty") ? "green" : contract ? "teal" : "grey";
  return <StatusDot tone={tone}>{contract}</StatusDot>;
}
