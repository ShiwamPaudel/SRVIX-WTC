import Link from "next/link";
import { Building2, Cpu, ImageIcon, Plus, X } from "lucide-react";
import { auth } from "@/auth";
import { FilterField, FilterSummary, FilterToolbar, filterInputClass } from "@/components/filter-toolbar";
import { LiveFilterForm } from "@/components/live-filter-form";
import { EmptyState, PageHeader, StatusDot } from "@/components/page";
import { ContractBadge } from "@/components/status-badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { isAdmin } from "@/lib/permissions";
import { dataService } from "@/lib/turso/service";
import type { Machine, Ticket as ServiceTicket } from "@/types/service";

type MachineWithContext = Machine & {
  customerName: string;
  customerAddress: string;
  customerDistrict: string;
  customerPhone: string;
  openTickets: ServiceTicket[];
  ticketCount: number;
};

function MachinePhoto({ machine }: { machine: Machine }) {
  if (machine.ImageURL) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={machine.ImageURL}
        alt={`${machine.DeviceName} ${machine.Model}`}
        className="size-10 shrink-0 rounded-lg border border-line bg-raised object-cover"
      />
    );
  }

  return (
    <span className="grid size-10 shrink-0 place-items-center rounded-lg border border-line bg-raised text-fg-3" title="No photo">
      <ImageIcon className="size-4" strokeWidth={1.75} />
    </span>
  );
}

