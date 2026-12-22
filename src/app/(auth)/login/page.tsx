import { auth } from "@/auth";
import { redirect } from "next/navigation";
import Image from "next/image";
import { LoginForm } from "@/components/login-form";

export default async function LoginPage() {
  const session = await auth();
  if (session?.user) redirect("/dashboard");

  return (
    <main className="grid min-h-dvh bg-surface lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
      <section className="flex flex-col px-6 py-8 sm:px-12">
        <div className="flex items-center gap-3 self-start">
          <Image src="/Logo - SRVIX.png" alt="SRVIX" width={1497} height={400} priority className="h-10 w-auto dark:hidden" />
          <Image src="/Logo - SRVIX White.png" alt="SRVIX" width={1497} height={400} priority className="hidden h-10 w-auto dark:block" />
          <span className="h-8 w-px bg-line" aria-hidden />
          {/* The WTC logo is dark blue, so in dark mode it sits on a small white tile to stay readable. */}
          <span className="rounded-lg dark:bg-white dark:px-2 dark:py-1">
            <Image src="/Logo - WTC.png" alt="Web Trading Concern" width={2000} height={789} className="h-9 w-auto" />
          </span>
        </div>
        <div className="flex flex-1 items-center">
          <div className="w-full max-w-sm py-12">
            <h1 className="text-[28px] font-medium leading-tight text-fg">SRVIX</h1>
            <p className="mt-2 text-sm text-fg-3">One Stop Tracking : Service | PMS | Warranty | Tickets</p>
            <div className="mt-8">
              <LoginForm />
            </div>
          </div>
        </div>
        <p className="text-xs text-fg-3">Web Trading Concern Pvt. Ltd.</p>
      </section>

      <section className="relative hidden overflow-hidden bg-sidebar lg:flex lg:flex-col lg:items-center lg:justify-center lg:gap-8 lg:p-12">
        <div className="pointer-events-none absolute -right-24 -top-24 size-96 rounded-full bg-signal/10" aria-hidden />
        <div className="pointer-events-none absolute -bottom-32 -left-16 size-80 rounded-full bg-signal/5" aria-hidden />
        {/* The hero artwork has a white background, so its frame stays white in both themes. */}
        <div className="relative w-full max-w-[640px] overflow-hidden rounded-2xl border border-sidebar-line bg-white p-4 shadow-[0_24px_48px_rgb(0_0_0/0.25)]">
          <Image
            src="/srvix-hero.png"
            alt="SRVIX dashboard preview"
            width={1000}
            height={800}
            priority
            className="h-auto w-full object-contain"
          />
        </div>
        <div className="relative grid w-full max-w-[640px] grid-cols-3 gap-3">
          {["Tickets", "PMS", "Tracking"].map((item) => (
            <div key={item} className="rounded-xl border border-sidebar-line bg-sidebar-hover p-4">
              <p className="text-sm font-medium text-sidebar-fg">{item}</p>
              <p className="mt-1 text-xs text-sidebar-muted">Mobile-ready workflow</p>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}
