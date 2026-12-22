import Link from "next/link";

type Metric = {
  label: string;
  value: string | number;
  detail: string;
  href: string;
};

export function DashboardCards({
  open,
  closed,
  pendingPms,
  activeEngineers,
}: {
  open: number;
  closed: number;
  pendingPms: number;
  activeEngineers: number;
}) {
  const metrics: Metric[] = [
    { label: "Pending Tickets", value: open, detail: "Needs service action", href: "/tickets?status=Pending" },
    { label: "Closed Tickets", value: closed, detail: "Completed workflow", href: "/tickets?status=Closed" },
    {
      label: "Pending PMS Tickets",
      value: pendingPms,
      detail: "Pending PMS tickets",
      href: "/tickets?status=Pending&serviceType=PMS",
    },
    { label: "Active Engineers", value: activeEngineers, detail: "Field capacity", href: "/engineers" },
  ];

  return (
    <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
      {metrics.map((metric) => (
        <Link
          key={metric.label}
          href={metric.href}
          className="rounded-xl border border-line bg-surface p-4 transition-colors duration-150 hover:border-line-strong sm:p-5"
        >
          <p className="text-sm text-fg-3">{metric.label}</p>
          <p className="mt-2 text-[28px] font-medium leading-none tabular text-fg">{metric.value}</p>
          <p className="mt-2 text-xs text-fg-3">{metric.detail}</p>
        </Link>
      ))}
    </div>
  );
}
