import Link from "next/link";
import { redirect } from "next/navigation";
import Image from "next/image";
import { auth, signOut } from "@/auth";
import { MobileNavMenu } from "@/components/mobile-nav-menu";
import { NotificationPanel } from "@/components/notification-panel";
import { SidebarNav } from "@/components/sidebar-nav";
import { SignOutButton } from "@/components/sign-out-button";

const ORG_NAME = "Web Trading Concern Pvt. Ltd.";

/** Colour logo on light backgrounds; the white logo on the navy sidebar and in dark mode. */
function Logo({ className, onDark }: { className?: string; onDark?: boolean }) {
  if (onDark) return <Image src="/Logo - SRVIX White.png" alt="SRVIX" width={1497} height={400} priority className={className} />;
  return (
    <>
      <Image src="/Logo - SRVIX.png" alt="SRVIX" width={1497} height={400} priority className={`${className ?? ""} dark:hidden`} />
      <Image src="/Logo - SRVIX White.png" alt="SRVIX" width={1497} height={400} priority className={`${className ?? ""} hidden dark:block`} />
    </>
  );
}

export async function AppShell({ children }: { children: React.ReactNode }) {
  const session = await auth();
  if (!session?.user) redirect("/login");
  const { name, email, role } = session.user;
  const initial = (name || email || "U").slice(0, 1).toUpperCase();

  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[248px_1fr]">
      <aside className="hidden bg-sidebar text-sidebar-fg lg:block">
        <div className="sticky top-0 flex h-dvh flex-col">
          <Link href="/dashboard" className="flex h-16 items-center px-6">
            <Logo className="h-8 w-auto" onDark />
          </Link>
          <SidebarNav role={role} />
          <div className="border-t border-sidebar-line p-3">
            <Link href="/profile" className="flex items-center gap-3 rounded-lg px-2 py-2 transition-colors hover:bg-sidebar-hover">
              <span className="grid size-8 shrink-0 place-items-center rounded-full bg-signal text-sm font-medium text-[#0b2a36]">{initial}</span>
              <span className="min-w-0">
                <span className="block truncate text-sm font-medium text-sidebar-fg">{name ?? "Profile"}</span>
                <span className="block truncate text-xs text-sidebar-muted">{role} · {ORG_NAME}</span>
              </span>
            </Link>
          </div>
        </div>
      </aside>

      <div className="min-w-0">
        <header className="sticky top-0 z-20 border-b border-line bg-surface/90 backdrop-blur lg:bg-surface/80">
          <div className="flex h-14 items-center justify-between gap-4 px-4 lg:h-16 lg:px-8">
            <Link href="/dashboard" className="lg:hidden">
              <Logo className="h-8 w-auto" />
            </Link>
            <span className="hidden text-sm text-fg-3 lg:block">{ORG_NAME}</span>
            <div className="flex items-center gap-2">
              <NotificationPanel />
              <div className="lg:hidden">
                <MobileNavMenu userName={name} role={role} />
              </div>
              <form
                className="hidden lg:block"
                action={async () => {
                  "use server";
                  await signOut({ redirectTo: "/login" });
                }}
              >
                <SignOutButton />
              </form>
            </div>
          </div>
        </header>
        <main className="mx-auto w-full max-w-[1440px] px-4 pb-5 pt-5 lg:px-8 lg:pb-12 lg:pt-8">{children}</main>
      </div>

    </div>
  );
}
