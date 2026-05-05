"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { login, logout, redirectForRole, requireUser } from "./auth";
import { prisma } from "./db";
import {
  calculateWellnessScore,
  getFlagReasons,
  PACKAGE_TYPES,
  PAIN_STATUS,
  SESSION_STATUS,
  USER_ROLES,
  VALIDITY_TYPES
} from "./wellness";
import bcrypt from "bcryptjs";

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1)
});

const optionalText = z.preprocess(
  (value) => (typeof value === "string" && value.trim() === "" ? undefined : value),
  z.string().trim().max(500).optional()
);

const wellnessSchema = z
  .object({
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Choose a valid date."),
    sleepDuration: z.coerce.number().min(0, "Sleep cannot be negative.").max(24, "Sleep must be 24 hours or less."),
    sleepQuality: z.coerce.number().int().min(1).max(5),
    fatigue: z.coerce.number().int().min(1).max(5),
    muscleSoreness: z.coerce.number().int().min(1).max(5),
    stress: z.coerce.number().int().min(1).max(5),
    mood: z.coerce.number().int().min(1).max(5),
    motivation: z.coerce.number().int().min(1).max(5),
    painStatus: z.enum([PAIN_STATUS.NONE, PAIN_STATUS.MILD, PAIN_STATUS.MODERATE, PAIN_STATUS.SEVERE]),
    painLocation: optionalText,
    menstrualCycleStatus: optionalText,
    trainingPlannedToday: z.enum(["yes", "no"]),
    notes: optionalText
  })
  .refine((data) => data.painStatus === PAIN_STATUS.NONE || Boolean(data.painLocation), {
    message: "Add a pain location when pain is reported.",
    path: ["painLocation"]
  });

export type WellnessFormState = {
  message: string;
  errors?: Record<string, string[]>;
} | null;

export type LoginFormState = {
  message: string;
} | null;

export type BasicFormState = {
  message: string;
  ok?: boolean;
  errors?: Record<string, string[] | undefined>;
} | null;

const createCoachSchema = z.object({
  name: z.string().trim().min(2),
  email: z.string().email(),
  password: z.string().min(6),
  title: optionalText
});

const createAthleteSchema = z.object({
  firstName: z.string().trim().min(1),
  lastName: z.string().trim().min(1),
  email: z.string().email(),
  password: z.string().min(6),
  sport: z.string().trim().min(1),
  position: optionalText,
  team: z.string().trim().min(1),
  primaryCoachId: z.string().min(1)
});

const packageSchema = z.object({
  packageId: optionalText,
  athleteId: z.string().min(1),
  coachId: z.string().min(1),
  name: z.string().trim().min(2),
  amountInr: z.coerce.number().int().min(0),
  totalSessions: z.coerce.number().int().min(1),
  packageType: z.enum([PACKAGE_TYPES.IN_PERSON, PACKAGE_TYPES.ONLINE, PACKAGE_TYPES.HYBRID]),
  validityType: z.enum([
    VALIDITY_TYPES.MONTHLY,
    VALIDITY_TYPES.QUARTERLY,
    VALIDITY_TYPES.HALF_YEARLY,
    VALIDITY_TYPES.ANNUALLY,
    VALIDITY_TYPES.CUSTOM
  ]),
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  notes: optionalText
});

const sessionSchema = z.object({
  packageId: z.string().min(1),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  sessionType: z.enum([PACKAGE_TYPES.IN_PERSON, PACKAGE_TYPES.ONLINE, PACKAGE_TYPES.HYBRID]),
  status: z.enum([SESSION_STATUS.COMPLETED, SESSION_STATUS.CANCELLED, SESSION_STATUS.MISSED]),
  notes: optionalText
});

const noteSchema = z.object({
  athleteId: z.string().min(1),
  note: z.string().trim().min(2).max(500)
});

