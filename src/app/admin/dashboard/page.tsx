import { AppShell } from "@/components/app-shell";
import { CreateAthleteForm, CreateCoachForm, RulesForm } from "@/components/admin-forms";
import { StatCard } from "@/components/stat-card";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { DEFAULT_WELLNESS_RULES, getPackageStatus, USER_ROLES } from "@/lib/wellness";

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
  const user = await requireUser(USER_ROLES.ADMIN);
  const [coaches, athletes, packages, rules] = await Promise.all([
    prisma.coachProfile.findMany({ include: { user: true }, orderBy: { createdAt: "desc" } }),
    prisma.athlete.findMany({ include: { user: true, primaryCoach: { include: { user: true } } }, orderBy: { createdAt: "desc" } }),
    prisma.trainingPackage.findMany({
      include: {
        athlete: true,
        coach: { include: { user: true } },
        sessions: true
      },
      orderBy: { startDate: "desc" }
    }),
    prisma.wellnessRuleSettings.upsert({ where: { id: "global" }, update: {}, create: { id: "global" } })
  ]);

  const coachOptions = coaches.map((coach) => ({ id: coach.id, name: coach.user.name }));
  const coachCount = coaches.length;
  const athleteCount = athletes.length;
  const packageValue = packages.reduce((sum, pkg) => sum + pkg.amountInr, 0);
  const activePackages = packages.filter((pkg) => {
    const completedSessions = pkg.sessions.filter((session) => session.status === "COMPLETED").length;
    return getPackageStatus({ endDate: pkg.endDate, totalSessions: pkg.totalSessions, completedSessions }) === "active";
  });

  return (
    <AppShell user={user}>
      <div className="mb-6">
        <h1 className="text-2xl font-semibold">Admin dashboard</h1>
        <p className="mt-1 text-sm text-muted">Create accounts, assign athletes, and manage global wellness rules.</p>
      </div>
      <div className="grid gap-4 sm:grid-cols-4">
        <StatCard label="Coaches" value={coachCount} />
        <StatCard label="Athletes" value={athleteCount} />
        <StatCard label="Active packages" value={activePackages.length} />
        <StatCard label="Package value" value={`INR ${packageValue.toLocaleString("en-IN")}`} />
      </div>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <StatCard label="Rule set" value="Global" detail="Used for all new wellness flags" />
        <a className="rounded-lg border border-line bg-white p-4 shadow-soft transition hover:border-brand" href="/coach/packages">
          <p className="text-sm text-muted">Package ledger</p>
          <p className="mt-2 text-2xl font-semibold text-brand">Open packages & payments</p>
          <p className="mt-1 text-sm text-muted">View payment amounts, validity, and session usage.</p>
        </a>
      </div>
      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <section className="rounded-lg border border-line bg-white p-4">
          <h2 className="mb-4 text-lg font-semibold">Create coach</h2>
          <CreateCoachForm />
        </section>
        <section className="rounded-lg border border-line bg-white p-4">
          <h2 className="mb-4 text-lg font-semibold">Create athlete</h2>
          {coachOptions.length > 0 ? <CreateAthleteForm coaches={coachOptions} /> : <p className="text-sm text-muted">Create a coach first.</p>}
        </section>
      </div>
      <section className="mt-6 rounded-lg border border-line bg-white p-4">
        <h2 className="mb-4 text-lg font-semibold">Wellness flag rules</h2>
        <RulesForm rules={rules ?? DEFAULT_WELLNESS_RULES} />
      </section>
      <section className="mt-6 overflow-hidden rounded-lg border border-line bg-white">
        <div className="border-b border-line px-4 py-3">
          <h2 className="font-semibold">Recent athletes</h2>
        </div>
        <div className="divide-y divide-line">
          {athletes.map((athlete) => (
            <div className="grid gap-1 px-4 py-3 sm:grid-cols-[1fr_auto]" key={athlete.id}>
              <p className="font-medium">{athlete.firstName} {athlete.lastName}</p>
              <p className="text-sm text-muted">{athlete.primaryCoach?.user.name ?? "Unassigned"}</p>
            </div>
          ))}
        </div>
      </section>
      <section className="mt-6 overflow-hidden rounded-lg border border-line bg-white">
        <div className="border-b border-line px-4 py-3">
          <h2 className="font-semibold">Recent packages</h2>
        </div>
        <div className="divide-y divide-line">
          {packages.slice(0, 5).map((pkg) => (
            <a className="grid gap-2 px-4 py-3 transition hover:bg-panel sm:grid-cols-[1fr_auto_auto]" href={`/coach/packages/${pkg.id}`} key={pkg.id}>
              <div>
                <p className="font-medium">{pkg.name}</p>
                <p className="text-sm text-muted">
                  {pkg.athlete.firstName} {pkg.athlete.lastName} · {pkg.coach.user.name}
                </p>
              </div>
              <p className="text-sm text-muted">INR {pkg.amountInr.toLocaleString("en-IN")}</p>
              <p className="text-sm text-muted">{pkg.endDate.toLocaleDateString()}</p>
            </a>
          ))}
        </div>
      </section>
    </AppShell>
  );
}
