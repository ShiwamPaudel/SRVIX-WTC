import Link from "next/link";
import { redirect } from "next/navigation";
import { MapPinned, ShieldCheck, Users } from "lucide-react";
import { auth } from "@/auth";
import { PageHeader } from "@/components/page";
import { ThemeChoice } from "@/components/theme-choice";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { zohoWorkDriveConfigStatus } from "@/lib/zoho/workdrive";

export const dynamic = "force-dynamic";

function statusBadge(active: boolean) {
  return <Badge variant={active ? "green" : "amber"}>{active ? "Configured" : "Needs setup"}</Badge>;
}

export default async function SettingsPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");
  if (session.user.role !== "Admin") redirect("/dashboard");

  const workDriveStatus = zohoWorkDriveConfigStatus();
  const tursoConfigured = Boolean(process.env.TURSO_DATABASE_URL && process.env.TURSO_AUTH_TOKEN);

  return (
    <div className="flex flex-col gap-5">
      <PageHeader title="Settings" description="Admin controls for access, storage, maps, and operational configuration." />

      <Card>
        <CardHeader>
          <CardTitle>Appearance</CardTitle>
          <CardDescription>Light or dark mode for this device. Everyone can also change it from their Profile.</CardDescription>
        </CardHeader>
        <CardContent>
          <ThemeChoice />
        </CardContent>
      </Card>

      <div className="grid gap-4 xl:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Access Control</CardTitle>
            <CardDescription>Settings is restricted to Admin users only.</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-2">
            <Button asChild variant="secondary">
              <Link href="/engineers"><Users className="size-4" /> Manage engineers</Link>
            </Button>
            <Button asChild variant="secondary">
              <Link href="/profile"><ShieldCheck className="size-4" /> My profile</Link>
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Service Report Storage</CardTitle>
            <CardDescription>Files stay in Zoho WorkDrive. Turso stores only the returned link.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex items-center justify-between rounded-lg bg-raised px-3 py-2">
              <span className="text-sm font-medium text-fg-2">Zoho WorkDrive</span>
              {statusBadge(workDriveStatus.configured)}
            </div>
            <div className="flex items-center justify-between rounded-lg bg-raised px-3 py-2">
              <span className="text-sm font-medium text-fg-2">Data center</span>
              <Badge variant="blue">{workDriveStatus.dataCenter}</Badge>
            </div>
            {workDriveStatus.missing.length ? (
              <div className="rounded-lg border border-warning/25 bg-warning/10 px-3 py-2 text-sm text-warning">
                Missing: {workDriveStatus.missing.join(", ")}
              </div>
            ) : null}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Maps & Location</CardTitle>
            <CardDescription>OpenStreetMap is used for customer sites, ticket pins, and engineer live map check-ins.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex items-center justify-between rounded-lg bg-raised px-3 py-2">
              <span className="text-sm font-medium text-fg-2">OpenStreetMap viewer</span>
              <Badge variant="green">No API key</Badge>
            </div>
            <Button asChild variant="secondary">
              <Link href="/maps"><MapPinned className="size-4" /> Open live map</Link>
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Data Layer</CardTitle>
            <CardDescription>Operational records stay in Turso; binary files should not be stored there.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex items-center justify-between rounded-lg bg-raised px-3 py-2">
              <span className="text-sm font-medium text-fg-2">Turso database</span>
              {statusBadge(tursoConfigured)}
            </div>
            <p className="text-sm text-fg-3">Storage policy: ticket metadata, report links, signatures, and audit rows in Turso; PDFs and photos in Zoho WorkDrive.</p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