const rulesSchema = z.object({
  wellnessDropPercent: z.coerce.number().int().min(1).max(90),
  lowSleepHours: z.coerce.number().min(1).max(24),
  fatigueThreshold: z.coerce.number().int().min(1).max(5),
  sorenessThreshold: z.coerce.number().int().min(1).max(5),
  flagModeratePain: z.preprocess((value) => value === "on", z.boolean()),
  flagSeverePain: z.preprocess((value) => value === "on", z.boolean())
});

function formErrors(error: z.ZodError) {
  return error.flatten().fieldErrors;
}

function parseDateInput(value: string) {
  return new Date(`${value}T00:00:00`);
}

export async function loginAction(_: LoginFormState, formData: FormData): Promise<LoginFormState> {
  const parsed = loginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password")
  });

  if (!parsed.success) {
    return { message: "Enter a valid email and password." };
  }

  const result = await login(parsed.data.email, parsed.data.password);
  if (!result.ok) return { message: result.message };

  redirect(redirectForRole(result.role));
}

export async function logoutAction() {
  await logout();
  redirect("/login");
}

export async function saveWellnessAction(_: WellnessFormState, formData: FormData): Promise<WellnessFormState> {
  const user = await requireUser(USER_ROLES.ATHLETE);

  if (!user.athlete) {
    return { message: "This account is missing an athlete profile." };
  }

  const parsed = wellnessSchema.safeParse({
    date: formData.get("date"),
    sleepDuration: formData.get("sleepDuration"),
    sleepQuality: formData.get("sleepQuality"),
    fatigue: formData.get("fatigue"),
    muscleSoreness: formData.get("muscleSoreness"),
    stress: formData.get("stress"),
    mood: formData.get("mood"),
    motivation: formData.get("motivation"),
    painStatus: formData.get("painStatus"),
    painLocation: formData.get("painLocation"),
    menstrualCycleStatus: formData.get("menstrualCycleStatus"),
    trainingPlannedToday: formData.get("trainingPlannedToday"),
    notes: formData.get("notes")
  });

  if (!parsed.success) {
    return {
      message: "Check the highlighted fields and try again.",
      errors: parsed.error.flatten().fieldErrors
    };
  }

  const data = parsed.data;
  const date = new Date(`${data.date}T00:00:00`);
  const sevenDaysBefore = new Date(date);
  sevenDaysBefore.setDate(sevenDaysBefore.getDate() - 7);

  const recentSubmissions = await prisma.wellnessSubmission.findMany({
    where: {
      athleteId: user.athlete.id,
      date: {
        gte: sevenDaysBefore,
        lt: date
      }
    },
    select: { wellnessScore: true }
  });

  const sevenDayAverage =
    recentSubmissions.length > 0
      ? recentSubmissions.reduce((sum, item) => sum + item.wellnessScore, 0) / recentSubmissions.length
      : null;

  const rules = await prisma.wellnessRuleSettings.upsert({
    where: { id: "global" },
    update: {},
    create: { id: "global" }
  });

  const wellnessScore = calculateWellnessScore(data);
  const flags = getFlagReasons({
    wellnessScore,
    sevenDayAverage,
    sleepDuration: data.sleepDuration,
    fatigue: data.fatigue,
    muscleSoreness: data.muscleSoreness,
    painStatus: data.painStatus,
    rules
  });

  const submission = await prisma.wellnessSubmission.upsert({
    where: {
      athleteId_date: {
        athleteId: user.athlete.id,
        date
      }
    },
    create: {
      athleteId: user.athlete.id,
      date,
      sleepDuration: data.sleepDuration,
      sleepQuality: data.sleepQuality,
      fatigue: data.fatigue,
      muscleSoreness: data.muscleSoreness,
      stress: data.stress,
      mood: data.mood,
      motivation: data.motivation,
      painStatus: data.painStatus,
      painLocation: data.painStatus === PAIN_STATUS.NONE ? null : data.painLocation,
      menstrualCycleStatus: data.menstrualCycleStatus,
      trainingPlannedToday: data.trainingPlannedToday === "yes",
      notes: data.notes,
      wellnessScore
    },
    update: {
      sleepDuration: data.sleepDuration,
      sleepQuality: data.sleepQuality,
      fatigue: data.fatigue,
      muscleSoreness: data.muscleSoreness,
      stress: data.stress,
      mood: data.mood,
      motivation: data.motivation,
      painStatus: data.painStatus,
      painLocation: data.painStatus === PAIN_STATUS.NONE ? null : data.painLocation,
      menstrualCycleStatus: data.menstrualCycleStatus,
      trainingPlannedToday: data.trainingPlannedToday === "yes",
      notes: data.notes,
      wellnessScore
    }
  });

  await prisma.wellnessFlag.deleteMany({
    where: { submissionId: submission.id }
  });

  if (flags.length > 0) {
    await prisma.wellnessFlag.createMany({
      data: flags.map((flag) => ({
        submissionId: submission.id,
        athleteId: user.athlete!.id,
        reason: flag.reason,
        message: flag.message
      }))
    });
  }

  revalidatePath("/athlete/dashboard");
  revalidatePath("/coach/dashboard");
  redirect("/athlete/dashboard?submitted=1");
}

