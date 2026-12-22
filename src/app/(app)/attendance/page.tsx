import { AttendanceReport } from "@/components/attendance-report";
import { LeaveRequestForm } from "@/components/leave-request-form";
import { MapAutoRefresh } from "@/components/map-auto-refresh";
import { auth } from "@/auth";
import { PageHeader } from "@/components/page";
import { attendanceReportData, monthStartInAppTimeZone, todayInAppTimeZone } from "@/lib/attendance";

export const dynamic = "force-dynamic";

export default async function AttendancePage() {
  const session = await auth();
  const canViewAll = session?.user.role === "Admin";
  const report = await attendanceReportData(
    canViewAll ? undefined : new Set(session?.user.engineerId ? [session.user.engineerId] : []),
  );

  return (
    <div className="space-y-5">
      <MapAutoRefresh />
      <PageHeader
        title="Attendance"
        description={
          canViewAll
            ? "Daily, Weekly & Monthly Reporting with Attendance, Location Logs & Leave Traking of Engineers."
            : "Your attendance only. A day is present when you accepted or closed an assigned ticket, or sent a location."
        }
      />
      {session?.user.engineerId ? <LeaveRequestForm /> : null}
      <AttendanceReport
        engineers={report.engineers}
        events={report.events}
        defaultFrom={monthStartInAppTimeZone()}
        defaultTo={todayInAppTimeZone()}
        canChooseEngineer={canViewAll}
        canExportDailyPdf={canViewAll}
      />
    </div>
  );
}
