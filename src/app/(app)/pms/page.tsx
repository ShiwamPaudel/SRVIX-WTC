import Link from "next/link";
import { redirect } from "next/navigation";
import { AlertTriangle, CalendarCheck, CalendarClock, CheckCircle2, Clock3, ExternalLink, X, Wrench } from "lucide-react";
import { auth } from "@/auth";
import { FilterField, FilterSummary, FilterToolbar, filterInputClass } from "@/components/filter-toolbar";
import { LiveFilterForm } from "@/components/live-filter-form";
import { StatusBadge } from "@/components/status-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { formatDate } from "@/lib/utils";
import { isAdmin } from "@/lib/permissions";
import { dataService } from "@/lib/turso/service";
import type { PMSSchedule, Ticket } from "@/types/service";

type PMSRow = PMSSchedule & {
  due: Date;
  machineName: string;
  machineModel: string;
  machineSerial: string;
  department: string;
  customerName: string;
  engineerName: string;
  pmsNumber: string;
  ticket?: Ticket;
  displayStatus: string;
  isCompleted: boolean;
};

function parseDate(value: string) {
  const date = new Date(`${value}T00:00:00`);
  return Number.isNaN(date.getTime()) ? new Date(0) : date;
}

function sameMonth(date: Date, reference: Date) {
  return date.getFullYear() === reference.getFullYear() && date.getMonth() === reference.getMonth();
}

function daysBetween(start: Date, end: Date) {
  const startDay = new Date(start.getFullYear(), start.getMonth(), start.getDate()).getTime();
  const endDay = new Date(end.getFullYear(), end.getMonth(), end.getDate()).getTime();
  return Math.round((endDay - startDay) / 86400000);
}

function dueTone(row: PMSRow, today: Date) {
  if (row.Status === "Completed") return "text-positive bg-positive/10";
  if (row.due < today) return "text-negative bg-negative/10";
  if (daysBetween(today, row.due) <= 7) return "text-warning bg-warning/10";
  return "text-brand bg-raised";
}

function dueLabel(row: PMSRow, today: Date) {
  const days = daysBetween(today, row.due);
  if (days < 0) return `Overdue by ${Math.abs(days)} days`;
  if (days === 0) return "Today";
  return `In ${days} days`;
}

