import Link from "next/link";
import { Plus } from "lucide-react";
import { auth } from "@/auth";
import { DashboardCards } from "@/components/dashboard-cards";
import { DashboardInsights } from "@/components/dashboard-insights";
import { KPICharts } from "@/components/kpi-charts";
import { EmptyState, PageHeader } from "@/components/page";
import { TicketList } from "@/components/ticket-card";
import { Button } from "@/components/ui/button";
import { getDashboardMetrics, joinTicketsWithRelations } from "@/lib/data";
import { isAdmin } from "@/lib/permissions";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const session = await auth();
  const userIsAdmin = isAdmin(session?.user.role);
  const metrics = await getDashboardMetrics(session?.user.role, session?.user.engineerId);
  const tickets = joinTicketsWithRelations(metrics);
  const recentTickets = tickets.slice(0, 3);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Dashboard"
        actions={
          userIsAdmin ? (
            <Button asChild>
              <Link href="/tickets/new">
                <Plus className="size-4" />
                New ticket
              </Link>
            </Button>
          ) : null
        }
      />
      <DashboardCards
        open={metrics.open}
        closed={metrics.closed}
        pendingPms={metrics.pendingPms}
        activeEngineers={metrics.activeEngineers}
      />
      {userIsAdmin ? <KPICharts tickets={metrics.tickets} engineers={metrics.engineers} /> : null}
      {userIsAdmin ? (
        <DashboardInsights
          tickets={metrics.tickets}
          engineers={metrics.engineers}
          pmsSchedule={metrics.pmsSchedule}
          contracts={metrics.contracts}
        />
      ) : null}
      <section className="flex flex-col gap-3">
        <h2 className="text-[15px] font-medium text-fg">Recent Tickets</h2>
        {recentTickets.length ? <TicketList tickets={recentTickets} /> : <EmptyState title="No tickets yet" />}
      </section>
    </div>
  );
}
