import { EngineerStatusButton } from "@/components/engineer-status-button";
import { StatusDot } from "@/components/page";
import { isEngineerActive, isEngineerResigned } from "@/lib/engineers";
import { minutesAgo } from "@/lib/utils";
import type { Engineer } from "@/types/service";

export function EngineerCard({ engineer, canManage = false }: { engineer: Engineer; canManage?: boolean }) {
  const active = isEngineerActive(engineer);
  const resigned = isEngineerResigned(engineer);

  return (
    <div className={`flex flex-col gap-4 rounded-xl border border-line p-4 ${resigned ? "bg-raised/50" : "bg-surface"}`}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className={`truncate text-sm font-medium ${resigned ? "text-fg-2" : "text-fg"}`}>{engineer.EngineerName}</h3>
          <p className="truncate text-xs text-fg-3">{[engineer.Department, engineer.Role].filter(Boolean).join(" - ")}</p>
        </div>
        <StatusDot tone={active ? "green" : "grey"}>{engineer.ActiveStatus}</StatusDot>
      </div>
      <div className="grid gap-1 text-sm">
        <span className="tabular text-fg-2">{engineer.Phone}</span>
        <span className="truncate text-fg-2">{engineer.Email}</span>
        <span className="text-xs text-fg-3">{resigned ? "Login disabled - history kept" : minutesAgo(engineer.LastLocationUpdate)}</span>
      </div>
      {canManage ? <EngineerStatusButton engineerId={engineer.EngineerID} engineerName={engineer.EngineerName} resigned={resigned} /> : null}
    </div>
  );
}
