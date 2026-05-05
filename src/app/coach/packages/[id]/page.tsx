import { notFound } from "next/navigation";
import { AppShell } from "@/components/app-shell";
import { PackageForm, SessionForm } from "@/components/package-forms";
import { StatCard } from "@/components/stat-card";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { getPackageStatus, USER_ROLES } from "@/lib/wellness";

export const dynamic = "force-dynamic";

type PackagePageProps = {
  params: Promise<{ id: string }>;
};

export default async function PackagePage({ params }: PackagePageProps) {
  const user = await requireUser([USER_ROLES.COACH, USER_ROLES.ADMIN]);
  const { id } = await params;

  const pkg = await prisma.trainingPackage.findUnique({
    where: { id },
    include: {
      athlete: { include: { primaryCoach: { include: { user: true } } } },
      coach: { include: { user: true } },
      sessions: { orderBy: { date: "desc" } }
    }
  });

  if (!pkg) notFound();
  if (user.role === USER_ROLES.COACH && pkg.athlete.primaryCoachId !== user.coachProfile?.id) notFound();

  const completedSessions = pkg.sessions.filter((session) => session.status === "COMPLETED").length;
  const remainingSessions = Math.max(pkg.totalSessions - completedSessions, 0);
  const status = getPackageStatus({ endDate: pkg.endDate, totalSessions: pkg.totalSessions, completedSessions });

  return (
    <AppShell user={user}>
      <div className="mb-6">
        <h1 className="text-2xl font-semibold">{pkg.name}</h1>
        <p className="mt-1 text-sm text-muted">
          {pkg.athlete.firstName} {pkg.athlete.lastName} · Coach {pkg.coach.user.name}
        </p>
      </div>
      <div className="grid gap-4 sm:grid-cols-4">
        <StatCard label="Status" value={status} />
        <StatCard label="Amount" value={`INR ${pkg.amountInr.toLocaleString()}`} />
        <StatCard label="Used sessions" value={`${completedSessions}/${pkg.totalSessions}`} />
        <StatCard label="Remaining" value={remainingSessions} />
      </div>
      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_2fr]">
        <section className="rounded-lg border border-line bg-white p-4">
          <h2 className="mb-4 font-semibold">Log session</h2>
          <SessionForm packages={[{ id: pkg.id, name: pkg.name }]} />
        </section>
        <section className="rounded-lg border border-line bg-white p-4">
          <h2 className="mb-4 font-semibold">Edit package</h2>
          <PackageForm
            athleteId={pkg.athleteId}
            coaches={coaches.map((coach) => ({ id: coach.id, name: coach.user.name }))}
            defaultCoachId={pkg.coachId}
            defaults={{
              id: pkg.id,
              name: pkg.name,
              amountInr: pkg.amountInr,
              totalSessions: pkg.totalSessions,
              packageType: pkg.packageType,
              validityType: pkg.validityType,
              startDate: pkg.startDate.toISOString().slice(0, 10),
              endDate: pkg.endDate.toISOString().slice(0, 10),
              notes: pkg.notes
            }}
          />
        </section>
        <section className="overflow-hidden rounded-lg border border-line bg-white lg:col-span-2">
          <div className="border-b border-line px-4 py-3">
            <h2 className="font-semibold">Session history</h2>
          </div>
          <div className="divide-y divide-line">
            {pkg.sessions.map((session) => (
              <div className="grid gap-2 px-4 py-3 sm:grid-cols-[1fr_auto_auto]" key={session.id}>
                <p className="font-medium">{session.date.toLocaleDateString()}</p>
                <p className="text-sm text-muted">{session.sessionType.toLowerCase()}</p>
                <p className="text-sm text-muted">{session.status.toLowerCase()}</p>
                {session.notes ? <p className="text-sm text-muted sm:col-span-3">{session.notes}</p> : null}
              </div>
            ))}
          </div>
        </section>
      </div>
    </AppShell>
  );
}
  const coaches = await prisma.coachProfile.findMany({ include: { user: true }, orderBy: { createdAt: "asc" } });
