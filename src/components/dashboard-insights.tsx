"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { compareDateValues, isContractActive } from "@/lib/coverage";
import type { ContractRecord, Engineer, PMSSchedule, Ticket } from "@/types/service";

const colors = ["var(--chart-1)", "var(--chart-2)", "var(--warning)", "var(--negative)", "var(--fg-3)", "var(--accent)"];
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
    <div className="grid gap-4 xl:grid-cols-4">
      <Card className="xl:col-span-2">
        <CardHeader>
          <CardTitle>Ticket Status</CardTitle>
        </CardHeader>
        <CardContent className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={statusData}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--line)" vertical={false} />
              <XAxis dataKey="name" tickLine={false} axisLine={false} />
              <YAxis allowDecimals={false} tickLine={false} axisLine={false} />
              <Tooltip />
              <Bar dataKey="value" radius={[4, 4, 0, 0]}>
                {statusData.map((_, index) => <Cell key={index} fill={colors[index]} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>
      <Card className="xl:col-span-2">
        <CardHeader>
          <CardTitle>Service Mix</CardTitle>
        </CardHeader>
        <CardContent className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie data={serviceData} dataKey="value" nameKey="name" innerRadius={58} outerRadius={92} paddingAngle={3}>
                {serviceData.map((_, index) => <Cell key={index} fill={colors[index % colors.length]} />)}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>
      <Card className="xl:col-span-2">
        <CardHeader>
          <CardTitle>PMS Readiness</CardTitle>
        </CardHeader>
        <CardContent className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={pmsData}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--line)" vertical={false} />
              <XAxis dataKey="name" tickLine={false} axisLine={false} />
              <YAxis allowDecimals={false} tickLine={false} axisLine={false} />
              <Tooltip />
              <Bar dataKey="value" fill="var(--chart-1)" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Open Ticket Aging</CardTitle>
        </CardHeader>
        <CardContent className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={agingData}>
              <XAxis dataKey="name" tickLine={false} axisLine={false} />
              <YAxis allowDecimals={false} tickLine={false} axisLine={false} />
              <Tooltip />
              <Bar dataKey="value" fill="var(--warning)" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Field Signal</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between rounded-lg bg-raised px-3 py-2">
            <span className="text-sm font-medium text-fg-2">Live in 2 hrs</span>
            <Badge variant="green">{liveEngineers}</Badge>
          </div>
          <div className="flex items-center justify-between rounded-lg bg-raised px-3 py-2">
            <span className="text-sm font-medium text-fg-2">No recent signal</span>
            <Badge variant="amber">{Math.max(engineers.length - liveEngineers, 0)}</Badge>
          </div>
          <div className="space-y-2">
            <p className="text-sm font-medium text-fg-2">Contracts ending soon</p>
            {contractWatch.map((contract) => (
              <div key={contract.ContractID} className="rounded-lg border border-line p-2">
                <p className="truncate text-sm font-medium text-fg">{contract.NameOfCustomer}</p>
                <p className="text-xs text-fg-3">{contract.ContractType} ends {contract.ContractEnd}</p>
              </div>
            ))}
            {!contractWatch.length ? <p className="text-sm text-fg-3">No active contract alerts.</p> : null}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
