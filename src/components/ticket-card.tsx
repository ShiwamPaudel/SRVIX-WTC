import Link from "next/link";
import { Clock, ImageIcon, MapPin, UserRound, Wrench } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { ContractBadge, StatusBadge } from "@/components/status-badge";
import { formatDate, minutesAgo } from "@/lib/utils";
import type { TicketWithRelations } from "@/types/service";

export function TicketCard({ ticket }: { ticket: TicketWithRelations }) {
  return (
    <Link href={`/tickets/${ticket.TicketID}`} className="block">
      <Card className="transition">
        <CardContent className="p-4">
          <div className="grid gap-4 lg:grid-cols-[1fr_220px_auto] lg:items-center">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge status={ticket.TicketStatus} />
              </div>
              <h3 className="mt-2 text-base font-medium text-fg">{ticket.TicketTitle}</h3>
              <p className="mt-1 line-clamp-2 text-sm text-fg-2">{ticket.ProblemDescription}</p>
            </div>
            <div className="flex h-24 w-full max-w-[220px] items-center justify-center overflow-hidden rounded-lg border border-line bg-raised lg:w-[220px]">
              {ticket.machine?.ImageURL ? (
                <img src={ticket.machine.ImageURL} alt={ticket.machine.Model || "Machine"} className="h-full w-full object-contain" />
              ) : (
                <div className="flex flex-col items-center gap-1 text-fg-3">
                  <ImageIcon className="size-5" />
                  <span className="text-xs font-medium">Machine Photo</span>
                </div>
              )}
            </div>
            <div className="flex justify-start lg:justify-end">
              <ContractBadge contract={ticket.ContractType} />
            </div>
          </div>
          <div className="mt-4 grid gap-2 text-sm text-fg-2 sm:grid-cols-2 xl:grid-cols-4">
            <span className="flex items-center gap-2">
              <MapPin className="size-4 text-fg-3" />
              {ticket.customer?.HospitalName ?? "Customer not linked"}
            </span>
            <span className="flex items-center gap-2">
              <UserRound className="size-4 text-fg-3" />
              {ticket.engineer?.EngineerName ?? "Engineer not assigned"}
            </span>
            <span className="flex items-center gap-2">
              <Wrench className="size-4 text-fg-3" />
              {ticket.machine?.DeviceName ?? "Machine not linked"}
            </span>
            <span className="flex items-center gap-2">
              <Clock className="size-4 text-fg-3" />
              {formatDate(ticket.VisitDate)} - {minutesAgo(ticket.LastUpdated)}
            </span>
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}
