import Link from "next/link";
import { notFound } from "next/navigation";
import { ImageIcon, RotateCcw, Ticket, Wrench } from "lucide-react";
import { auth } from "@/auth";
import { BackButton } from "@/components/back-button";
import { Detail, StatusDot } from "@/components/page";
import { ContractBadge, StatusBadge } from "@/components/status-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { contractLifecycleStatus } from "@/lib/coverage";
import { previousRecordsForMachine } from "@/lib/previous-records";
import { formatDate, formatDateTime } from "@/lib/utils";
import { isAdmin } from "@/lib/permissions";
import { SERVICE_CENTER_REPAIRED_STATUS, SERVICE_CENTER_STATUS, isOpenServiceCenterMovement } from "@/lib/service-center";
import { returnMachineToServiceCenter } from "@/lib/service-center-actions";
import { ServiceCenterTaskForm } from "@/components/service-center-task-form";
import { dataService } from "@/lib/turso/service";
import type { Machine } from "@/types/service";

function MachinePhoto({ machine }: { machine: Machine }) {
  if (machine.ImageURL) {
    return <img src={machine.ImageURL} alt={machine.Model || "Machine"} className="h-full w-full object-cover" />;
  }

  return (
    <div className="grid h-full min-h-56 place-items-center bg-raised text-fg-3">
      <div className="text-center">
        <ImageIcon className="mx-auto size-10" />
        <p className="mt-2 text-sm font-medium">No machine photo</p>
      </div>
    </div>
  );
}

