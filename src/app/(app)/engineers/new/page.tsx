import { PageHeader } from "@/components/page";
import { EngineerAccountForm } from "@/components/engineer-account-form";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function NewEngineerPage() {
  return (
    <div className="space-y-5">
      <PageHeader title="Create Engineer Account" description="Create the field engineer profile and login access in one step." />
      <Card>
        <CardHeader>
          <CardTitle>Engineer Details</CardTitle>
        </CardHeader>
        <CardContent>
          <EngineerAccountForm />
        </CardContent>
      </Card>
    </div>
  );
}