export default async function MachinesPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const params = await searchParams;
  const session = await auth();
  const userIsAdmin = isAdmin(session?.user.role);
  const query = (params.q ?? "").trim().toLowerCase();
  const [customers, machines, tickets] = await Promise.all([
    dataService.customers(),
    dataService.machines(),
    dataService.tickets(),
  ]);
  const customerById = new Map(customers.map((customer) => [customer.CustomerID, customer]));
  const ticketsByMachine = tickets.reduce<Map<string, ServiceTicket[]>>((grouped, ticket) => {
    const keys = new Set([ticket.MachineID, ticket.InstallationID].filter((key): key is string => Boolean(key)));
    for (const key of keys) {
      const group = grouped.get(key) ?? [];
      group.push(ticket);
      grouped.set(key, group);
    }
    return grouped;
  }, new Map());

  const rows: MachineWithContext[] = machines.map((machine) => {
    const customer = customerById.get(machine.CustomerID);
    const machineTickets = ticketsByMachine.get(machine.MachineID) ?? [];

    return {
      ...machine,
      customerName: customer?.HospitalName ?? "Customer not linked",
      customerAddress: customer?.Address ?? "",
      customerDistrict: customer?.District ?? "",
      customerPhone: customer?.Phone ?? "",
      openTickets: machineTickets.filter((ticket) => ticket.TicketStatus !== "Closed"),
      ticketCount: machineTickets.length,
    };
  });

  const filtered = rows.filter((machine) => {
    const searchText = [
      machine.MachineID,
      machine.CustomerID,
      machine.customerName,
      machine.customerAddress,
      machine.customerDistrict,
      machine.Department,
      machine.DeviceName,
      machine.Brand,
      machine.Model,
      machine.SerialNumber,
      machine.ContractType,
    ]
      .join(" ")
      .toLowerCase();

    const matchesQuery = query ? searchText.includes(query) : true;
    return matchesQuery;
  });

  const filteredByCustomer = filtered.reduce<Map<string, MachineWithContext[]>>((grouped, machine) => {
    const group = grouped.get(machine.CustomerID) ?? [];
    group.push(machine);
    grouped.set(machine.CustomerID, group);
    return grouped;
  }, new Map());
  const grouped = customers
    .map((customer) => ({
      customer,
      machines: filteredByCustomer.get(customer.CustomerID) ?? [],
    }))
    .filter((group) => group.machines.length);

  const activeFilterCount = [params.q].filter(Boolean).length;
  const customerSuggestions = Array.from(new Set(customers.map((customer) => customer.HospitalName).filter(Boolean))).sort();

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title="Machines"
        description="Lookup installed equipment by institution, device, model, serial number, contract, and ticket history."
        actions={
          userIsAdmin ? (
            <>
              <Button asChild variant="secondary">
                <Link href="/customers/new">
                  <Building2 className="size-4" />
                  New customer
                </Link>
              </Button>
              <Button asChild variant="secondary">
                <Link href="/device-models/new">
                  <Cpu className="size-4" />
                  New model
                </Link>
              </Button>
              <Button asChild>
                <Link href="/machines/new">
                  <Plus className="size-4" />
                  New installation
                </Link>
              </Button>
            </>
          ) : null
        }
      />

      <LiveFilterForm>
        <FilterToolbar
          summary={
            <>
              <FilterSummary>{filtered.length} of {rows.length} matched</FilterSummary>
              {activeFilterCount ? <FilterSummary>{activeFilterCount} active</FilterSummary> : null}
            </>
          }
          actions={
            <Button asChild variant="ghost">
              <Link href="/machines">
                <X className="size-4" />
                Clear
              </Link>
            </Button>
          }
        >
          <FilterField label="Search" className="sm:min-w-80 sm:flex-1">
            <Input
              className={filterInputClass}
              name="q"
              list="machine-customer-suggestions"
              placeholder="Institution, device, model, serial..."
              defaultValue={params.q ?? ""}
            />
            <datalist id="machine-customer-suggestions">
              {customerSuggestions.map((customerName) => (
                <option key={customerName} value={customerName} />
              ))}
            </datalist>
          </FilterField>
        </FilterToolbar>
      </LiveFilterForm>

      {grouped.map(({ customer, machines }) => (
        <section key={customer.CustomerID} className="flex flex-col gap-2">
          <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 px-1">
            <h2 className="text-[15px] font-medium text-fg">{customer.HospitalName}</h2>
            <p className="text-xs text-fg-3">
              {[
                `${customer.Department ? `${customer.Department} - ` : ""}${customer.Address || customer.District || customer.Phone || ""}`,
                `${machines.length} machines`,
              ]
                .filter(Boolean)
                .join(" · ")}
            </p>
          </div>
          <ul className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-surface">
            {machines.map((machine) => (
              <li key={machine.MachineID}>
                <Link
                  href={`/machines/${machine.MachineID}`}
                  className="grid gap-2 px-4 py-3.5 transition-colors duration-150 hover:bg-raised/60 md:grid-cols-[minmax(0,1fr)_170px_150px_140px] md:items-center md:gap-4 md:px-5"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <MachinePhoto machine={machine} />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-fg">{machine.DeviceName || "Unnamed device"}</p>
                      <p className="truncate text-xs text-fg-3">
                        {[machine.Brand, machine.Model, machine.SerialNumber].filter(Boolean).join(" - ")}
                      </p>
                      <p className="truncate text-xs text-fg-3">
                        {[machine.Department, machine.customerAddress || machine.customerDistrict || "Location not set"].filter(Boolean).join(" - ")}
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 md:contents">
                    <span className="flex flex-col gap-0.5">
                      {machine.ContractType ? <ContractBadge contract={machine.ContractType} /> : <StatusDot tone="grey">Not set</StatusDot>}
                      <span className="text-xs text-fg-3">Warranty {machine.WarrantyExpiry || "Not set"}</span>
                    </span>
                    <span className="flex flex-col gap-0.5 text-xs text-fg-3 md:text-sm">
                      <span className="md:text-fg-2">Next PMS {machine.NextPMS || "not set"}</span>
                      <span className="text-xs text-fg-3">Last PMS {machine.LastPMS || "not set"}</span>
                    </span>
                    <span className="md:text-right">
                      <StatusDot tone={machine.openTickets.length ? "amber" : "grey"}>
                        {machine.openTickets.length} open / {machine.ticketCount} total
                      </StatusDot>
                    </span>
                  </div>
                </Link>
                {machine.openTickets.length ? (
                  <div className="flex flex-col gap-1 px-4 pb-3 md:pl-[4.25rem] md:pr-5">
                    <p className="text-xs text-fg-3">Pending ticket context</p>
                    {machine.openTickets.slice(0, 2).map((ticket) => (
                      <Link
                        key={ticket.TicketID}
                        href={`/tickets/${ticket.TicketID}`}
                        className="flex items-center justify-between gap-3 rounded-lg border border-line px-3 py-2 text-sm transition-colors hover:border-line-strong hover:bg-raised"
                      >
                        <span className="truncate text-fg">{ticket.TicketTitle}</span>
                        <StatusDot tone="amber">{ticket.TicketStatus}</StatusDot>
                      </Link>
                    ))}
                  </div>
                ) : null}
              </li>
            ))}
          </ul>
        </section>
      ))}

      {!filtered.length ? (
        <EmptyState title="No equipment matched">Try another institution, device name, model, or serial number.</EmptyState>
      ) : null}
    </div>
  );
}
