import { notFound, redirect } from "next/navigation";
import { auth } from "@/auth";
import { PageHeader } from "@/components/page";
import { BackButton } from "@/components/back-button";
import { TicketForm } from "@/components/ticket-form";
import { getTicket } from "@/lib/data";
import { isAdmin } from "@/lib/permissions";
import { dataService } from "@/lib/turso/service";

export default async function EditTicketPage({ params }: { params: Promise<{ ticketId: string }> }) {
  const { ticketId } = await params;
  const [session, ticket, customers, machines, engineers] = await Promise.all([
    auth(),
    getTicket(ticketId),
    dataService.customers(),
    dataService.machines(),
    dataService.engineers(),
  ]);
  if (!ticket) notFound();
  if (session?.user.role === "Engineer") {
    if (session.user.engineerId !== ticket.AssignedEngineer) notFound();
    redirect(`/tickets/${ticket.TicketID}`);
  }

  return (
    <div className="space-y-5">
      <PageHeader title="Edit Ticket" description={<>{ticket.TicketTitle}</>} actions={<BackButton fallback={`/tickets/${ticket.TicketID}`} />} />
      <TicketForm customers={customers} machines={machines} engineers={engineers} ticket={ticket} canAssign={isAdmin(session?.user.role)} />
    </div>
  );
}
