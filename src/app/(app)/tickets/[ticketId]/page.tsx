import Link from "next/link";
import { notFound } from "next/navigation";
import { Edit } from "lucide-react";
import { auth } from "@/auth";
import { ActivityTimeline } from "@/components/activity-timeline";
import { BackButton } from "@/components/back-button";
import { Detail } from "@/components/page";
import { TicketAcceptButton } from "@/components/ticket-accept-button";
import { TicketDeleteButton } from "@/components/ticket-delete-button";
import { TicketReportUpload } from "@/components/ticket-report-upload";
import { TicketClosePanel } from "@/components/ticket-close-panel";
import { ContractBadge, StatusBadge } from "@/components/status-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatDate, formatDateTime } from "@/lib/utils";
import { getTicket } from "@/lib/data";
import { previousRecordsForMachine } from "@/lib/previous-records";
import { dataService } from "@/lib/turso/service";
import type { PreviousRecord } from "@/types/service";

export default async function TicketDetailPage({ params }: { params: Promise<{ ticketId: string }> }) {
  const { ticketId } = await params;
  const session = await auth();
  const ticket = await getTicket(ticketId);
  if (!ticket) notFound();
  if (session?.user.role === "Engineer" && session.user.engineerId !== ticket.AssignedEngineer) notFound();

  const [pmsSchedule, tickets, previousRecords] = await Promise.all([
    dataService.pmsSchedule(),
    dataService.tickets(),
    dataService.previousRecords(),
  ]);
  const machineId = ticket.machine?.MachineID || ticket.MachineID || ticket.InstallationID || "";
  const relatedPms = pmsSchedule
    .filter((pms) => pms.MachineID === machineId || pms.MachineID === ticket.MachineID || pms.MachineID === ticket.InstallationID)
    .sort((a, b) => (a.DueDate || "").localeCompare(b.DueDate || ""));
  const today = new Date().toISOString().slice(0, 10);
  const completedPms = relatedPms
    .filter((pms) => pms.Status === "Completed" || pms.CompletionDate)
    .sort((a, b) => (b.CompletionDate || b.DueDate || "").localeCompare(a.CompletionDate || a.DueDate || ""));
  const upcomingPms = relatedPms.find((pms) => pms.Status !== "Completed" && (!pms.DueDate || pms.DueDate >= today)) ??
    relatedPms.find((pms) => pms.Status !== "Completed");
  const machineTickets = tickets
    .filter((item) => {
      const sameMachine = (item.MachineID || item.InstallationID) === machineId && item.TicketID !== ticket.TicketID;
      if (!sameMachine) return false;
      if (session?.user.role === "Engineer") return item.AssignedEngineer === session.user.engineerId;
      return true;
    })
    .sort((a, b) => (b.TicketDate || b.Date || "").localeCompare(a.TicketDate || a.Date || ""));
  const openMachineTickets = machineTickets.filter((item) => item.TicketStatus !== "Closed");
  const machinePreviousRecords = ticket.machine
    ? previousRecordsForMachine(previousRecords, ticket.machine, ticket.customer).filter((record) => record.ticket_id !== ticket.TicketID)
    : [];
  const canAcceptTicket =
    session?.user.role === "Engineer" &&
    session.user.engineerId === ticket.AssignedEngineer &&
    ticket.TicketStatus !== "Closed" &&
    !ticket.TicketAcceptedAt;
  const canCloseTicket =
    ticket.TicketStatus !== "Closed" &&
    (session?.user.role === "Admin" || (session?.user.role === "Engineer" && session.user.engineerId === ticket.AssignedEngineer));
  const canEditTicket = session?.user.role !== "Engineer";

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <p className="text-sm tabular text-fg-3">{formatDate(ticket.TicketDate)}</p>
          <h1 className="mt-1 text-2xl font-medium text-fg">{ticket.TicketTitle}</h1>
          <div className="mt-2 flex flex-wrap items-center gap-4">
            <StatusBadge status={ticket.TicketStatus} />
            <ContractBadge contract={ticket.ContractType} />
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <BackButton />
          {canAcceptTicket ? <TicketAcceptButton ticketId={ticket.TicketID} /> : null}
          {canEditTicket ? (
            <Button asChild variant="secondary">
              <Link href={`/tickets/${ticket.TicketID}/edit`}><Edit className="size-4" />Edit</Link>
            </Button>
          ) : null}
          {session?.user.role === "Admin" ? <TicketDeleteButton ticketId={ticket.TicketID} /> : null}
        </div>
      </div>
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_360px]">
        <div className="flex min-w-0 flex-col gap-4">
          <Card>
            <CardHeader><CardTitle>Service Detail</CardTitle></CardHeader>
            <CardContent className="flex flex-col gap-5">
              <dl className="grid grid-cols-2 gap-4 lg:grid-cols-3">
                <Detail label="Customer">{ticket.customer?.HospitalName ?? "Customer not linked"}</Detail>
                <Detail label="Machine">{`${ticket.machine?.DeviceName ?? "Machine not linked"} ${ticket.machine?.Model ?? ""}`.trim()}</Detail>
                <Detail label="Assigned engineer">{ticket.engineer?.EngineerName ?? "Engineer not assigned"}</Detail>
                <Detail label="Acceptance">{ticket.TicketAcceptedAt ? `Accepted ${formatDateTime(ticket.TicketAcceptedAt)}` : "Waiting for engineer acceptance"}</Detail>
                <Detail label="Visit date">{formatDate(ticket.VisitDate)}</Detail>
                <Detail label="Last updated">{formatDateTime(ticket.LastUpdated)}</Detail>
                <Detail label="Service type">{ticket.ServiceType}</Detail>
                {ticket.PMSID ? <Detail label="PMS number">{ticket.PMSNumber ? `PMS No. ${ticket.PMSNumber}` : ticket.PMSID}</Detail> : null}
              </dl>
              <div>
                <p className="text-xs text-fg-3">Problem</p>
                <p className="mt-1 text-sm leading-6 text-fg">{ticket.ProblemDescription}</p>
              </div>
              <div>
                <p className="text-xs text-fg-3">Engineer remarks</p>
                <p className="mt-1 text-sm leading-6 text-fg">{ticket.EngineerRemarks || "No engineer remarks yet."}</p>
              </div>
              <div>
                <p className="text-xs text-fg-3">Resolution</p>
                <p className="mt-1 text-sm leading-6 text-fg">{ticket.Resolution || "Resolution pending."}</p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle>Service Logs</CardTitle></CardHeader>
            <CardContent><ActivityTimeline logs={ticket.logs ?? []} /></CardContent>
          </Card>
          <TicketReportUpload
            ticketId={ticket.TicketID}
            attachmentUrls={ticket.AttachmentURLs}
            canRemove={session?.user.role === "Admin" || session?.user.role === "Manager"}
          />
          <TicketClosePanel
            ticketId={ticket.TicketID}
            attachmentUrls={ticket.AttachmentURLs}
            engineerRemarks={ticket.EngineerRemarks}
            serviceType={ticket.ServiceType}
            canClose={canCloseTicket}
            isClosed={ticket.TicketStatus === "Closed"}
          />
        </div>
        <aside className="flex flex-col gap-4">
          <MachineDetails
            machineName={`${ticket.machine?.DeviceName ?? "Machine not linked"} ${ticket.machine?.Model ?? ""}`.trim()}
            serialNumber={ticket.machine?.SerialNumber}
            contractType={ticket.machine?.ContractType || ticket.ContractType}
            warrantyExpiry={ticket.machine?.WarrantyExpiry}
            lastPms={completedPms[0]?.CompletionDate || completedPms[0]?.DueDate || ticket.machine?.LastPMS}
            nextPms={upcomingPms?.DueDate || ticket.machine?.NextPMS}
            upcomingPmsStatus={upcomingPms?.Status}
            openTicketCount={openMachineTickets.length}
            recentTickets={machineTickets.slice(0, 3)}
            recentPreviousRecords={machinePreviousRecords.slice(0, 3)}
          />
        </aside>
      </div>
    </div>
  );
}