export default async function MachineDetailPage({ params }: { params: Promise<{ machineId: string }> }) {
  const { machineId } = await params;
  const [session, machines, customers, tickets, pmsSchedule, contracts, previousRecords, movements, serviceCenterTasks] = await Promise.all([
    auth(),
    dataService.machines(),
    dataService.customers(),
    dataService.tickets(),
    dataService.pmsSchedule(),
    dataService.contracts(),
    dataService.previousRecords(),
    dataService.serviceCenterMovements(),
    dataService.serviceCenterTasks(),
  ]);
  const machine = machines.find((item) => item.MachineID === machineId || item.InstallationID === machineId);
  if (!machine) notFound();

  const customerById = new Map(customers.map((item) => [item.CustomerID, item]));
  const customer = customerById.get(machine.CustomerID);
  const machineTickets = tickets
    .filter((ticket) => ticket.MachineID === machine.MachineID || ticket.InstallationID === machine.InstallationID)
    .sort((a, b) => (b.TicketDate || b.Date || "").localeCompare(a.TicketDate || a.Date || ""));
  const machinePms = pmsSchedule
    .filter((pms) => pms.MachineID === machine.MachineID || pms.MachineID === machine.InstallationID)
    .sort((a, b) => a.DueDate.localeCompare(b.DueDate));
  const machineContracts = contracts
    .filter((contract) => contract.InstallationID === machine.InstallationID)
    .sort((a, b) => b.ContractEnd.localeCompare(a.ContractEnd));
  const machinePreviousRecords = previousRecordsForMachine(previousRecords, machine, customer);
  const userIsAdmin = isAdmin(session?.user.role);
  const installationId = machine.InstallationID || machine.MachineID;
  const openMovement = movements
    .filter((movement) => movement.InstallationID === installationId && isOpenServiceCenterMovement(movement))
    .sort((a, b) => b.ReceivedAt.localeCompare(a.ReceivedAt))[0];
  const movementTasks = openMovement
    ? serviceCenterTasks
        .filter((task) => task.MovementID === openMovement.MovementID)
        .sort((a, b) => (b.ClosedAt || b.CreatedAt).localeCompare(a.ClosedAt || a.CreatedAt))
    : [];
  const canAddServiceCenterTask = Boolean(session?.user.engineerId && openMovement);

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <p className="text-sm text-fg-3">{customer?.HospitalName || machine.NameOfCustomer || "Customer not linked"}</p>
          <h1 className="mt-1 text-2xl font-medium text-fg">
            {[machine.Brand, machine.Model].filter(Boolean).join(" ") || machine.DeviceName || "Machine"}
          </h1>
          <p className="mt-1 text-sm text-fg-3">{[machine.SerialNumber, machine.Department].filter(Boolean).join(" - ")}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <BackButton fallback="/machines" />
          {userIsAdmin ? (
            <>
              {machine.Status === SERVICE_CENTER_STATUS ? (
                <Button asChild variant="secondary">
                  <Link href="/service-center">
                    <Wrench className="size-4" />
                    Service Center
                  </Link>
                </Button>
              ) : (
                <form action={returnMachineToServiceCenter}>
                  <input type="hidden" name="installationId" value={machine.InstallationID || machine.MachineID} />
                  <Button variant="secondary">
                    <RotateCcw className="size-4" />
                    Return to Service Center
                  </Button>
                </form>
              )}
              <Button asChild>
                <Link href={`/tickets/new?machineId=${encodeURIComponent(machine.MachineID)}`}>
                  <Ticket className="size-4" />
                  New Ticket
                </Link>
              </Button>
            </>
          ) : null}
        </div>
      </div>

      <div className="grid gap-4 xl:grid-cols-[360px_1fr]">
        <Card className="overflow-hidden">
          <div className="aspect-[4/3]">
            <MachinePhoto machine={machine} />
          </div>
          <CardContent className="pt-5">
            <dl className="grid grid-cols-2 gap-4">
              <Detail label="Installation date">{formatDate(machine.InstallationDate)}</Detail>
              <Detail label="Warranty expiry">{formatDate(machine.WarrantyExpiry)}</Detail>
              <Detail label="Current contract">
                {machine.ContractType ? <ContractBadge contract={machine.ContractType} /> : <StatusDot tone="grey">Not set</StatusDot>}
              </Detail>
            </dl>
          </CardContent>
        </Card>

        <div className="grid grid-cols-2 content-start gap-3 xl:grid-cols-4">
          <Metric title="Tickets" value={machineTickets.length} />
          <Metric title="Previous records" value={machinePreviousRecords.length} />
          <Metric title="PMS records" value={machinePms.length} />
          <Metric title="Contracts" value={machineContracts.length} />
        </div>
      </div>

      {openMovement ? (
        <Card>
          <CardHeader className="gap-3 sm:flex sm:flex-row sm:items-start sm:justify-between">
            <div>
              <CardTitle>Service Center</CardTitle>
              <p className="mt-1 text-sm text-fg-3">
                Received {formatDateTime(openMovement.ReceivedAt)} from {openMovement.FromCustomerName || machine.NameOfCustomer || "customer not linked"}
                {openMovement.FromDepartment ? ` - ${openMovement.FromDepartment}` : ""}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <StatusDot tone={openMovement.Status === SERVICE_CENTER_REPAIRED_STATUS ? "green" : "amber"}>{openMovement.Status || SERVICE_CENTER_STATUS}</StatusDot>
              <Button asChild variant="secondary" size="sm">
                <Link href="/service-center">
                  <Wrench className="size-4" />
                  Service Center
                </Link>
              </Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            {canAddServiceCenterTask ? (
              <ServiceCenterTaskForm movementId={openMovement.MovementID} installationId={openMovement.InstallationID} />
            ) : null}
            {movementTasks.map((task) => (
              <div key={task.TaskID} className="grid gap-1 border-t border-line pt-3 first:border-t-0 first:pt-0 md:grid-cols-[1fr_170px_110px] md:items-center md:gap-3">
                <div className="min-w-0">
                  <p className="text-sm text-fg">{task.Title}</p>
                  <p className="text-xs text-fg-3">{task.ClosedRemarks || task.Remarks || "No notes"}</p>
                </div>
                <p className="text-sm text-fg-2">{task.EngineerName || task.EngineerID}</p>
                <div className="md:text-right">
                  <StatusDot tone={task.Status === "Closed" ? "green" : "amber"}>{task.Status}</StatusDot>
                </div>
              </div>
            ))}
            {!movementTasks.length ? (
              <p className="text-sm text-fg-3">No service center tasks logged for this machine yet.</p>
            ) : null}
          </CardContent>
        </Card>
      ) : null}

      <Card>
        <CardHeader><CardTitle>Ticket History</CardTitle></CardHeader>
        <CardContent className="flex flex-col divide-y divide-line">
          {machineTickets.map((ticket) => {
            const className = "grid gap-1 py-2.5 first:pt-0 last:pb-0 md:grid-cols-[1fr_140px_120px] md:items-center md:gap-3";
            const content = (
              <>
              <div className="min-w-0">
                <p className="truncate text-sm text-fg">{ticket.TicketTitle}</p>
                <p className="text-xs text-fg-3">{ticket.ServiceType}</p>
              </div>
              <p className="text-sm tabular text-fg-2">{formatDate(ticket.TicketDate || ticket.Date)}</p>
              <div className="md:text-right"><StatusBadge status={ticket.TicketStatus} /></div>
              </>
            );

            return (
              <Link key={ticket.TicketID} href={`/tickets/${ticket.TicketID}`} className={`${className} transition-colors hover:text-fg`}>
                {content}
              </Link>
            );
          })}
          {!machineTickets.length ? <p className="text-sm text-fg-3">No tickets found for this machine.</p> : null}
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>Previous Records</CardTitle></CardHeader>
        <CardContent className="flex flex-col divide-y divide-line">
          {machinePreviousRecords.map((record) => (
            <div key={`${record.ticket_id}-${record.date}-${record.title}`} className="py-3 first:pt-0 last:pb-0">
              <div className="flex flex-col gap-2 md:flex-row md:items-start md:justify-between">
                <div>
                  <p className="text-sm text-fg">
                    {formatDate(record.date)} - {record.title || record.tasks_classification || "Previous visit"} - {record.ticket_id}
                  </p>
                  <p className="mt-0.5 text-xs text-fg-3">
                    {[record.tasks_classification, record.device].filter(Boolean).join(" - ")}
                  </p>
                </div>
                <p className="text-xs text-fg-2 md:text-right">
                  {[record.assigned_to, record.assisted_by && record.assisted_by !== "N/A" ? `Assisted by ${record.assisted_by}` : ""]
                    .filter(Boolean)
                    .join(" - ")}
                </p>
              </div>
              {record.description ? <p className="mt-2 text-sm leading-6 text-fg-2">{record.description}</p> : null}
            </div>
          ))}
          {!machinePreviousRecords.length ? <p className="text-sm text-fg-3">No previous records found for this machine.</p> : null}
        </CardContent>
      </Card>

      <div className="grid gap-4 xl:grid-cols-2">
        <Card>
          <CardHeader><CardTitle>PMS History</CardTitle></CardHeader>
          <CardContent className="flex max-h-[32rem] flex-col divide-y divide-line overflow-y-auto">
            {machinePms.map((pms, index) => (
              <div key={pms.PMSID} className="grid gap-1 py-2.5 first:pt-0 last:pb-0 md:grid-cols-[1fr_130px_100px] md:items-center md:gap-3">
                <div className="min-w-0">
                  <p className="text-sm text-fg">PMS No. {pms.PMSNumber || index + 1}</p>
                  <p className="text-xs text-fg-3">{pms.Remarks || "Scheduled PMS"}</p>
                </div>
                <p className="text-sm tabular text-fg-2">{formatDate(pms.DueDate)}</p>
                <div className="md:text-right">
                  <StatusDot tone={pms.Status === "Completed" ? "green" : "amber"}>{pms.Status === "Completed" ? "Done" : pms.Status}</StatusDot>
                </div>
              </div>
            ))}
            {!machinePms.length ? <p className="text-sm text-fg-3">No PMS history found.</p> : null}
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Contract History</CardTitle></CardHeader>
          <CardContent className="flex flex-col divide-y divide-line">
            {machineContracts.map((contract) => {
              const status = contractLifecycleStatus(contract);

              return (
                <div key={contract.ContractID} className="py-2.5 first:pt-0 last:pb-0">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm text-fg">{contract.ContractType}</p>
                      <p className="text-xs text-fg-3">{contract.Remarks || "No remarks"}</p>
                    </div>
                    <StatusDot tone={status === "Active" ? "green" : "grey"}>{status}</StatusDot>
                  </div>
                  <p className="mt-1 text-sm tabular text-fg-2">
                    {formatDate(contract.ContractStart)} to {formatDate(contract.ContractEnd)}
                  </p>
                </div>
              );
            })}
            {!machineContracts.length ? <p className="text-sm text-fg-3">No contract history found.</p> : null}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function Metric({ title, value }: { title: string; value: number }) {
  return (
    <div className="rounded-xl border border-line bg-surface p-4 sm:p-5">
      <p className="text-sm text-fg-3">{title}</p>
      <p className="mt-2 text-[28px] font-medium leading-none tabular text-fg">{value}</p>
    </div>
  );
}
