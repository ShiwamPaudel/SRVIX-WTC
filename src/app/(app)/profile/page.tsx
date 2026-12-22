import { redirect } from "next/navigation";
import Image from "next/image";
import { auth } from "@/auth";
import { BackButton } from "@/components/back-button";
import { LocationPermissionCard } from "@/components/location-permission-card";
import { PageHeader } from "@/components/page";
import { ProfileForm } from "@/components/profile-form";
import { PushNotificationToggle } from "@/components/push-notification-toggle";
import { ThemeChoice } from "@/components/theme-choice";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default async function ProfilePage() {
  const session = await auth();
  if (!session?.user) redirect("/login");

  return (
    <div className="flex flex-col gap-5">
      <PageHeader title="Profile" description="Update your account name or password." actions={<BackButton fallback="/dashboard" />} />
      <div className="grid gap-4 xl:grid-cols-[360px_1fr]">
        <Card>
          <CardContent className="pt-5">
            <div className="flex items-center gap-4">
              <div className="grid size-14 shrink-0 place-items-center rounded-full bg-signal text-lg font-medium text-[#0b2a36]">
                {(session.user.name || session.user.email || "U").slice(0, 1).toUpperCase()}
              </div>
              <div className="min-w-0">
                <p className="truncate font-medium text-fg">{session.user.name}</p>
                <p className="truncate text-sm text-fg-3">{session.user.email}</p>
              </div>
            </div>
            <dl className="mt-5 flex flex-col gap-4 border-t border-line pt-4">
              <div>
                <dt className="text-xs text-fg-3">Role</dt>
                <dd className="mt-0.5 text-sm text-fg">{session.user.role}</dd>
              </div>
              <div>
                <dt className="text-xs text-fg-3">Organization</dt>
                <dd className="mt-2">
                  {/* The WTC logo is dark blue, so in dark mode it sits on a small white tile to stay readable. */}
                  <span className="inline-block rounded-lg dark:bg-white dark:px-3 dark:py-2">
                    <Image src="/Logo - WTC.png" alt="Web Trading Concern Pvt. Ltd." width={150} height={72} className="h-12 w-auto object-contain" />
                  </span>
                </dd>
              </div>
            </dl>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Account Details</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <PushNotificationToggle />
            <LocationPermissionCard />
            <ProfileForm name={session.user.name} email={session.user.email} role={session.user.role} />
          </CardContent>
        </Card>

        <Card className="xl:col-span-2">
          <CardHeader>
            <CardTitle>Appearance</CardTitle>
          </CardHeader>
          <CardContent>
            <ThemeChoice />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
