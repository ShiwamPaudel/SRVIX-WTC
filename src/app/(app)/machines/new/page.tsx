import { MachineForm } from "@/components/machine-form";
import { dataService } from "@/lib/turso/service";

export default async function NewMachinePage() {
  const [customers, deviceModels] = await Promise.all([dataService.customers(), dataService.deviceModels()]);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-medium tracking-tight text-fg">New machine</h1>
        <p className="text-sm text-fg-3">
          Add an installed machine and generate PMS rows from warranty and service frequency.
        </p>
      </div>
      <MachineForm customers={customers} deviceModels={deviceModels} />
    </div>
  );
}
