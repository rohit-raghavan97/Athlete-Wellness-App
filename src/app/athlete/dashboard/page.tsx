import Link from "next/link";
import { AlertTriangle, CalendarDays, ClipboardPlus, CreditCard, PackageCheck } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { StatCard } from "@/components/stat-card";
import { WellnessChart } from "@/components/wellness-chart";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { getPackageStatus, SESSION_STATUS, USER_ROLES } from "@/lib/wellness";

export const dynamic = "force-dynamic";

type AthleteDashboardPageProps = {
  searchParams: Promise<{ submitted?: string }>;
};

function daysRemaining(endDate: Date) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const end = new Date(endDate);
  end.setHours(0, 0, 0, 0);
  return Math.max(Math.ceil((end.getTime() - today.getTime()) / (1000 * 60 * 60 * 24)), 0);
}

function moneyInr(amount: number) {
  return `INR ${amount.toLocaleString("en-IN")}`;
}

export default async function AthleteDashboardPage({ searchParams }: AthleteDashboardPageProps) {
  const user = await requireUser(USER_ROLES.ATHLETE);
  const params = await searchParams;

  if (!user.athlete) {
    throw new Error("Athlete profile missing for this account.");
  }

  const athlete = await prisma.athlete.findUnique({
    where: { id: user.athlete.id },
    include: {
      primaryCoach: { include: { user: true } },
      submissions: {
        orderBy: { date: "desc" },
        include: { flags: true },
        take: 30
      },
      packages: {
        orderBy: { startDate: "desc" },
        include: {
          coach: { include: { user: true } },
          sessions: { orderBy: { date: "asc" } }
        }
      }
    }
  });

  if (!athlete) {
    throw new Error("Athlete profile missing for this account.");
  }

  const latest = athlete.submissions[0] ?? null;
  const chartData = athlete.submissions
    .slice()
    .reverse()
    .map((submission) => ({
      date: submission.date.toLocaleDateString(undefined, { month: "short", day: "numeric" }),
      score: submission.wellnessScore
    }));
  const flaggedItems = athlete.submissions.flatMap((submission) =>
    submission.flags.map((flag) => ({ id: flag.id, date: submission.date, message: flag.message }))
  );
  const packagesWithStatus = athlete.packages.map((pkg) => {
    const completedSessions = pkg.sessions.filter((session) => session.status === SESSION_STATUS.COMPLETED).length;
    return {
      pkg,
      completedSessions,
      remainingSessions: Math.max(pkg.totalSessions - completedSessions, 0),
      daysLeft: daysRemaining(pkg.endDate),
      status: getPackageStatus({ endDate: pkg.endDate, totalSessions: pkg.totalSessions, completedSessions })
    };
  });
  const currentPackage = packagesWithStatus.find((item) => item.status === "active") ?? packagesWithStatus[0] ?? null;
  const upcomingSession =
    currentPackage?.pkg.sessions.find((session) => session.date >= new Date() && session.status === SESSION_STATUS.SCHEDULED) ?? null;

  return (
    <AppShell user={user}>
      {params.submitted === "1" ? (
        <div className="mb-4 rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-success">
          Wellness check-in saved.
        </div>
      ) : null}
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Home</h1>
          <p className="mt-1 text-sm text-muted">
            Your current wellness, membership, and time-sensitive coaching updates in one place.
          </p>
        </div>
        <Link
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-brand px-4 py-3 font-semibold text-white transition hover:bg-brandDark"
          href="/athlete/wellness/new"
        >
          <ClipboardPlus size={18} aria-hidden />
          Daily check-in
        </Link>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Latest wellness" value={latest?.wellnessScore.toFixed(2) ?? "No data"} detail={latest ? latest.date.toLocaleDateString() : "Submit your first check-in"} />
        <StatCard label="Current package" value={currentPackage?.status ?? "No package"} detail={currentPackage ? currentPackage.pkg.name : "Ask your coach to add one"} />
        <StatCard label="Days remaining" value={currentPackage?.daysLeft ?? "N/A"} detail={currentPackage ? currentPackage.pkg.endDate.toLocaleDateString() : undefined} />
        <StatCard label="Sessions remaining" value={currentPackage?.remainingSessions ?? "N/A"} detail={currentPackage ? `${currentPackage.completedSessions}/${currentPackage.pkg.totalSessions} used` : undefined} />
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-[2fr_1fr]">
        <section className="rounded-lg border border-line bg-white p-4">
          <div className="mb-4 flex items-center justify-between gap-3">
            <h2 className="font-semibold">Wellness trend</h2>
            <span className="text-sm text-muted">Last 30 entries</span>
          </div>
          <WellnessChart data={chartData} />
        </section>

        <section className="rounded-lg border border-line bg-white p-4">
          <h2 className="font-semibold">Action snapshot</h2>
          <div className="mt-4 space-y-3">
            <Link className="flex items-start gap-3 rounded-lg bg-panel p-3 transition hover:bg-green-50" href="/athlete/wellness/new">
              <ClipboardPlus className="mt-0.5 text-brand" size={18} aria-hidden />
              <span>
                <span className="block text-sm font-medium">Submit today&apos;s wellness</span>
                <span className="text-sm text-muted">Keep your coach updated on readiness and recovery.</span>
              </span>
            </Link>
            <div className="flex items-start gap-3 rounded-lg bg-panel p-3">
              <CalendarDays className="mt-0.5 text-brand" size={18} aria-hidden />
              <span>
                <span className="block text-sm font-medium">Upcoming session</span>
                <span className="text-sm text-muted">
                  {upcomingSession ? upcomingSession.date.toLocaleString() : "No upcoming session logged yet."}
                </span>
              </span>
            </div>
            <Link className="flex items-start gap-3 rounded-lg bg-panel p-3 transition hover:bg-green-50" href="/athlete/payments">
              <CreditCard className="mt-0.5 text-brand" size={18} aria-hidden />
              <span>
                <span className="block text-sm font-medium">Payment/package details</span>
                <span className="text-sm text-muted">
                  {currentPackage ? `${moneyInr(currentPackage.pkg.amountInr)} logged for ${currentPackage.pkg.name}.` : "No package payment logged."}
                </span>
              </span>
            </Link>
          </div>
        </section>
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <section className="overflow-hidden rounded-lg border border-line bg-white">
          <div className="border-b border-line px-4 py-3">
            <h2 className="font-semibold">Wellness alerts</h2>
          </div>
          <div className="divide-y divide-line">
            {flaggedItems.slice(0, 5).map((flag) => (
              <div className="flex gap-3 px-4 py-3" key={flag.id}>
                <AlertTriangle className="mt-0.5 text-danger" size={18} aria-hidden />
                <div>
                  <p className="text-sm font-medium text-danger">{flag.message}</p>
                  <p className="text-xs text-muted">{flag.date.toLocaleDateString()}</p>
                </div>
              </div>
            ))}
            {flaggedItems.length === 0 ? <p className="px-4 py-6 text-sm text-muted">No recent wellness alerts.</p> : null}
          </div>
        </section>

        <section className="overflow-hidden rounded-lg border border-line bg-white">
          <div className="border-b border-line px-4 py-3">
            <h2 className="font-semibold">Membership snapshot</h2>
          </div>
          {currentPackage ? (
            <div className="p-4">
              <div className="flex items-start gap-3">
                <PackageCheck className="mt-1 text-brand" size={20} aria-hidden />
                <div>
                  <p className="font-medium">{currentPackage.pkg.name}</p>
                  <p className="text-sm text-muted">
                    {moneyInr(currentPackage.pkg.amountInr)} · {currentPackage.pkg.packageType.toLowerCase().replace("_", "-")}
                  </p>
                </div>
              </div>
              <div className="mt-4 grid gap-3 sm:grid-cols-3">
                <div className="rounded-lg bg-panel p-3">
                  <p className="text-sm text-muted">Status</p>
                  <p className="mt-1 font-semibold">{currentPackage.status}</p>
                </div>
                <div className="rounded-lg bg-panel p-3">
                  <p className="text-sm text-muted">Days left</p>
                  <p className="mt-1 font-semibold">{currentPackage.daysLeft}</p>
                </div>
                <div className="rounded-lg bg-panel p-3">
                  <p className="text-sm text-muted">Sessions left</p>
                  <p className="mt-1 font-semibold">{currentPackage.remainingSessions}</p>
                </div>
              </div>
            </div>
          ) : (
            <p className="p-4 text-sm text-muted">No active membership package has been logged.</p>
          )}
        </section>
      </div>
    </AppShell>
  );
}
