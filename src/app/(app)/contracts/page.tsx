import Link from "next/link";
import { redirect } from "next/navigation";
import { FilePlus2 } from "lucide-react";
import { auth } from "@/auth";
import { PageHeader, StatusDot } from "@/components/page";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { compareDateValues } from "@/lib/coverage";
import { isAdmin } from "@/lib/permissions";
import { formatDate } from "@/lib/utils";
import { dataService } from "@/lib/turso/service";
import type { Machine } from "@/types/service";

type ContractMachine = {
  machine: Machine;
  customerName: string;
  expiryDate: Date;
  expiryLabel: string;
  source: "Warranty" | "Contract";
  contractType: string;
};

function parseDate(value?: string) {
  if (!value) return null;
  const date = new Date(`${value}T00:00:00`);
  return Number.isNaN(date.getTime()) ? null : date;
}

function daysUntil(date: Date, today: Date) {
  const start = new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime();
  const end = new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
  return Math.round((end - start) / 86400000);
}

export default async function ContractsPage() {
  const session = await auth();
  if (!isAdmin(session?.user.role)) redirect("/dashboard");

  const [machines, customers, contracts] = await Promise.all([
    dataService.machines(),
    dataService.customers(),
    dataService.contracts(),
  ]);
  const customerById = new Map(customers.map((customer) => [customer.CustomerID, customer]));
  const contractsByInstallation = contracts.reduce<Map<string, typeof contracts>>((grouped, contract) => {
    const group = grouped.get(contract.InstallationID) ?? [];
    group.push(contract);
    grouped.set(contract.InstallationID, group);
    return grouped;
  }, new Map());
  const today = new Date();

  const rows = machines
    .map<ContractMachine | null>((machine) => {
      const customer = customerById.get(machine.CustomerID);
      const machineContracts = (contractsByInstallation.get(machine.InstallationID ?? "") ?? [])
        .sort((a, b) => compareDateValues(b.ContractEnd, a.ContractEnd));
      const latestContract = machineContracts[0];
      const expiryValue = latestContract?.ContractEnd || machine.WarrantyExpiry;
      const expiryDate = parseDate(expiryValue);

      if (!expiryDate) return null;

      return {
        machine,
        customerName: customer?.HospitalName || customer?.NameOfCustomer || machine.NameOfCustomer || "Customer not linked",
        expiryDate,
        expiryLabel: expiryValue,
        source: latestContract ? "Contract" : "Warranty",
        contractType: latestContract?.ContractType || "Warranty",
      };
    })
    .filter((row): row is ContractMachine => row != null)
    .sort((a, b) => a.expiryDate.getTime() - b.expiryDate.getTime());

  const expired = rows.filter((row) => compareDateValues(row.expiryLabel, today) < 0);
  const expiringSoon = rows.filter((row) => {
    const days = daysUntil(row.expiryDate, today);
    return days >= 0 && days <= 30;
  });
  const active = rows.filter((row) => compareDateValues(row.expiryLabel, today) >= 0 && !expiringSoon.includes(row));

  return (
    <div className="flex flex-col gap-5">
      <PageHeader title="Contracts" description="Track machines whose warranty or contract has expired, or will expire in the next 30 days." actions={
<>
<Button asChild>
<Link href="/contracts/new">
<FilePlus2 className="size-4" />
Create Renewal
</Link>
</Button>
</>
} />

      <div className="grid grid-cols-3 gap-3">
        <Metric title="Expired" value={expired.length} tone="rose" />
        <Metric title="Expiring 30 days" value={expiringSoon.length} tone="amber" />
        <Metric title="Active coverage" value={active.length} tone="green" />
      </div>

      <ContractList title="Machines Expiring This Month" rows={expiringSoon} empty="No machines expire in the next 30 days." tone="amber" />
      <ContractList title="Expired Machines" rows={expired} empty="No expired machines found." tone="rose" />
      <ContractList title="Active Coverage" rows={active.slice(0, 12)} empty="No active coverage records found." tone="green" />
    </div>
  );
}

function ContractList({
  title,
  rows,
  empty,
  tone,
}: {
  title: string;
  rows: ContractMachine[];
  empty: string;
  tone: "amber" | "rose" | "green";
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col divide-y divide-line">
        {rows.map((row) => (
          <div key={row.machine.MachineID} className="grid gap-1 py-2.5 first:pt-0 last:pb-0 md:grid-cols-[1fr_180px_160px] md:items-center md:gap-3">
            <div className="min-w-0">
              <p className="truncate text-sm text-fg">{row.customerName}</p>
              <p className="truncate text-xs text-fg-3">
                {[row.machine.Model, row.machine.SerialNumber, row.machine.Department].filter(Boolean).join(" - ")}
              </p>
            </div>
            <div>
              <p className="text-xs text-fg-3">Expired / Expires</p>
              <p className="text-sm tabular text-fg-2">{formatDate(row.expiryLabel)}</p>
            </div>
            <div className="flex justify-start md:justify-end">
              <StatusDot tone={tone === "rose" ? "red" : tone}>{row.contractType}</StatusDot>
            </div>
          </div>
        ))}
        {!rows.length ? <p className="text-sm text-fg-3">{empty}</p> : null}
      </CardContent>
    </Card>
  );
}

function Metric({ title, value, tone }: { title: string; value: number; tone: "amber" | "green" | "rose" }) {
  return (
    <div className="rounded-xl border border-line bg-surface p-4 sm:p-5">
      <StatusDot tone={tone === "rose" ? "red" : tone} className="text-sm font-normal text-fg-3">
        {title}
      </StatusDot>
      <p className="mt-2 text-[28px] font-medium leading-none tabular text-fg">{value}</p>
    </div>
  );
}
