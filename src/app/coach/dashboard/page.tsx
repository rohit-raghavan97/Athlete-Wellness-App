import Link from "next/link";
import { AppShell } from "@/components/app-shell";
import { StatCard } from "@/components/stat-card";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { getStatusColor, USER_ROLES } from "@/lib/wellness";

export const dynamic = "force-dynamic";

type CoachDashboardPageProps = {
  searchParams: Promise<{ athlete?: string; flag?: string; from?: string; to?: string }>;
};

export default async function CoachDashboardPage({ searchParams }: CoachDashboardPageProps) {
  const user = await requireUser([USER_ROLES.COACH, USER_ROLES.ADMIN]);
  const params = await searchParams;
  const from = params.from ? new Date(`${params.from}T00:00:00`) : undefined;
  const to = params.to ? new Date(`${params.to}T23:59:59`) : undefined;

  const athletes = await prisma.athlete.findMany({
    where: {
      ...(user.role === USER_ROLES.COACH ? { primaryCoachId: user.coachProfile?.id } : {}),
      ...(params.athlete ? { id: params.athlete } : {})
    },
    orderBy: [{ lastName: "asc" }, { firstName: "asc" }],
    include: {
      primaryCoach: { include: { user: true } },
      submissions: {
        orderBy: { date: "desc" },
        where: {
          ...(from || to ? { date: { ...(from ? { gte: from } : {}), ...(to ? { lte: to } : {}) } } : {})
        },
        take: 1,
        include: { flags: true }
      }
    }
  });

  const latest = athletes
    .map((athlete) => ({
      athlete,
      submission: athlete.submissions[0] ?? null
    }))
    .filter((item) => {
      if (params.flag === "flagged") return (item.submission?.flags.length ?? 0) > 0;
      if (params.flag === "clear") return item.submission && item.submission.flags.length === 0;
      return true;
    });

  const scored = latest.filter((item) => item.submission);
  const teamAverage =
    scored.length > 0
      ? scored.reduce((sum, item) => sum + (item.submission?.wellnessScore ?? 0), 0) / scored.length
      : null;
  const flaggedCount = scored.filter((item) => (item.submission?.flags.length ?? 0) > 0).length;

  return (
    <AppShell user={user}>
      <div className="mb-6">
        <h1 className="text-2xl font-semibold">Home</h1>
        <p className="mt-1 text-sm text-muted">Client readiness at a glance from the latest athlete check-ins.</p>
      </div>
      <form className="mb-6 grid gap-3 rounded-lg border border-line bg-white p-4 sm:grid-cols-4">
        <select className="rounded-lg border border-line px-3 py-2" defaultValue={params.athlete ?? ""} name="athlete">
          <option value="">All athletes</option>
          {athletes.map((item) => (
            <option key={item.id} value={item.id}>{item.firstName} {item.lastName}</option>
          ))}
        </select>
        <input className="rounded-lg border border-line px-3 py-2" defaultValue={params.from ?? ""} name="from" type="date" />
        <input className="rounded-lg border border-line px-3 py-2" defaultValue={params.to ?? ""} name="to" type="date" />
        <select className="rounded-lg border border-line px-3 py-2" defaultValue={params.flag ?? ""} name="flag">
          <option value="">All statuses</option>
          <option value="flagged">Flagged only</option>
          <option value="clear">Clear only</option>
        </select>
        <button className="rounded-lg bg-brand px-4 py-2 font-semibold text-white sm:w-fit">Apply filters</button>
      </form>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <StatCard label="Client average wellness" value={teamAverage ? teamAverage.toFixed(2) : "No data"} />
        <StatCard label="Flagged athletes" value={flaggedCount} />
        <StatCard label="Tracked athletes" value={athletes.length} />
      </div>
      <section className="mt-6 overflow-hidden rounded-lg border border-line bg-white">
        <div className="border-b border-line px-4 py-3">
          <h2 className="font-semibold">Client list</h2>
        </div>
        <div className="divide-y divide-line">
          {latest.map(({ athlete, submission }) => {
            const status = submission ? getStatusColor(submission.wellnessScore, submission.flags.length) : "yellow";
            const statusClass =
              status === "green"
                ? "bg-green-100 text-success"
                : status === "yellow"
                  ? "bg-yellow-100 text-warning"
                  : "bg-red-100 text-danger";

            return (
              <Link
                className="grid gap-2 px-4 py-4 transition hover:bg-panel sm:grid-cols-[1fr_auto_auto] sm:items-center"
                href={`/coach/athletes/${athlete.id}`}
                key={athlete.id}
              >
                <div>
                  <p className="font-medium">
                    {athlete.firstName} {athlete.lastName}
                  </p>
                <p className="text-sm text-muted">
                  {athlete.sport}
                  {athlete.position ? `, ${athlete.position}` : ""}
                </p>
                {submission?.flags.length ? (
                  <p className="mt-1 text-sm text-danger">{submission.flags.map((flag) => flag.message).join(" ")}</p>
                ) : null}
              </div>
              <p className="text-sm text-muted">
                  Score: <span className="font-medium text-ink">{submission?.wellnessScore.toFixed(2) ?? "No data"}</span>
                  {submission ? <span className="block">Latest: {submission.date.toLocaleDateString()}</span> : null}
              </p>
                <span className={`w-fit rounded-full px-3 py-1 text-sm font-medium ${statusClass}`}>{status}</span>
              </Link>
            );
          })}
        </div>
      </section>
    </AppShell>
  );
}
