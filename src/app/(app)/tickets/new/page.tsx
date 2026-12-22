import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { PageHeader } from "@/components/page";
import { TicketForm } from "@/components/ticket-form";
import { isAdmin } from "@/lib/permissions";
import { dataService } from "@/lib/turso/service";

export default async function NewTicketPage({
  searchParams,
}: {
  searchParams: Promise<{ machineId?: string }>;
}) {
  const session = await auth();
  if (!isAdmin(session?.user.role)) redirect("/tickets");
  const params = await searchParams;

  const [customers, machines, engineers] = await Promise.all([
    dataService.customers(),
    dataService.machines(),
    dataService.engineers(),
  ]);

  return (
    <div className="space-y-5">
      <PageHeader title="Create Ticket" description="Customer-linked machine filtering, contract autofill, GPS coordinates, and attachments." />
      <TicketForm customers={customers} machines={machines} engineers={engineers} initialMachineId={params.machineId} />
    </div>
  );
}