export async function createCoachAction(_: BasicFormState, formData: FormData): Promise<BasicFormState> {
  await requireUser(USER_ROLES.ADMIN);
  const parsed = createCoachSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { message: "Check the coach details.", errors: formErrors(parsed.error) };

  try {
    const passwordHash = await bcrypt.hash(parsed.data.password, 10);
    await prisma.user.create({
      data: {
        name: parsed.data.name,
        email: parsed.data.email.toLowerCase().trim(),
        passwordHash,
        role: USER_ROLES.COACH,
        coachProfile: { create: { title: parsed.data.title } }
      }
    });
    revalidatePath("/admin/dashboard");
    return { message: "Coach account created.", ok: true };
  } catch {
    return { message: "Could not create coach. The email may already exist." };
  }
}

export async function createAthleteAction(_: BasicFormState, formData: FormData): Promise<BasicFormState> {
  await requireUser(USER_ROLES.ADMIN);
  const parsed = createAthleteSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { message: "Check the athlete details.", errors: formErrors(parsed.error) };

  try {
    const passwordHash = await bcrypt.hash(parsed.data.password, 10);
    await prisma.user.create({
      data: {
        name: `${parsed.data.firstName} ${parsed.data.lastName}`,
        email: parsed.data.email.toLowerCase().trim(),
        passwordHash,
        role: USER_ROLES.ATHLETE,
        athlete: {
          create: {
            firstName: parsed.data.firstName,
            lastName: parsed.data.lastName,
            sport: parsed.data.sport,
            position: parsed.data.position,
            team: parsed.data.team,
            primaryCoachId: parsed.data.primaryCoachId
          }
        }
      }
    });
    revalidatePath("/admin/dashboard");
    revalidatePath("/coach/dashboard");
    return { message: "Athlete account created.", ok: true };
  } catch {
    return { message: "Could not create athlete. The email may already exist." };
  }
}

