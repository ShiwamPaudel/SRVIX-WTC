"use client";

import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { TicketTrendChart } from "@/components/ticket-trend-chart";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { Ticket, Engineer } from "@/types/service";

const dayMs = 24 * 60 * 60 * 1000;

function dateKey(value?: string) {
  if (!value) return "";
  const date = new Date(value.includes("T") ? value : `${value}T00:00:00`);
  if (Number.isNaN(date.getTime())) return "";
  return date.toISOString().slice(0, 10);
}

function shortDay(value: string) {
  return new Intl.DateTimeFormat("en", { month: "short", day: "numeric" }).format(new Date(`${value}T00:00:00`));
}

export function KPICharts({ tickets, engineers }: { tickets: Ticket[]; engineers: Engineer[] }) {
  const today = new Date();
  const trend = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(today.getTime() - (6 - index) * dayMs).toISOString().slice(0, 10);
    return {
      day: shortDay(date),
      opened: tickets.filter((ticket) => dateKey(ticket.TicketDate || ticket.Date) === date).length,
      closed: tickets.filter((ticket) => ticket.TicketStatus === "Closed" && dateKey(ticket.CompletionDate || ticket.LastUpdated) === date).length,
    };
  });

  const performance = engineers
    .map((engineer) => {
      const assigned = tickets.filter((ticket) => ticket.AssignedEngineer === engineer.EngineerID);
      return {
        name: engineer.EngineerName.split(" ")[0] || engineer.EngineerID,
        resolved: assigned.filter((ticket) => ticket.TicketStatus === "Closed").length,
        pending: assigned.filter((ticket) => ticket.TicketStatus !== "Closed").length,
      };
    })
    .filter((engineer) => engineer.resolved || engineer.pending)
    .slice(0, 8);

  return (
    <div className="grid gap-4 xl:grid-cols-2">
      <Card>
        <CardHeader className="flex-row items-center justify-between">
          <CardTitle>Ticket Trends</CardTitle>
          <ChartLegend items={[["Opened", "var(--chart-1)"], ["Closed", "var(--chart-2)"]]} />
        </CardHeader>
        <CardContent className="h-72">
          <TicketTrendChart data={trend} />
        </CardContent>
      </Card>
      <Card>
        <CardHeader className="flex-row items-center justify-between">
          <CardTitle>Engineer Performance</CardTitle>
          <ChartLegend items={[["Resolved", "var(--chart-2)"], ["Pending", "var(--warning)"]]} />
        </CardHeader>
        <CardContent className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            {/* Theme tokens from globals.css, so the chart follows light and dark mode. */}
            <BarChart data={performance} margin={{ top: 8, right: 8, bottom: 0, left: -20 }}>
              <CartesianGrid stroke="var(--line)" vertical={false} />
              <XAxis dataKey="name" tickLine={false} axisLine={false} tick={{ fill: "var(--fg-3)", fontSize: 12 }} />
              <YAxis allowDecimals={false} tickLine={false} axisLine={false} tick={{ fill: "var(--fg-3)", fontSize: 12 }} />
              <Tooltip
                cursor={{ fill: "var(--raised)" }}
                contentStyle={{ borderRadius: 10, border: "1px solid var(--line-strong)", background: "var(--surface)", color: "var(--fg)", fontSize: 12, boxShadow: "0 8px 24px rgb(0 0 0 / 0.12)" }}
                labelStyle={{ color: "var(--fg)" }}
              />
              <Bar dataKey="resolved" name="Resolved" fill="var(--chart-2)" radius={[4, 4, 0, 0]} maxBarSize={28} />
              <Bar dataKey="pending" name="Pending" fill="var(--warning)" radius={[4, 4, 0, 0]} maxBarSize={28} />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>
    </div>
  );
}

function ChartLegend({ items }: { items: [string, string][] }) {
  return (
    <div className="flex items-center gap-4 text-xs text-fg-3">
      {items.map(([label, color]) => (
        <span key={label} className="inline-flex items-center gap-1.5">
          <span className="h-0.5 w-3 rounded-full" style={{ background: color }} aria-hidden />
          {label}
        </span>
      ))}
    </div>
  );
}
