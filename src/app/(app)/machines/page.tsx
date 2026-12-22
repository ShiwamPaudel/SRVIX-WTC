import Link from "next/link";
import { Building2, CalendarCheck, Cpu, ImageIcon, MapPin, Plus, X } from "lucide-react";
import { auth } from "@/auth";
import { FilterField, FilterSummary, FilterToolbar, filterInputClass } from "@/components/filter-toolbar";
import { LiveFilterForm } from "@/components/live-filter-form";
import { Badge } from "@/components/ui/badge";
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
      <img
        src={machine.ImageURL}
        alt={`${machine.DeviceName} ${machine.Model}`}
        className="h-full w-full object-cover"
      />
    );
  }

  return (
    <div className="grid h-full w-full place-items-center bg-raised text-fg-3">
      <div className="text-center">
        <ImageIcon className="mx-auto size-8" />
        <p className="mt-2 text-xs font-medium text-fg-3">No photo</p>
      </div>
    </div>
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
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-medium tracking-tight text-fg">Machines</h1>
          <p className="text-sm text-fg-3">
            Lookup installed equipment by institution, device, model, serial number, contract, and ticket history.
          </p>
        </div>
        {userIsAdmin ? (
          <div className="flex flex-wrap gap-2">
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
          </div>
        ) : null}
      </div>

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
          <FilterField label="Search" className="min-w-72 flex-1">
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

      <div className="space-y-5">
        {grouped.map(({ customer, machines }) => (
          <section key={customer.CustomerID} className="space-y-3">
            <div className="flex flex-col gap-2 border-b border-line pb-3 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <div className="flex items-center gap-2">
                  <Building2 className="size-5 text-brand" />
                  <h2 className="text-lg font-medium text-fg">{customer.HospitalName}</h2>
                </div>
                <p className="mt-1 text-sm text-fg-3">
                  {customer.Department ? `${customer.Department} - ` : ""}
                  {customer.Address || customer.District || customer.Phone}
                </p>
              </div>
              <Badge variant="blue">{machines.length} machines</Badge>
            </div>

            <div className="grid gap-4 xl:grid-cols-2">
              {machines.map((machine) => (
                <Link
                  key={machine.MachineID}
                  href={`/machines/${machine.MachineID}`}
                  className="grid overflow-hidden rounded-lg border border-line bg-surface sm:grid-cols-[168px_1fr]"
                >
                  <div className="aspect-[4/3] sm:aspect-auto sm:min-h-full">
                    <MachinePhoto machine={machine} />
                  </div>
                  <div className="space-y-4 p-4">
                    <div>
                      <h3 className="text-base font-medium text-fg">
                        {machine.DeviceName || "Unnamed device"}
                      </h3>
                      <p className="text-sm text-fg-3">
                        {[machine.Brand, machine.Model, machine.SerialNumber].filter(Boolean).join(" - ")}
                      </p>
                    </div>

                    <div className="grid gap-2 text-sm sm:grid-cols-2">
                      <div className="flex items-start gap-2">
                        <MapPin className="mt-0.5 size-4 text-fg-3" />
                        <div>
                          <p className="font-medium text-fg-2">{machine.customerName}</p>
                          <p className="text-fg-3">
                            {[machine.Department, machine.customerAddress || machine.customerDistrict || "Location not set"]
                              .filter(Boolean)
                              .join(" - ")}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-start gap-2">
                        <CalendarCheck className="mt-0.5 size-4 text-fg-3" />
                        <div>
                          <p className="font-medium text-fg-2">Next PMS {machine.NextPMS || "not set"}</p>
                          <p className="text-fg-3">Last PMS {machine.LastPMS || "not set"}</p>
                        </div>
                      </div>
                    </div>

                    <div className="grid gap-2 rounded-lg bg-raised p-3 text-sm sm:grid-cols-3">
                      <div>
                        <p className="text-fg-3">Contract</p>
                        <p className="font-medium text-fg">{machine.ContractType || "Not set"}</p>
                      </div>
                      <div>
                        <p className="text-fg-3">Warranty</p>
                        <p className="font-medium text-fg">{machine.WarrantyExpiry || "Not set"}</p>
                      </div>
                      <div>
                        <p className="text-fg-3">Tickets</p>
                        <p className="font-medium text-fg">
                          {machine.openTickets.length} open / {machine.ticketCount} total
                        </p>
                      </div>
                    </div>

                    {machine.openTickets.length ? (
                      <div className="space-y-2">
                        <p className="text-xs font-medium uppercase text-fg-3">Pending ticket context</p>
                        {machine.openTickets.slice(0, 2).map((ticket) => (
                          <Link
                            key={ticket.TicketID}
                            href={`/tickets/${ticket.TicketID}`}
                            className="flex items-center justify-between gap-3 rounded-lg border border-line px-3 py-2 text-sm transition hover:border-line-strong hover:bg-raised"
                          >
                            <span className="font-medium text-fg">{ticket.TicketTitle}</span>
                            <Badge variant="amber">{ticket.TicketStatus}</Badge>
                          </Link>
                        ))}
                      </div>
                    ) : null}
                  </div>
                </Link>
              ))}
            </div>
          </section>
        ))}

        {!filtered.length ? (
          <div className="rounded-lg border border-line bg-surface p-8 text-center">
            <Cpu className="mx-auto size-10 text-fg-3" />
            <h2 className="mt-3 text-lg font-medium text-fg">No equipment matched</h2>
            <p className="mt-1 text-sm text-fg-3">Try another institution, device name, model, or serial number.</p>
          </div>
        ) : null}
      </div>
    </div>
  );
}
