import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { getPackageStatus, USER_ROLES } from "@/lib/wellness";

export const dynamic = "force-dynamic";

function csvEscape(value: unknown) {
  const text = value === null || value === undefined ? "" : String(value);
  return `"${text.replaceAll('"', '""')}"`;
}

export async function GET() {
  const user = await requireUser([USER_ROLES.COACH, USER_ROLES.ADMIN]);
  const rows = await prisma.trainingPackage.findMany({
    where: user.role === USER_ROLES.COACH ? { athlete: { primaryCoachId: user.coachProfile?.id } } : {},
    include: { athlete: true, coach: { include: { user: true } }, sessions: true },
    orderBy: { startDate: "desc" }
  });

  const header = ["athlete", "coach", "package", "amountInr", "totalSessions", "usedSessions", "remainingSessions", "status", "startDate", "endDate"];
  const body = rows.map((row) => {
    const used = row.sessions.filter((session) => session.status === "COMPLETED").length;
    const status = getPackageStatus({ endDate: row.endDate, totalSessions: row.totalSessions, completedSessions: used });
    return [
      `${row.athlete.firstName} ${row.athlete.lastName}`,
      row.coach.user.name,
      row.name,
      row.amountInr,
      row.totalSessions,
      used,
      Math.max(row.totalSessions - used, 0),
      status,
      row.startDate.toISOString().slice(0, 10),
      row.endDate.toISOString().slice(0, 10)
    ]
      .map(csvEscape)
      .join(",");
  });

  return new Response([header.map(csvEscape).join(","), ...body].join("\n"), {
    headers: {
      "Content-Type": "text/csv",
      "Content-Disposition": "attachment; filename=package-export.csv"
    }
  });
}
