import { PageHeader } from "@/components/page";
import { CustomerForm } from "@/components/customer-form";

export default function NewCustomerPage() {
  return (
    <div className="space-y-5">
      <PageHeader title="New customer" description="Create the hospital or institution record used by tickets and machines." />
      <CustomerForm />
    </div>
  );
}