function MachineDetails({
  machineName,
  serialNumber,
  contractType,
  warrantyExpiry,
  lastPms,
  nextPms,
  upcomingPmsStatus,
  openTicketCount,
  recentTickets,
  recentPreviousRecords,
}: {
  machineName: string;
  serialNumber?: string;
  contractType?: string;
  warrantyExpiry?: string;
  lastPms?: string;
  nextPms?: string;
  upcomingPmsStatus?: string;
  openTicketCount: number;
  recentTickets: { TicketID: string; TicketTitle: string; TicketStatus: string; TicketDate: string; Date?: string }[];
  recentPreviousRecords: PreviousRecord[];
}) {
  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle>Machine Details</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <div>
            <p className="text-sm font-medium text-fg">{machineName || "Machine not linked"}</p>
            <p className="mt-0.5 text-xs text-fg-3">Serial {serialNumber || "not set"}</p>
          </div>
          <dl className="grid grid-cols-2 gap-4">
            <Detail label="Contract">{contractType || "Not set"}</Detail>
            <Detail label="Warranty expiry">{formatDate(warrantyExpiry)}</Detail>
            <Detail label="Previous PMS">{formatDate(lastPms)}</Detail>
            <Detail label="Next PMS">{`${formatDate(nextPms)}${upcomingPmsStatus ? ` - ${upcomingPmsStatus}` : ""}`}</Detail>
          </dl>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>{openTicketCount} open tickets on this machine</CardTitle>
        </CardHeader>
        <CardContent>
          {recentTickets.length ? (
            <ul className="flex flex-col divide-y divide-line">
              {recentTickets.map((item) => (
                <li key={item.TicketID}>
                  <Link href={`/tickets/${item.TicketID}`} className="flex items-center justify-between gap-3 py-2.5 first:pt-0">
                    <span className="min-w-0">
                      <span className="block truncate text-sm text-fg">{item.TicketTitle}</span>
                      <span className="block text-xs text-fg-3">
                        {item.TicketStatus} - {formatDate(item.TicketDate || item.Date)}
                      </span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-fg-3">No previous ticket history for this machine.</p>
          )}
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Imported previous records</CardTitle>
        </CardHeader>
        <CardContent>
          {recentPreviousRecords.length ? (
            <ul className="flex flex-col divide-y divide-line">
              {recentPreviousRecords.map((item) => (
                <li key={`${item.ticket_id}-${item.date}-${item.title}`} className="py-2.5 first:pt-0">
                  <span className="block text-sm text-fg">
                    {formatDate(item.date)} - {item.title || item.tasks_classification || "Previous visit"}
                  </span>
                  <span className="mt-0.5 block text-xs text-fg-3">
                    {[item.ticket_id, item.assigned_to, item.assisted_by && item.assisted_by !== "N/A" ? `Assisted by ${item.assisted_by}` : ""]
                      .filter(Boolean)
                      .join(" - ")}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-fg-3">No imported previous records for this machine.</p>
          )}
        </CardContent>
      </Card>
    </>
  );
}
