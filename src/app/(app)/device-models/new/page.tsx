import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { PageHeader } from "@/components/page";
import { DeviceModelForm } from "@/components/device-model-form";

export default async function NewDeviceModelPage() {
  const session = await auth();
  if (session?.user.role !== "Admin") redirect("/machines");

  return (
    <div className="space-y-5">
      <PageHeader title="New device model" description="Admin-only catalog entry used by installation and PMS automation." />
      <DeviceModelForm />
    </div>
  );
}
