export const USER_ROLES = {
  ATHLETE: "ATHLETE",
  COACH: "COACH",
  ADMIN: "ADMIN"
} as const;

export const PAIN_STATUS = {
  NONE: "NONE",
  MILD: "MILD",
  MODERATE: "MODERATE",
  SEVERE: "SEVERE"
} as const;

export const FLAG_REASONS = {
  WELLNESS_DROP: "WELLNESS_DROP",
  PAIN_STATUS: "PAIN_STATUS",
  LOW_SLEEP: "LOW_SLEEP",
  FATIGUE_OR_SORENESS: "FATIGUE_OR_SORENESS"
} as const;

export const PACKAGE_TYPES = {
  IN_PERSON: "IN_PERSON",
  ONLINE: "ONLINE",
  HYBRID: "HYBRID"
} as const;

export const VALIDITY_TYPES = {
  MONTHLY: "MONTHLY",
  QUARTERLY: "QUARTERLY",
  HALF_YEARLY: "HALF_YEARLY",
  ANNUALLY: "ANNUALLY",
  CUSTOM: "CUSTOM"
} as const;

export const SESSION_STATUS = {
  SCHEDULED: "SCHEDULED",
  COMPLETED: "COMPLETED",
  CANCELLED: "CANCELLED",
  MISSED: "MISSED"
} as const;

export type UserRoleValue = (typeof USER_ROLES)[keyof typeof USER_ROLES];
export type PainStatusValue = (typeof PAIN_STATUS)[keyof typeof PAIN_STATUS];
export type PackageTypeValue = (typeof PACKAGE_TYPES)[keyof typeof PACKAGE_TYPES];
export type ValidityTypeValue = (typeof VALIDITY_TYPES)[keyof typeof VALIDITY_TYPES];

type WellnessInputs = {
  sleepQuality: number;
  fatigue: number;
  muscleSoreness: number;
  stress: number;
  mood: number;
  motivation: number;
};

type FlagInputs = {
  wellnessScore: number;
  sevenDayAverage: number | null;
  sleepDuration: number;
  fatigue: number;
  muscleSoreness: number;
  painStatus: PainStatusValue;
  rules?: WellnessRules;
};

export type WellnessRules = {
  wellnessDropPercent: number;
  lowSleepHours: number;
  fatigueThreshold: number;
  sorenessThreshold: number;
  flagModeratePain: boolean;
  flagSeverePain: boolean;
};

export const DEFAULT_WELLNESS_RULES: WellnessRules = {
  wellnessDropPercent: 20,
  lowSleepHours: 6,
  fatigueThreshold: 4,
  sorenessThreshold: 4,
  flagModeratePain: true,
  flagSeverePain: true
};

export function calculateWellnessScore(input: WellnessInputs) {
  const fatigueInverse = 6 - input.fatigue;
  const sorenessInverse = 6 - input.muscleSoreness;
  const stressInverse = 6 - input.stress;
  const total =
    input.sleepQuality +
    fatigueInverse +
    sorenessInverse +
    stressInverse +
    input.mood +
    input.motivation;

  return Number((total / 6).toFixed(2));
}

export function getFlagReasons(input: FlagInputs) {
  const rules = input.rules ?? DEFAULT_WELLNESS_RULES;
  const flags: Array<{ reason: string; message: string }> = [];

  if (input.sevenDayAverage && input.wellnessScore < input.sevenDayAverage * (1 - rules.wellnessDropPercent / 100)) {
    flags.push({
      reason: FLAG_REASONS.WELLNESS_DROP,
      message: `Wellness score dropped more than ${rules.wellnessDropPercent}% below the recent 7-day average.`
    });
  }

  if (
    (input.painStatus === PAIN_STATUS.MODERATE && rules.flagModeratePain) ||
    (input.painStatus === PAIN_STATUS.SEVERE && rules.flagSeverePain)
  ) {
    flags.push({
      reason: FLAG_REASONS.PAIN_STATUS,
      message: `Pain status is ${input.painStatus.toLowerCase()}.`
    });
  }

  if (input.sleepDuration < rules.lowSleepHours) {
    flags.push({
      reason: FLAG_REASONS.LOW_SLEEP,
      message: `Sleep duration is below ${rules.lowSleepHours} hours.`
    });
  }

  if (input.fatigue >= rules.fatigueThreshold || input.muscleSoreness >= rules.sorenessThreshold) {
    flags.push({
      reason: FLAG_REASONS.FATIGUE_OR_SORENESS,
      message: "Fatigue or muscle soreness is elevated."
    });
  }

  return flags;
}

export function getStatusColor(score: number, flagCount: number) {
  if (flagCount > 0 || score < 3) return "red";
  if (score < 3.75) return "yellow";
  return "green";
}

export function getPackageStatus(input: { endDate: Date; totalSessions: number; completedSessions: number }) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const endDate = new Date(input.endDate);
  endDate.setHours(0, 0, 0, 0);

  if (input.completedSessions >= input.totalSessions) return "used";
  if (endDate < today) return "expired";
  return "active";
}

export function formatPackageType(type: string) {
  return type.toLowerCase().replace("_", "-");
}

export function formatValidity(type: string) {
  return type.toLowerCase().replace("_", " ");
}
