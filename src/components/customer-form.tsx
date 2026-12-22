"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Save } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SelectNative } from "@/components/ui/select";
import type { Customer } from "@/types/service";

export function CustomerForm() {
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSubmitting) return;

    setIsSubmitting(true);
    const formData = new FormData(event.currentTarget);
    const payload = Object.fromEntries(formData.entries()) as Partial<Customer>;

    try {
      const response = await fetch("/api/customers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const data = (await response.json().catch(() => ({}))) as { error?: string };
        toast.error("Could not create customer", { description: data.error ?? "Please check the required fields." });
        setIsSubmitting(false);
        return;
      }

      toast.success("Customer created");
      router.push("/machines");
      router.refresh();
    } catch {
      toast.error("Could not create customer", { description: "Please check your connection and try again." });
      setIsSubmitting(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="grid gap-4 rounded-xl border border-line bg-surface p-5 lg:grid-cols-2">
      <label className="flex flex-col gap-1.5 lg:col-span-2">
        <span className="text-sm font-medium text-fg-2">Customer / institution name</span>
        <Input name="NameOfCustomer" required />
      </label>
      <label className="flex flex-col gap-1.5 lg:col-span-2">
        <span className="text-sm font-medium text-fg-2">Address</span>
        <Input name="Address" />
      </label>
      <label className="flex flex-col gap-1.5">
        <span className="text-sm font-medium text-fg-2">District</span>
        <Input name="District" />
      </label>
      <label className="flex flex-col gap-1.5">
        <span className="text-sm font-medium text-fg-2">Province</span>
        <Input name="Province" />
      </label>
      <label className="flex flex-col gap-1.5 lg:col-span-2">
        <span className="text-sm font-medium text-fg-2">Customer type</span>
        <SelectNative name="CustomerType" defaultValue="Hospital">
          <option>Hospital</option>
          <option>Laboratory</option>
          <option>Medical College</option>
          <option>Clinic</option>
          <option>Hotel</option>
          <option>Distributor</option>
          <option>Other</option>
        </SelectNative>
      </label>
      <div className="flex justify-end border-t border-line pt-4 lg:col-span-2">
        <Button disabled={isSubmitting}>
          <Save className="size-4" />
          {isSubmitting ? "Saving..." : "Save customer"}
        </Button>
      </div>
    </form>
  );
}
