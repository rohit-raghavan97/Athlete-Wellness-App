import Link from "next/link";
import { AppShell } from "@/components/app-shell";
import { StatCard } from "@/components/stat-card";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { getPackageStatus, SESSION_STATUS, USER_ROLES } from "@/lib/wellness";

export const dynamic = "force-dynamic";

function moneyInr(amount: number) {
  return `INR ${amount.toLocaleString("en-IN")}`;
}

export default async function AthletePaymentsPage() {
  const user = await requireUser(USER_ROLES.ATHLETE);

  if (!user.athlete) {
    throw new Error("Athlete profile missing for this account.");
  }

  const packages = await prisma.trainingPackage.findMany({
    where: { athleteId: user.athlete.id },
    include: {
      coach: { include: { user: true } },
      sessions: { orderBy: { date: "desc" } }
    },
    orderBy: { startDate: "desc" }
  });

  const rows = packages.map((pkg) => {
    const completedSessions = pkg.sessions.filter((session) => session.status === SESSION_STATUS.COMPLETED).length;
    return {
      pkg,
      completedSessions,
      remainingSessions: Math.max(pkg.totalSessions - completedSessions, 0),
      status: getPackageStatus({ endDate: pkg.endDate, totalSessions: pkg.totalSessions, completedSessions })
    };
  });
  const totalLogged = rows.reduce((sum, row) => sum + row.pkg.amountInr, 0);
  const active = rows.filter((row) => row.status === "active");

  return (
    <AppShell user={user}>
      <div className="mb-6">
        <h1 className="text-2xl font-semibold">Payments & packages</h1>
        <p className="mt-1 text-sm text-muted">
          Package and payment details logged by your coach. Invoice downloads can be added here later.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Total logged" value={moneyInr(totalLogged)} />
        <StatCard label="Active packages" value={active.length} />
        <StatCard label="All packages" value={rows.length} />
      </div>

      <section className="mt-6 overflow-hidden rounded-lg border border-line bg-white">
        <div className="border-b border-line px-4 py-3">
          <h2 className="font-semibold">Package history</h2>
        </div>
        <div className="divide-y divide-line">
          {rows.map(({ pkg, completedSessions, remainingSessions, status }) => (
            <div className="grid gap-3 px-4 py-4 lg:grid-cols-[1.3fr_auto_auto_auto]" key={pkg.id}>
              <div>
                <p className="font-medium">{pkg.name}</p>
                <p className="text-sm text-muted">
                  Coach {pkg.coach.user.name} · {pkg.packageType.toLowerCase().replace("_", "-")}
                </p>
                {pkg.notes ? <p className="mt-1 text-sm text-muted">{pkg.notes}</p> : null}
              </div>
              <p className="text-sm text-muted">
                Amount
                <span className="block font-medium text-ink">{moneyInr(pkg.amountInr)}</span>
              </p>
              <p className="text-sm text-muted">
                Sessions
                <span className="block font-medium text-ink">
                  {completedSessions}/{pkg.totalSessions} used · {remainingSessions} left
                </span>
              </p>
              <p className="text-sm text-muted">
                Validity
                <span className="block font-medium text-ink">
                  {pkg.startDate.toLocaleDateString()} - {pkg.endDate.toLocaleDateString()}
                </span>
                <span className="mt-1 inline-block rounded-full bg-panel px-3 py-1 text-xs font-medium">{status}</span>
              </p>
            </div>
          ))}
          {rows.length === 0 ? <p className="px-4 py-6 text-sm text-muted">No packages or payments have been logged yet.</p> : null}
        </div>
      </section>

      <div className="mt-6 rounded-lg border border-line bg-white p-4">
        <h2 className="font-semibold">Invoices</h2>
        <p className="mt-2 text-sm text-muted">
          Invoice downloads are planned for a later payment phase. For now, this page shows coach-logged package payment records.
        </p>
        <Link className="mt-3 inline-flex rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-white" href="/athlete/dashboard">
          Back to home
        </Link>
      </div>
    </AppShell>
  );
}
