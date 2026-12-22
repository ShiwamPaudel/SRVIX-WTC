import { PageHeader } from "@/components/page";
import { MachineForm } from "@/components/machine-form";
import { dataService } from "@/lib/turso/service";

export default async function NewMachinePage() {
  const [customers, deviceModels] = await Promise.all([dataService.customers(), dataService.deviceModels()]);

  return (
    <div className="space-y-5">
      <PageHeader title="New machine" description="Add an installed machine and generate PMS rows from warranty and service frequency." />
      <MachineForm customers={customers} deviceModels={deviceModels} />
    </div>
  );
}