export async function savePackageAction(_: BasicFormState, formData: FormData): Promise<BasicFormState> {
  const user = await requireUser([USER_ROLES.COACH, USER_ROLES.ADMIN]);
  const parsed = packageSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { message: "Check the package details.", errors: formErrors(parsed.error) };

  const athlete = await prisma.athlete.findUnique({ where: { id: parsed.data.athleteId } });
  if (!athlete) return { message: "Athlete not found." };
  if (user.role === USER_ROLES.COACH && athlete.primaryCoachId !== user.coachProfile?.id) {
    return { message: "You can only manage packages for assigned athletes." };
  }
  if (parsed.data.packageId) {
    const existingPackage = await prisma.trainingPackage.findUnique({ where: { id: parsed.data.packageId } });
    if (!existingPackage || existingPackage.athleteId !== athlete.id) return { message: "Package not found for this athlete." };
  }

  const packageData = {
    athleteId: parsed.data.athleteId,
    coachId: user.role === USER_ROLES.COACH ? user.coachProfile!.id : parsed.data.coachId,
    name: parsed.data.name,
    amountInr: parsed.data.amountInr,
    totalSessions: parsed.data.totalSessions,
    packageType: parsed.data.packageType,
    validityType: parsed.data.validityType,
    startDate: parseDateInput(parsed.data.startDate),
    endDate: parseDateInput(parsed.data.endDate),
    notes: parsed.data.notes
  };

  if (parsed.data.packageId) {
    await prisma.trainingPackage.update({
      where: { id: parsed.data.packageId },
      data: packageData
    });
  } else {
    await prisma.trainingPackage.create({ data: packageData });
  }

  revalidatePath(`/coach/athletes/${parsed.data.athleteId}`);
  revalidatePath("/coach/team");
  if (parsed.data.packageId) revalidatePath(`/coach/packages/${parsed.data.packageId}`);
  return { message: "Training package saved.", ok: true };
}

export async function logPackageSessionAction(_: BasicFormState, formData: FormData): Promise<BasicFormState> {
  const user = await requireUser([USER_ROLES.COACH, USER_ROLES.ADMIN]);
  const parsed = sessionSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { message: "Check the session details.", errors: formErrors(parsed.error) };

  const pkg = await prisma.trainingPackage.findUnique({
    where: { id: parsed.data.packageId },
    include: { athlete: true }
  });
  if (!pkg) return { message: "Package not found." };
  if (user.role === USER_ROLES.COACH && pkg.athlete.primaryCoachId !== user.coachProfile?.id) {
    return { message: "You can only log sessions for assigned athletes." };
  }

  await prisma.packageSession.create({
    data: {
      packageId: parsed.data.packageId,
      coachId: user.role === USER_ROLES.COACH ? user.coachProfile!.id : pkg.coachId,
      date: parseDateInput(parsed.data.date),
      sessionType: parsed.data.sessionType,
      status: parsed.data.status,
      notes: parsed.data.notes
    }
  });

  revalidatePath(`/coach/packages/${pkg.id}`);
  revalidatePath(`/coach/athletes/${pkg.athleteId}`);
  return { message: "Session logged.", ok: true };
}

export async function addCoachNoteAction(_: BasicFormState, formData: FormData): Promise<BasicFormState> {
  const user = await requireUser([USER_ROLES.COACH, USER_ROLES.ADMIN]);
  const parsed = noteSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { message: "Add a note before saving.", errors: formErrors(parsed.error) };

  const athlete = await prisma.athlete.findUnique({ where: { id: parsed.data.athleteId } });
  if (!athlete) return { message: "Athlete not found." };
  if (user.role === USER_ROLES.COACH && athlete.primaryCoachId !== user.coachProfile?.id) {
    return { message: "You can only add notes for assigned athletes." };
  }

  await prisma.coachNote.create({
    data: {
      athleteId: athlete.id,
      coachName: user.name,
      note: parsed.data.note
    }
  });

  revalidatePath(`/coach/athletes/${athlete.id}`);
  return { message: "Note saved.", ok: true };
}

export async function saveRulesAction(_: BasicFormState, formData: FormData): Promise<BasicFormState> {
  await requireUser(USER_ROLES.ADMIN);
  const parsed = rulesSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { message: "Check rule settings.", errors: formErrors(parsed.error) };

  await prisma.wellnessRuleSettings.upsert({
    where: { id: "global" },
    update: parsed.data,
    create: { id: "global", ...parsed.data }
  });

  revalidatePath("/admin/dashboard");
  return { message: "Wellness rules updated.", ok: true };
}
