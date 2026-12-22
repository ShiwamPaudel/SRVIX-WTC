import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { PageHeader } from "@/components/page";
import { BackButton } from "@/components/back-button";
import { ContractRenewalForm } from "@/components/contract-renewal-form";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { isAdmin } from "@/lib/permissions";
import { dataService } from "@/lib/turso/service";

export default async function NewContractRenewalPage() {
  const session = await auth();
  if (!isAdmin(session?.user.role)) redirect("/dashboard");

  const [customers, machines] = await Promise.all([dataService.customers(), dataService.machines()]);

  return (
    <div className="space-y-5">
      <PageHeader title="Create Contract Renewal" description="Select the institution, choose a machine, and generate the renewed coverage with PMS dates." actions={<BackButton fallback="/contracts" />} />

      <Card>
        <CardHeader>
          <CardTitle>Renewal Details</CardTitle>
        </CardHeader>
        <CardContent>
          <ContractRenewalForm customers={customers} machines={machines} />
          <p className="mt-4 text-sm text-fg-3">
            RRC is handled as a contract type for a specific machine. Use remarks for reagent rental commitments, pricing notes, or supply terms.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
