import { AppShell } from "@/components/app-shell";
import { StatCard } from "@/components/stat-card";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { getPackageStatus, USER_ROLES } from "@/lib/wellness";

export const dynamic = "force-dynamic";

export default async function TeamPage() {
  const user = await requireUser([USER_ROLES.COACH, USER_ROLES.ADMIN]);
  const athletes = await prisma.athlete.findMany({
    where: user.role === USER_ROLES.COACH ? { primaryCoachId: user.coachProfile?.id } : {},
    include: {
      submissions: { orderBy: { date: "desc" }, take: 1, include: { flags: true } },
      packages: { include: { sessions: true } }
    },
    orderBy: [{ lastName: "asc" }, { firstName: "asc" }]
  });

  const latest = athletes.map((athlete) => athlete.submissions[0]).filter(Boolean);
  const average = latest.length ? latest.reduce((sum, item) => sum + item.wellnessScore, 0) / latest.length : null;
  const flagged = latest.filter((item) => item.flags.length > 0).length;
  const packages = athletes.flatMap((athlete) => athlete.packages);
  const activePackages = packages.filter((pkg) => {
    const completedSessions = pkg.sessions.filter((session) => session.status === "COMPLETED").length;
    return getPackageStatus({ endDate: pkg.endDate, totalSessions: pkg.totalSessions, completedSessions }) === "active";
  });
  const soon = new Date();
  soon.setDate(soon.getDate() + 14);
  const expiring = activePackages.filter((pkg) => pkg.endDate <= soon).length;

  return (
    <AppShell user={user}>
      <div className="mb-6">
        <h1 className="text-2xl font-semibold">Clients</h1>
        <p className="mt-1 text-sm text-muted">Wellness and package health across individually coached athletes.</p>
        <div className="mt-3 flex flex-wrap gap-2">
          <a className="rounded-lg border border-line bg-white px-3 py-2 text-sm font-medium text-brand" href="/api/export/wellness">Export wellness CSV</a>
          <a className="rounded-lg border border-line bg-white px-3 py-2 text-sm font-medium text-brand" href="/api/export/packages">Export packages CSV</a>
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-4">
        <StatCard label="Average wellness" value={average ? average.toFixed(2) : "No data"} />
        <StatCard label="Flagged athletes" value={flagged} />
        <StatCard label="Active packages" value={activePackages.length} />
        <StatCard label="Expiring in 14 days" value={expiring} />
      </div>
      <section className="mt-6 overflow-hidden rounded-lg border border-line bg-white">
        <div className="border-b border-line px-4 py-3">
          <h2 className="font-semibold">Athletes needing attention</h2>
        </div>
        <div className="divide-y divide-line">
          {athletes
            .filter((athlete) => (athlete.submissions[0]?.flags.length ?? 0) > 0)
            .map((athlete) => (
              <a className="block px-4 py-3 hover:bg-panel" href={`/coach/athletes/${athlete.id}`} key={athlete.id}>
                <p className="font-medium">{athlete.firstName} {athlete.lastName}</p>
                <p className="text-sm text-danger">{athlete.submissions[0]?.flags.map((flag) => flag.message).join(" ")}</p>
              </a>
            ))}
        </div>
      </section>
    </AppShell>
  );
}
