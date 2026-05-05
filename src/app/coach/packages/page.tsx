import Link from "next/link";
import { AppShell } from "@/components/app-shell";
import { StatCard } from "@/components/stat-card";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { getPackageStatus, USER_ROLES } from "@/lib/wellness";

export const dynamic = "force-dynamic";

type PackagesPageProps = {
  searchParams: Promise<{ status?: string; athlete?: string }>;
};

function moneyInr(amount: number) {
  return `INR ${amount.toLocaleString("en-IN")}`;
}

export default async function PackagesPage({ searchParams }: PackagesPageProps) {
  const user = await requireUser([USER_ROLES.COACH, USER_ROLES.ADMIN]);
  const params = await searchParams;

  const packages = await prisma.trainingPackage.findMany({
    where: {
      ...(user.role === USER_ROLES.COACH ? { athlete: { primaryCoachId: user.coachProfile?.id } } : {}),
      ...(params.athlete ? { athleteId: params.athlete } : {})
    },
    include: {
      athlete: true,
      coach: { include: { user: true } },
      sessions: true
    },
    orderBy: { startDate: "desc" }
  });

  const rows = packages
    .map((pkg) => {
      const completedSessions = pkg.sessions.filter((session) => session.status === "COMPLETED").length;
      const status = getPackageStatus({ endDate: pkg.endDate, totalSessions: pkg.totalSessions, completedSessions });
      return {
        pkg,
        completedSessions,
        remainingSessions: Math.max(pkg.totalSessions - completedSessions, 0),
        status
      };
    })
    .filter((row) => (params.status ? row.status === params.status : true));

  const totalValue = rows.reduce((sum, row) => sum + row.pkg.amountInr, 0);
  const activeRows = rows.filter((row) => row.status === "active");
  const usedRows = rows.filter((row) => row.status === "used");
  const expiredRows = rows.filter((row) => row.status === "expired");
  const athletes = await prisma.athlete.findMany({
    where: user.role === USER_ROLES.COACH ? { primaryCoachId: user.coachProfile?.id } : {},
    orderBy: [{ lastName: "asc" }, { firstName: "asc" }]
  });

  return (
    <AppShell user={user}>
      <div className="mb-6">
        <h1 className="text-2xl font-semibold">Packages & payments</h1>
        <p className="mt-1 text-sm text-muted">Track package value, validity, session usage, and remaining sessions.</p>
        <div className="mt-3 flex flex-wrap gap-2">
          <a className="rounded-lg border border-line bg-white px-3 py-2 text-sm font-medium text-brand" href="/api/export/packages">
            Export packages CSV
          </a>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-4">
        <StatCard label="Package value" value={moneyInr(totalValue)} />
        <StatCard label="Active" value={activeRows.length} />
        <StatCard label="Used" value={usedRows.length} />
        <StatCard label="Expired" value={expiredRows.length} />
      </div>

      <form className="mt-6 grid gap-3 rounded-lg border border-line bg-white p-4 sm:grid-cols-[1fr_1fr_auto]">
        <select className="rounded-lg border border-line px-3 py-2" defaultValue={params.athlete ?? ""} name="athlete">
          <option value="">All athletes</option>
          {athletes.map((athlete) => (
            <option key={athlete.id} value={athlete.id}>
              {athlete.firstName} {athlete.lastName}
            </option>
          ))}
        </select>
        <select className="rounded-lg border border-line px-3 py-2" defaultValue={params.status ?? ""} name="status">
          <option value="">All package statuses</option>
          <option value="active">Active</option>
          <option value="used">Used</option>
          <option value="expired">Expired</option>
        </select>
        <button className="rounded-lg bg-brand px-4 py-2 font-semibold text-white">Apply filters</button>
      </form>

      <section className="mt-6 overflow-hidden rounded-lg border border-line bg-white">
        <div className="border-b border-line px-4 py-3">
          <h2 className="font-semibold">Package ledger</h2>
        </div>
        <div className="divide-y divide-line">
          {rows.map(({ pkg, completedSessions, remainingSessions, status }) => (
            <Link
              className="grid gap-3 px-4 py-4 transition hover:bg-panel lg:grid-cols-[1.2fr_1fr_auto_auto_auto]"
              href={`/coach/packages/${pkg.id}`}
              key={pkg.id}
            >
              <div>
                <p className="font-medium">{pkg.name}</p>
                <p className="text-sm text-muted">
                  {pkg.athlete.firstName} {pkg.athlete.lastName} · Coach {pkg.coach.user.name}
                </p>
              </div>
              <div className="text-sm text-muted">
                <p>{moneyInr(pkg.amountInr)}</p>
                <p>{pkg.packageType.toLowerCase().replace("_", "-")}</p>
              </div>
              <p className="text-sm text-muted">
                {completedSessions}/{pkg.totalSessions} used
                <span className="block">{remainingSessions} remaining</span>
              </p>
              <p className="text-sm text-muted">
                Ends
                <span className="block">{pkg.endDate.toLocaleDateString()}</span>
              </p>
              <span className="h-fit w-fit rounded-full bg-panel px-3 py-1 text-sm font-medium">{status}</span>
            </Link>
          ))}
          {rows.length === 0 ? <p className="px-4 py-6 text-sm text-muted">No packages match these filters.</p> : null}
        </div>
      </section>
    </AppShell>
  );
}
