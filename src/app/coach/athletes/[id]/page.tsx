import { notFound } from "next/navigation";
import { AppShell } from "@/components/app-shell";
import { CoachNoteForm, PackageForm, SessionForm } from "@/components/package-forms";
import { WellnessChart } from "@/components/wellness-chart";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { getPackageStatus, USER_ROLES } from "@/lib/wellness";

export const dynamic = "force-dynamic";

type AthleteProfilePageProps = {
  params: Promise<{ id: string }>;
};

export default async function AthleteProfilePage({ params }: AthleteProfilePageProps) {
  const user = await requireUser([USER_ROLES.COACH, USER_ROLES.ADMIN]);
  const { id } = await params;

  const athlete = await prisma.athlete.findUnique({
    where: { id },
    include: {
      primaryCoach: { include: { user: true } },
      submissions: {
        orderBy: { date: "desc" },
        include: { flags: true }
      },
      coachNotes: {
        orderBy: { createdAt: "desc" },
        take: 5
      },
      packages: {
        orderBy: { startDate: "desc" },
        include: { coach: { include: { user: true } }, sessions: true }
      }
    }
  });

  if (!athlete) notFound();
  if (user.role === USER_ROLES.COACH && athlete.primaryCoachId !== user.coachProfile?.id) notFound();

  const coaches = await prisma.coachProfile.findMany({ include: { user: true }, orderBy: { createdAt: "asc" } });
  const chartData = athlete.submissions
    .slice()
    .reverse()
    .map((submission) => ({
      date: submission.date.toLocaleDateString(undefined, { month: "short", day: "numeric" }),
      score: submission.wellnessScore
    }));
  const packageOptions = athlete.packages.map((pkg) => ({ id: pkg.id, name: pkg.name }));

  return (
    <AppShell user={user}>
      <div className="mb-6">
        <h1 className="text-2xl font-semibold">
          {athlete.firstName} {athlete.lastName}
        </h1>
        <p className="mt-1 text-sm text-muted">
          {athlete.team} · {athlete.sport}
          {athlete.position ? ` · ${athlete.position}` : ""}
          {athlete.primaryCoach ? ` · Coach ${athlete.primaryCoach.user.name}` : ""}
        </p>
      </div>
      <div className="grid gap-4 lg:grid-cols-[2fr_1fr]">
        <section className="rounded-lg border border-line bg-white p-4 lg:col-span-2">
          <h2 className="mb-4 font-semibold">Wellness trend</h2>
          <WellnessChart data={chartData} />
        </section>
        <section className="rounded-lg border border-line bg-white">
          <div className="border-b border-line px-4 py-3">
            <h2 className="font-semibold">Recent submissions</h2>
          </div>
          <div className="divide-y divide-line">
            {athlete.submissions.slice(0, 10).map((submission) => (
              <div className="grid gap-2 px-4 py-3 sm:grid-cols-[1fr_auto_auto]" key={submission.id}>
                <p className="font-medium">{submission.date.toLocaleDateString()}</p>
                <p className="text-sm text-muted">Score {submission.wellnessScore.toFixed(2)}</p>
                <p className="text-sm text-muted">{submission.flags.length} flags</p>
              </div>
            ))}
          </div>
        </section>
        <section className="rounded-lg border border-line bg-white p-4">
          <h2 className="font-semibold">Coach notes</h2>
          <div className="mt-3">
            <CoachNoteForm athleteId={athlete.id} />
          </div>
          <div className="mt-3 space-y-3">
            {athlete.coachNotes.map((note) => (
              <div className="rounded-lg bg-panel p-3" key={note.id}>
                <p className="text-sm text-ink">{note.note}</p>
                <p className="mt-2 text-xs text-muted">
                  {note.coachName} · {note.createdAt.toLocaleDateString()}
                </p>
              </div>
            ))}
          </div>
        </section>
        <section className="rounded-lg border border-line bg-white p-4 lg:col-span-2">
          <h2 className="mb-4 font-semibold">Training packages</h2>
          <div className="grid gap-4 lg:grid-cols-2">
            <PackageForm
              athleteId={athlete.id}
              coaches={coaches.map((coach) => ({ id: coach.id, name: coach.user.name }))}
              defaultCoachId={athlete.primaryCoachId ?? coaches[0]?.id ?? ""}
            />
            <SessionForm packages={packageOptions} />
          </div>
          <div className="mt-5 divide-y divide-line rounded-lg border border-line">
            {athlete.packages.map((pkg) => {
              const completedSessions = pkg.sessions.filter((session) => session.status === "COMPLETED").length;
              const status = getPackageStatus({ endDate: pkg.endDate, totalSessions: pkg.totalSessions, completedSessions });
              return (
                <a className="grid gap-2 px-4 py-3 hover:bg-panel sm:grid-cols-[1fr_auto_auto]" href={`/coach/packages/${pkg.id}`} key={pkg.id}>
                  <div>
                    <p className="font-medium">{pkg.name}</p>
                    <p className="text-sm text-muted">INR {pkg.amountInr.toLocaleString()} · {pkg.packageType.toLowerCase()}</p>
                  </div>
                  <p className="text-sm text-muted">{completedSessions}/{pkg.totalSessions} sessions</p>
                  <span className="w-fit rounded-full bg-panel px-3 py-1 text-sm">{status}</span>
                </a>
              );
            })}
          </div>
        </section>
        <section className="rounded-lg border border-line bg-white p-4 lg:col-span-2">
          <h2 className="mb-3 font-semibold">Flag history</h2>
          <div className="space-y-2">
            {athlete.submissions.flatMap((submission) =>
              submission.flags.map((flag) => (
                <div className="rounded-lg bg-red-50 p-3 text-sm text-danger" key={flag.id}>
                  {submission.date.toLocaleDateString()} · {flag.message}
                </div>
              ))
            )}
          </div>
        </section>
      </div>
    </AppShell>
  );
}
