import { AppShell } from "@/components/app-shell";
import { WellnessForm } from "@/components/wellness-form";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { USER_ROLES } from "@/lib/wellness";

export const dynamic = "force-dynamic";

function formatDateInput(date: Date) {
  return date.toISOString().slice(0, 10);
}

export default async function NewWellnessPage() {
  const user = await requireUser(USER_ROLES.ATHLETE);

  if (!user.athlete) {
    throw new Error("Athlete profile missing for this account.");
  }

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const todaysSubmission = await prisma.wellnessSubmission.findUnique({
    where: {
      athleteId_date: {
        athleteId: user.athlete.id,
        date: today
      }
    }
  });

  return (
    <AppShell user={user}>
      <section className="rounded-lg border border-line bg-white p-4 shadow-soft">
        <div className="mb-5">
          <h1 className="text-2xl font-semibold">Daily wellness form</h1>
          <p className="mt-2 text-sm text-muted">
            Submit once per day. If you already checked in today, saving will update today&apos;s entry.
          </p>
        </div>
        <WellnessForm
          defaultValues={{
            date: formatDateInput(today),
            sleepDuration: todaysSubmission?.sleepDuration,
            sleepQuality: todaysSubmission?.sleepQuality,
            fatigue: todaysSubmission?.fatigue,
            muscleSoreness: todaysSubmission?.muscleSoreness,
            stress: todaysSubmission?.stress,
            mood: todaysSubmission?.mood,
            motivation: todaysSubmission?.motivation,
            painStatus: todaysSubmission?.painStatus,
            painLocation: todaysSubmission?.painLocation,
            menstrualCycleStatus: todaysSubmission?.menstrualCycleStatus,
            trainingPlannedToday: todaysSubmission?.trainingPlannedToday,
            notes: todaysSubmission?.notes
          }}
        />
      </section>
    </AppShell>
  );
}
