import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { USER_ROLES } from "@/lib/wellness";

export const dynamic = "force-dynamic";

function csvEscape(value: unknown) {
  const text = value === null || value === undefined ? "" : String(value);
  return `"${text.replaceAll('"', '""')}"`;
}

export async function GET() {
  const user = await requireUser([USER_ROLES.COACH, USER_ROLES.ADMIN]);
  const rows = await prisma.wellnessSubmission.findMany({
    where: user.role === USER_ROLES.COACH ? { athlete: { primaryCoachId: user.coachProfile?.id } } : {},
    include: { athlete: true, flags: true },
    orderBy: { date: "desc" }
  });

  const header = [
    "date",
    "athlete",
    "sleepDuration",
    "sleepQuality",
    "fatigue",
    "muscleSoreness",
    "stress",
    "mood",
    "motivation",
    "painStatus",
    "wellnessScore",
    "flags"
  ];
  const body = rows.map((row) =>
    [
      row.date.toISOString().slice(0, 10),
      `${row.athlete.firstName} ${row.athlete.lastName}`,
      row.sleepDuration,
      row.sleepQuality,
      row.fatigue,
      row.muscleSoreness,
      row.stress,
      row.mood,
      row.motivation,
      row.painStatus,
      row.wellnessScore,
      row.flags.map((flag) => flag.message).join(" | ")
    ]
      .map(csvEscape)
      .join(",")
  );

  return new Response([header.map(csvEscape).join(","), ...body].join("\n"), {
    headers: {
      "Content-Type": "text/csv",
      "Content-Disposition": "attachment; filename=wellness-export.csv"
    }
  });
}
