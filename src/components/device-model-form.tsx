"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Save } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { DeviceModel } from "@/types/service";

export function DeviceModelForm() {
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSubmitting) return;

    setIsSubmitting(true);
    const formData = new FormData(event.currentTarget);
    const payload = Object.fromEntries(formData.entries()) as Partial<DeviceModel>;

    try {
      const response = await fetch("/api/device-models", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const data = (await response.json().catch(() => ({}))) as { error?: string };
        toast.error("Could not create model", { description: data.error ?? "Please check the required fields." });
        setIsSubmitting(false);
        return;
      }

      toast.success("Device model created");
      router.push("/machines/new");
      router.refresh();
    } catch {
      toast.error("Could not create model", { description: "Please check your connection and try again." });
      setIsSubmitting(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="grid gap-4 rounded-xl border border-line bg-surface p-5 lg:grid-cols-2">
      <label className="flex flex-col gap-1.5">
        <span className="text-sm font-medium text-fg-2">Brand name</span>
        <Input name="BrandName" required />
      </label>
      <label className="flex flex-col gap-1.5">
        <span className="text-sm font-medium text-fg-2">Model</span>
        <Input name="Model" required />
      </label>
      <label className="flex flex-col gap-1.5">
        <span className="text-sm font-medium text-fg-2">PMS frequency in days</span>
        <Input name="PMSFrequency" type="number" min="1" required />
      </label>
      <label className="flex flex-col gap-1.5">
        <span className="text-sm font-medium text-fg-2">Image URL</span>
        <Input name="ImageURL" placeholder="Optional public image URL" />
      </label>
      <div className="flex justify-end border-t border-line pt-4 lg:col-span-2">
        <Button disabled={isSubmitting}>
          <Save className="size-4" />
          {isSubmitting ? "Saving..." : "Save model"}
        </Button>
      </div>
    </form>
  );
}
