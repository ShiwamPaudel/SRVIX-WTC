"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { compareDateValues, isContractActive } from "@/lib/coverage";
import type { ContractRecord, Engineer, PMSSchedule, Ticket } from "@/types/service";

const dayMs = 24 * 60 * 60 * 1000;

function parseDate(value?: string) {
  if (!value) return undefined;
  const date = new Date(value.includes("T") ? value : `${value}T00:00:00`);
  return Number.isNaN(date.getTime()) ? undefined : date;
}

function countBy<T extends string>(items: T[], order: T[]) {
  return order.map((name) => ({ name, value: items.filter((item) => item === name).length })).filter((item) => item.value > 0);
}

export function DashboardInsights({
  tickets,
  engineers,
  pmsSchedule,
  contracts,
}: {
  tickets: Ticket[];
  engineers: Engineer[];
  pmsSchedule: PMSSchedule[];
  contracts: ContractRecord[];
}) {
  const now = new Date();
  const openTickets = tickets.filter((ticket) => ticket.TicketStatus !== "Closed");
  const statusData = countBy(
    tickets.map((ticket) => ticket.TicketStatus),
    ["Pending", "Closed"],
  );
  const serviceData = Object.entries(
    tickets.reduce<Record<string, number>>((record, ticket) => {
      record[ticket.ServiceType] = (record[ticket.ServiceType] ?? 0) + 1;
      return record;
    }, {}),
  )
    .map(([name, value]) => ({ name, value }))
    .sort((a, b) => b.value - a.value)
    .slice(0, 6);
  const pmsData = [
    {
      name: "Overdue",
      value: pmsSchedule.filter((pms) => pms.Status !== "Completed" && parseDate(pms.DueDate) && parseDate(pms.DueDate)! < now).length,
    },
    {
      name: "Due 7 days",
      value: pmsSchedule.filter((pms) => {
        const due = parseDate(pms.DueDate);
        if (!due || pms.Status === "Completed") return false;
        const diff = due.getTime() - now.getTime();
        return diff >= 0 && diff <= 7 * dayMs;
      }).length,
    },
    { name: "Scheduled", value: pmsSchedule.filter((pms) => pms.Status === "Scheduled").length },
    { name: "Completed", value: pmsSchedule.filter((pms) => pms.Status === "Completed").length },
  ];
  const agingData = [
    { name: "0-2d", value: 0 },
    { name: "3-7d", value: 0 },
    { name: "8-14d", value: 0 },
    { name: "15d+", value: 0 },
  ];
  openTickets.forEach((ticket) => {
    const opened = parseDate(ticket.TicketDate || ticket.Date);
    if (!opened) return;
    const age = Math.floor((now.getTime() - opened.getTime()) / dayMs);
    if (age <= 2) agingData[0].value += 1;
    else if (age <= 7) agingData[1].value += 1;
    else if (age <= 14) agingData[2].value += 1;
    else agingData[3].value += 1;
  });
  const contractWatch = contracts
    .filter((contract) => isContractActive(contract, now))
    .sort((a, b) => compareDateValues(a.ContractEnd, b.ContractEnd))
    .slice(0, 5);
  const liveEngineers = engineers.filter((engineer) => {
    const updated = parseDate(engineer.LastLocationUpdate);
    return updated && now.getTime() - updated.getTime() <= 2 * 60 * 60 * 1000;
  }).length;

  return (
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
      <Card>
        <CardHeader>
          <CardTitle>Ticket Status</CardTitle>
        </CardHeader>
        <CardContent>
          <BarList items={statusData} empty="No tickets yet" />
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Service Mix</CardTitle>
        </CardHeader>
        <CardContent>
          <BarList items={serviceData} empty="No tickets yet" />
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>PMS Readiness</CardTitle>
        </CardHeader>
        <CardContent>
          <BarList items={pmsData} empty="No PMS scheduled" />
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Open Ticket Aging</CardTitle>
        </CardHeader>
        <CardContent>
          <BarList items={agingData} empty="No open tickets" />
        </CardContent>
      </Card>
      <Card className="md:col-span-2 xl:col-span-2">
        <CardHeader>
          <CardTitle>Field Signal</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-5 sm:grid-cols-[200px_1fr]">
          <dl className="flex flex-col gap-3">
            <div className="flex items-baseline justify-between gap-3">
              <dt className="text-sm text-fg-2">Live in 2 hrs</dt>
              <dd className="text-sm tabular text-positive">{liveEngineers}</dd>
            </div>
            <div className="flex items-baseline justify-between gap-3">
              <dt className="text-sm text-fg-2">No recent signal</dt>
              <dd className="text-sm tabular text-warning">{Math.max(engineers.length - liveEngineers, 0)}</dd>
            </div>
          </dl>
          <div>
            <p className="text-sm text-fg-2">Contracts ending soon</p>
            {contractWatch.length ? (
              <ul className="mt-2 flex flex-col divide-y divide-line">
                {contractWatch.map((contract) => (
                  <li key={contract.ContractID} className="flex items-baseline justify-between gap-3 py-2 first:pt-0">
                    <span className="min-w-0 truncate text-sm text-fg">{contract.NameOfCustomer}</span>
                    <span className="shrink-0 text-xs tabular text-fg-3">
                      {contract.ContractType} ends {contract.ContractEnd}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-2 text-sm text-fg-3">No active contract alerts.</p>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

/** Simple horizontal bars for small breakdowns. Bar length is relative to the largest value. */
export function BarList({ items, empty }: { items: { name: string; value: number }[]; empty: string }) {
  const max = Math.max(...items.map((item) => item.value), 1);
  if (!items.some((item) => item.value > 0)) return <p className="text-sm text-fg-3">{empty}</p>;

  return (
    <ul className="flex flex-col gap-3">
      {items.map((item) => (
        <li key={item.name}>
          <div className="flex items-baseline justify-between gap-3 text-sm">
            <span className="truncate text-fg-2">{item.name}</span>
            <span className="tabular text-fg">{item.value}</span>
          </div>
          <div className="mt-1.5 h-1 rounded-full bg-raised">
            <div className="h-1 rounded-full bg-brand/70" style={{ width: `${(item.value / max) * 100}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
}
