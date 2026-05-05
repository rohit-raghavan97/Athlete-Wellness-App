import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import {
  calculateWellnessScore,
  getFlagReasons,
  PACKAGE_TYPES,
  PAIN_STATUS,
  SESSION_STATUS,
  USER_ROLES,
  VALIDITY_TYPES
} from "../src/lib/wellness";

const prisma = new PrismaClient();
const password = "password123";

const athletes = [
  { email: "ava.runner@example.com", name: "Ava Runner", firstName: "Ava", lastName: "Runner", sport: "Track", position: "800m", team: "Northside Elite" },
  { email: "maya.guard@example.com", name: "Maya Guard", firstName: "Maya", lastName: "Guard", sport: "Basketball", position: "Guard", team: "Northside Elite" },
  { email: "leo.striker@example.com", name: "Leo Striker", firstName: "Leo", lastName: "Striker", sport: "Soccer", position: "Forward", team: "Northside Elite" }
];

function daysAgo(days: number) {
  const date = new Date();
  date.setHours(0, 0, 0, 0);
  date.setDate(date.getDate() - days);
  return date;
}

function daysFromNow(days: number) {
  const date = new Date();
  date.setHours(0, 0, 0, 0);
  date.setDate(date.getDate() + days);
  return date;
}

async function main() {
  await prisma.packageSession.deleteMany();
  await prisma.trainingPackage.deleteMany();
  await prisma.wellnessRuleSettings.deleteMany();
  await prisma.wellnessFlag.deleteMany();
  await prisma.coachNote.deleteMany();
  await prisma.wellnessSubmission.deleteMany();
  await prisma.athlete.deleteMany();
  await prisma.coachProfile.deleteMany();
  await prisma.user.deleteMany();

  const passwordHash = await bcrypt.hash(password, 10);

  await prisma.wellnessRuleSettings.create({
    data: {
      id: "global",
      wellnessDropPercent: 20,
      lowSleepHours: 6,
      fatigueThreshold: 4,
      sorenessThreshold: 4,
      flagModeratePain: true,
      flagSeverePain: true
    }
  });

  await prisma.user.create({
    data: {
      email: "admin@example.com",
      name: "Admin User",
      passwordHash,
      role: USER_ROLES.ADMIN
    }
  });

  const coachUser = await prisma.user.create({
    data: {
      email: "coach@example.com",
      name: "Coach Taylor",
      passwordHash,
      role: USER_ROLES.COACH,
      coachProfile: { create: { title: "Head Coach" } }
    },
    include: { coachProfile: true }
  });

  const coach = coachUser.coachProfile!;

  for (const athlete of athletes) {
    const user = await prisma.user.create({
      data: {
        email: athlete.email,
        name: athlete.name,
        passwordHash,
        role: USER_ROLES.ATHLETE,
        athlete: {
          create: {
            firstName: athlete.firstName,
            lastName: athlete.lastName,
            sport: athlete.sport,
            position: athlete.position,
            team: athlete.team,
            primaryCoachId: coach.id
          }
        }
      },
      include: { athlete: true }
    });

    if (!user.athlete) continue;

    const recentScores: number[] = [];
    for (let day = 13; day >= 0; day -= 1) {
      const isToday = day === 0;
      const index = athletes.indexOf(athlete);
      const fatigue = isToday && index === 1 ? 5 : Math.min(5, 2 + ((day + index) % 3));
      const muscleSoreness = isToday && index === 2 ? 4 : Math.min(5, 2 + ((day + 1) % 2));
      const sleepDuration = isToday && index === 0 ? 5.5 : 6.5 + ((day + index) % 3) * 0.4;
      const painStatus = isToday && index === 2 ? PAIN_STATUS.MODERATE : PAIN_STATUS.NONE;
      const values = {
        sleepQuality: 3 + ((day + index) % 3),
        fatigue,
        muscleSoreness,
        stress: 2 + ((day + index) % 4),
        mood: 3 + ((day + 2) % 3),
        motivation: 3 + ((day + index + 1) % 3)
      };
      const wellnessScore = calculateWellnessScore(values);
      const sevenDayAverage = recentScores.length
        ? recentScores.slice(-7).reduce((sum, score) => sum + score, 0) / Math.min(recentScores.length, 7)
        : null;

      const submission = await prisma.wellnessSubmission.create({
        data: {
          athleteId: user.athlete.id,
          date: daysAgo(day),
          sleepDuration,
          ...values,
          painStatus,
          painLocation: painStatus === PAIN_STATUS.NONE ? null : "Right hamstring",
          menstrualCycleStatus: index === 1 ? "Not disclosed" : null,
          trainingPlannedToday: true,
          notes: isToday ? "Demo submission for coach dashboard." : null,
          wellnessScore
        }
      });

      const flags = getFlagReasons({ wellnessScore, sevenDayAverage, sleepDuration, fatigue, muscleSoreness, painStatus });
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

      recentScores.push(wellnessScore);
    }

    const pkg = await prisma.trainingPackage.create({
      data: {
        athleteId: user.athlete.id,
        coachId: coach.id,
        name: "Strength and conditioning",
        amountInr: 12000 + athletes.indexOf(athlete) * 2500,
        totalSessions: 12,
        packageType: athletes.indexOf(athlete) === 1 ? PACKAGE_TYPES.HYBRID : PACKAGE_TYPES.IN_PERSON,
        validityType: VALIDITY_TYPES.MONTHLY,
        startDate: daysAgo(10),
        endDate: daysFromNow(20),
        notes: "Demo package for CRM tracking."
      }
    });

    const sessionRows: Array<{
      packageId: string;
      coachId: string;
      date: Date;
      sessionType: string;
      status: string;
      notes: string;
    }> = [8, 5, 2].map((days) => ({
        packageId: pkg.id,
        coachId: coach.id,
        date: daysAgo(days),
        sessionType: pkg.packageType,
        status: SESSION_STATUS.COMPLETED,
        notes: "Completed demo training session."
      }));

    sessionRows.push({
      packageId: pkg.id,
      coachId: coach.id,
      date: daysFromNow(3 + athletes.indexOf(athlete)),
      sessionType: pkg.packageType,
      status: SESSION_STATUS.SCHEDULED,
      notes: "Upcoming demo training session."
    });

    await prisma.packageSession.createMany({
      data: sessionRows
    });

    await prisma.coachNote.create({
      data: {
        athleteId: user.athlete.id,
        coachName: "Coach Taylor",
        note: "Monitor recovery response and compare with training load this week."
      }
    });
  }

  console.log("Seeded demo users:");
  console.log("Admin: admin@example.com / password123");
  console.log("Coach: coach@example.com / password123");
  console.log("Athletes: ava.runner@example.com, maya.guard@example.com, leo.striker@example.com / password123");
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
