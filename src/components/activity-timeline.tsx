import { formatDateTime } from "@/lib/utils";
import type { TicketLog } from "@/types/service";
import { StatusBadge } from "@/components/status-badge";

export function ActivityTimeline({ logs }: { logs: TicketLog[] }) {
  if (!logs.length) {
    return <p className="text-sm text-fg-3">No service activity recorded yet.</p>;
  }

  return (
    <ol className="flex flex-col">
      {logs.map((log, index) => (
        <li key={log.LogID} className="relative flex gap-3 pb-4 last:pb-0">
          {index < logs.length - 1 ? <span className="absolute left-[3px] top-3 h-full w-px bg-line" aria-hidden /> : null}
          <span className={`mt-1.5 size-[7px] shrink-0 rounded-full ${log.Status === "Closed" ? "bg-positive" : "bg-fg-3/50"}`} aria-hidden />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <p className="text-sm text-fg">{log.UpdatedBy}</p>
              <StatusBadge status={log.Status} />
            </div>
            {log.Remarks ? <p className="mt-0.5 text-sm text-fg-2">{log.Remarks}</p> : null}
            <p className="mt-0.5 text-xs text-fg-3">{formatDateTime(log.UpdateDate)}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}