export default async function PMSPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const session = await auth();
  if (!isAdmin(session?.user.role)) redirect("/dashboard");

  const params = await searchParams;
  const query = (params.q ?? "").trim().toLowerCase();
  const [pmsSchedule, machines, customers, engineers, tickets] = await Promise.all([
    dataService.pmsSchedule(),
    dataService.machines(),
    dataService.customers(),
    dataService.engineers(),
    dataService.tickets(),
  ]);
  const machineById = new Map(
    machines.flatMap((machine) =>
      [machine.MachineID, machine.InstallationID].filter(Boolean).map((id) => [id, machine] as const),
    ),
  );
  const customerById = new Map(customers.map((customer) => [customer.CustomerID, customer]));
  const engineerById = new Map(engineers.map((engineer) => [engineer.EngineerID, engineer]));
  const ticketById = new Map(tickets.map((ticket) => [ticket.TicketID, ticket]));
  const ticketByPmsId = new Map(tickets.filter((ticket) => ticket.PMSID).map((ticket) => [ticket.PMSID, ticket]));
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  const rows: PMSRow[] = pmsSchedule
    .map((pms) => {
      const machine = machineById.get(pms.MachineID);
      const customer = customerById.get(pms.CustomerID);
      const engineer = engineerById.get(pms.AssignedEngineer);
      const ticket = pms.TicketID ? ticketById.get(pms.TicketID) : ticketByPmsId.get(pms.PMSID);
      const isCompleted = pms.Status === "Completed" || ticket?.TicketStatus === "Closed";

      return {
        ...pms,
        due: parseDate(pms.DueDate),
        machineName: machine?.DeviceName ?? "Machine not linked",
        machineModel: machine?.Model ?? "",
        machineSerial: machine?.SerialNumber ?? "",
        department: machine?.Department ?? customer?.Department ?? "",
        customerName: customer?.HospitalName ?? "Customer not linked",
        engineerName: engineer?.EngineerName ?? "Unassigned",
        pmsNumber: pms.PMSNumber || "",
        ticket,
        isCompleted,
        displayStatus: isCompleted ? "Done" : pms.Status,
      };
    })
    .sort((a, b) => a.due.getTime() - b.due.getTime());

  const pmsCounters = new Map<string, number>();
  for (const row of rows) {
    const next = (pmsCounters.get(row.MachineID) ?? 0) + 1;
    pmsCounters.set(row.MachineID, next);
    if (!row.pmsNumber) row.pmsNumber = String(next);
  }
  const rowsByMachine = rows.reduce<Map<string, PMSRow[]>>((grouped, row) => {
    const group = grouped.get(row.MachineID) ?? [];
    group.push(row);
    grouped.set(row.MachineID, group);
    return grouped;
  }, new Map());
  const filteredRows = query
    ? rows.filter((row) =>
        [
          row.customerName,
          row.machineName,
          row.machineModel,
          row.machineSerial,
          row.department,
          row.PMSID,
          row.pmsNumber,
        ]
          .join(" ")
          .toLowerCase()
          .includes(query),
      )
    : rows;
  const filteredRowKeys = new Set(filteredRows.map((row) => row.PMSID));

  const activeRows = filteredRows.filter((row) => !row.isCompleted);
  const overdue = activeRows.filter((row) => row.due < today);
  const thisMonth = activeRows.filter((row) => sameMonth(row.due, today));
  const upcoming = activeRows.filter((row) => row.due >= today).slice(0, 8);
  const completedThisMonth = filteredRows.filter((row) => row.isCompleted && sameMonth(row.due, today));

  const plans = machines
    .map((machine) => {
      const machineRows = (rowsByMachine.get(machine.MachineID) ?? rowsByMachine.get(machine.InstallationID ?? "") ?? []).filter((row) =>
        filteredRowKeys.has(row.PMSID),
      );
      const nextRows = machineRows.filter((row) => !row.isCompleted && row.due >= today);
      const customer = customerById.get(machine.CustomerID);

      return {
        machine,
        customerName: customer?.HospitalName ?? "Customer not linked",
        department: machine.Department ?? customer?.Department ?? "",
        next: nextRows[0],
        monthRows: machineRows.filter((row) => sameMonth(row.due, today)),
        totalPending: machineRows.filter((row) => !row.isCompleted).length,
      };
    })
    .filter((plan) => plan.next || plan.monthRows.length)
    .sort((a, b) => {
      if (!a.next) return 1;
      if (!b.next) return -1;
      return a.next.due.getTime() - b.next.due.getTime();
    });

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-medium tracking-tight text-fg">PMS</h1>
        <p className="text-sm text-fg-3">
          Never Miss a PMS - Track them with Tickets.
        </p>
      </div>

      <LiveFilterForm>
        <FilterToolbar
          summary={
            <>
              <FilterSummary>{filteredRows.length} of {rows.length} PMS rows</FilterSummary>
              {query ? <FilterSummary>1 active</FilterSummary> : null}
            </>
          }
          actions={
            <Button asChild variant="ghost">
              <Link href="/pms">
                <X className="size-4" />
                Clear
              </Link>
            </Button>
          }
        >
          <FilterField label="Search" className="min-w-72 flex-1">
            <Input
              className={filterInputClass}
              name="q"
              placeholder="Customer, device, model, serial..."
              defaultValue={params.q ?? ""}
            />
          </FilterField>
        </FilterToolbar>
      </LiveFilterForm>

      <div className="grid gap-3 md:grid-cols-4">
        <Metric title="This month" value={thisMonth.length} icon={CalendarCheck} />
        <Metric title="Upcoming" value={upcoming.length} icon={Clock3} />
        <Metric title="Overdue" value={overdue.length} icon={AlertTriangle} tone="rose" />
        <Metric title="Completed this month" value={completedThisMonth.length} icon={CheckCircle2} tone="green" />
      </div>

      <div className="grid gap-4 xl:grid-cols-[360px_1fr]">
        <Card>
          <CardHeader>
            <CardTitle>Due Alerts</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {[...overdue, ...upcoming].slice(0, 6).map((row) => (
              <div key={row.PMSID} className={`rounded-lg p-3 ${dueTone(row, today)}`}>
                <div className="flex items-center justify-between gap-3">
                  <CalendarClock className="size-5 shrink-0" />
                  <span className="text-sm font-medium">{formatDate(row.DueDate)}</span>
                </div>
                <p className="mt-2 text-sm font-medium">{row.customerName}</p>
                <p className="text-sm">{[row.machineName, row.machineModel, row.department].filter(Boolean).join(" - ")}</p>
              </div>
            ))}
            {![...overdue, ...upcoming].length ? (
              <p className="rounded-lg bg-raised p-3 text-sm text-fg-3">No pending PMS alerts.</p>
            ) : null}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>PMS This Month</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {thisMonth.map((row) => (
              <div key={row.PMSID} className="grid gap-3 rounded-lg border border-line p-3 lg:grid-cols-[160px_1fr_150px_150px] lg:items-center">
                <div>
                  <p className="text-xs font-medium uppercase text-brand">PMS No. {row.pmsNumber}</p>
                  <p className="text-sm font-medium text-fg">{formatDate(row.DueDate)}</p>
                  <p className="text-xs text-fg-3">{dueLabel(row, today)}</p>
                </div>
                <div>
                  <p className="font-medium text-fg">{row.customerName}</p>
                  <p className="text-sm text-fg-3">
                    {[row.machineName, row.machineModel, row.department].filter(Boolean).join(" - ")}
                  </p>
                </div>
                <div className="flex items-center justify-start md:justify-end">
                  <StatusBadge status={row.displayStatus} />
                </div>
                <div className="flex justify-start lg:justify-end">
                  <PMSTicketLink ticketId={row.ticket?.TicketID} />
                </div>
              </div>
            ))}
            {!thisMonth.length ? (
              <p className="rounded-lg bg-raised p-4 text-sm text-fg-3">No PMS visits scheduled this month.</p>
            ) : null}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Machine Maintenance Plans</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 xl:grid-cols-2">
          {plans.map((plan) => (
            <article key={plan.machine.MachineID} className="rounded-lg border border-line p-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <Wrench className="size-4 text-brand" />
                    <h2 className="font-medium text-fg">{plan.machine.DeviceName || "Unnamed machine"}</h2>
                  </div>
                  <p className="mt-1 text-sm text-fg-3">
                    {[plan.machine.Model, plan.machine.SerialNumber, plan.department].filter(Boolean).join(" - ")}
                  </p>
                  <p className="mt-1 text-sm font-medium text-fg-2">{plan.customerName}</p>
                </div>
                <Badge variant="blue">{plan.totalPending} pending</Badge>
              </div>

              <div className="mt-4 rounded-lg bg-raised p-3">
                <p className="text-xs font-medium uppercase text-fg-3">Next PMS</p>
                <p className="mt-1 text-sm font-medium text-fg">
                  {plan.next ? formatDate(plan.next.DueDate) : "No upcoming PMS"}
                </p>
              </div>

              {plan.monthRows.length ? (
                <div className="mt-3 flex flex-wrap gap-2">
                  {plan.monthRows.map((row) => (
                    <span key={row.PMSID} className="rounded-full bg-raised px-2.5 py-1 text-xs font-medium text-fg-2">
                      {formatDate(row.DueDate)}
                    </span>
                  ))}
                </div>
              ) : null}
            </article>
          ))}
          {!plans.length ? <p className="text-sm text-fg-3">No PMS plans found.</p> : null}
        </CardContent>
      </Card>

      <div className="grid gap-4 xl:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Completed PMS</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {filteredRows
              .filter((row) => row.isCompleted)
              .slice(-8)
              .reverse()
              .map((row) => (
                <div key={row.PMSID} className="flex flex-col gap-2 rounded-lg border border-line p-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="text-sm font-medium text-fg">
                      PMS No. {row.pmsNumber} - {row.customerName}
                    </p>
                    <p className="text-sm text-fg-3">
                      {[row.machineModel, row.machineSerial, row.department].filter(Boolean).join(" - ")}
                    </p>
                    <p className="text-xs text-fg-3">Completed {formatDate(row.CompletionDate || row.DueDate)}</p>
                  </div>
                  <PMSTicketLink ticketId={row.ticket?.TicketID} />
                </div>
              ))}
            {!filteredRows.some((row) => row.isCompleted) ? (
              <p className="rounded-lg bg-raised p-4 text-sm text-fg-3">No completed PMS records yet.</p>
            ) : null}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>All PMS Ledger</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {filteredRows.slice(0, 12).map((row) => (
              <div key={row.PMSID} className="flex flex-col gap-2 rounded-lg border border-line p-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-sm font-medium text-fg">
                    PMS No. {row.pmsNumber} - {formatDate(row.DueDate)}
                  </p>
                  <p className="text-sm text-fg-3">{[row.customerName, row.machineModel].filter(Boolean).join(" - ")}</p>
                </div>
                <div className="flex items-center gap-2">
                  <StatusBadge status={row.displayStatus} />
                  <PMSTicketLink ticketId={row.ticket?.TicketID} />
                </div>
              </div>
            ))}
            {!filteredRows.length ? <p className="rounded-lg bg-raised p-4 text-sm text-fg-3">No PMS records found.</p> : null}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function PMSTicketLink({ ticketId }: { ticketId?: string }) {
  if (!ticketId) return <span className="text-xs font-medium text-fg-3">Auto ticket pending</span>;

  return (
    <Button asChild size="sm" variant="secondary">
      <Link href={`/tickets/${ticketId}`}>
        <ExternalLink className="size-4" />
        Open Ticket
      </Link>
    </Button>
  );
}

function Metric({
  title,
  value,
  icon: Icon,
  tone = "blue",
}: {
  title: string;
  value: number;
  icon: typeof CalendarCheck;
  tone?: "blue" | "green" | "rose";
}) {
  const classes = {
    blue: "bg-raised text-brand",
    green: "bg-positive/10 text-positive",
    rose: "bg-negative/10 text-negative",
  };

  return (
    <div className="rounded-lg border border-line bg-surface p-4">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-fg-3">{title}</p>
        <span className={`grid size-9 place-items-center rounded-lg ${classes[tone]}`}>
          <Icon className="size-5" />
        </span>
      </div>
      <p className="mt-2 text-2xl font-medium text-fg">{value}</p>
    </div>
  );
}
