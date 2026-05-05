import { AppShell } from "@/components/app-shell";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { USER_ROLES } from "@/lib/wellness";

export const dynamic = "force-dynamic";

function Detail({ label, value }: { label: string; value?: string | null }) {
  return (
    <div className="border-b border-line py-3 last:border-b-0">
      <p className="text-sm text-muted">{label}</p>
      <p className="mt-1 font-medium text-ink">{value || "Not set"}</p>
    </div>
  );
}

export default async function ProfilePage() {
  const user = await requireUser();
  const profile = await prisma.user.findUnique({
    where: { id: user.id },
    include: {
      athlete: { include: { primaryCoach: { include: { user: true } } } },
      coachProfile: true
    }
  });

  if (!profile) {
    throw new Error("User profile not found.");
  }

  return (
    <AppShell user={profile}>
      <div className="mb-6">
        <h1 className="text-2xl font-semibold">Profile</h1>
        <p className="mt-1 text-sm text-muted">Basic bio-data and role information that stays mostly stable over time.</p>
      </div>

      <section className="rounded-lg border border-line bg-white p-4">
        <h2 className="font-semibold">Account</h2>
        <div className="mt-4 grid gap-x-6 sm:grid-cols-3">
          <Detail label="Name" value={profile.name} />
          <Detail label="Email" value={profile.email} />
          <Detail label="Role" value={profile.role.toLowerCase()} />
        </div>
      </section>

      {profile.role === USER_ROLES.ATHLETE && profile.athlete ? (
        <section className="mt-6 rounded-lg border border-line bg-white p-4">
          <h2 className="font-semibold">Athlete bio-data</h2>
          <div className="mt-4 grid gap-x-6 sm:grid-cols-3">
            <Detail label="First name" value={profile.athlete.firstName} />
            <Detail label="Last name" value={profile.athlete.lastName} />
            <Detail label="Sport" value={profile.athlete.sport} />
            <Detail label="Position" value={profile.athlete.position} />
            <Detail label="Primary coach" value={profile.athlete.primaryCoach?.user.name} />
            <Detail label="Training category" value="Individual training" />
          </div>
        </section>
      ) : null}

      {profile.role === USER_ROLES.COACH && profile.coachProfile ? (
        <section className="mt-6 rounded-lg border border-line bg-white p-4">
          <h2 className="font-semibold">Coach bio-data</h2>
          <div className="mt-4 grid gap-x-6 sm:grid-cols-3">
            <Detail label="Title" value={profile.coachProfile.title} />
            <Detail label="Client model" value="Individual athletes" />
            <Detail label="Coach profile ID" value={profile.coachProfile.id} />
          </div>
        </section>
      ) : null}

      {profile.role === USER_ROLES.ADMIN ? (
        <section className="mt-6 rounded-lg border border-line bg-white p-4">
          <h2 className="font-semibold">Admin bio-data</h2>
          <div className="mt-4 grid gap-x-6 sm:grid-cols-3">
            <Detail label="Access level" value="Admin" />
            <Detail label="Account scope" value="All coaches and athletes" />
            <Detail label="CRM model" value="Individual athlete coaching" />
          </div>
        </section>
      ) : null}
    </AppShell>
  );
}
