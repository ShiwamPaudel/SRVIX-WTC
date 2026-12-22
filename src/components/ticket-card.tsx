import Link from "next/link";
import { ImageIcon } from "lucide-react";
import { ContractBadge, StatusBadge } from "@/components/status-badge";
import { formatDate, minutesAgo } from "@/lib/utils";
import type { TicketWithRelations } from "@/types/service";

/** Compact ticket rows in one bordered list. The problem description lives on the ticket page. */
export function TicketList({ tickets }: { tickets: TicketWithRelations[] }) {
  return (
    <ul className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-surface">
      {tickets.map((ticket) => (
        <li key={ticket.TicketID}>
          <TicketCard ticket={ticket} />
        </li>
      ))}
    </ul>
  );
}

export function TicketCard({ ticket }: { ticket: TicketWithRelations }) {
  const customer = ticket.customer?.HospitalName ?? "Customer not linked";
  const machine = ticket.machine?.DeviceName ?? "Machine not linked";
  const engineer = ticket.engineer?.EngineerName ?? "Engineer not assigned";
  const when = `${formatDate(ticket.VisitDate)} - ${minutesAgo(ticket.LastUpdated)}`;

  return (
    <Link
      href={`/tickets/${ticket.TicketID}`}
      className="grid gap-2 px-4 py-3.5 transition-colors duration-150 hover:bg-raised/60 md:grid-cols-[minmax(0,1fr)_170px_150px_auto] md:items-center md:gap-4 md:px-5"
    >
      <div className="flex min-w-0 items-center gap-3">
        {ticket.machine?.ImageURL ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={ticket.machine.ImageURL} alt={ticket.machine.Model || "Machine"} className="size-10 shrink-0 rounded-lg border border-line bg-raised object-contain" />
        ) : (
          <span className="grid size-10 shrink-0 place-items-center rounded-lg border border-line bg-raised text-fg-3" aria-hidden>
            <ImageIcon className="size-4" strokeWidth={1.75} />
          </span>
        )}
        <div className="min-w-0">
          <p className="truncate text-sm font-medium text-fg">{ticket.TicketTitle}</p>
          <p className="mt-0.5 truncate text-xs text-fg-3">
            {customer} · {machine}
          </p>
        </div>
      </div>
      <p className="hidden truncate text-sm text-fg-2 md:block">{engineer}</p>
      <p className="hidden truncate text-sm tabular text-fg-2 md:block" title={when}>
        {formatDate(ticket.VisitDate)}
        <span className="block truncate text-xs text-fg-3">{minutesAgo(ticket.LastUpdated)}</span>
      </p>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 md:justify-end">
        <StatusBadge status={ticket.TicketStatus} />
        <ContractBadge contract={ticket.ContractType} />
        <span className="w-full truncate text-xs text-fg-3 md:hidden">
          {engineer} · {when}
        </span>
      </div>
    </Link>
  );
}
