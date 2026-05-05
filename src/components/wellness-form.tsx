"use client";

import { useActionState } from "react";
import { Save } from "lucide-react";
import { saveWellnessAction, type WellnessFormState } from "@/lib/actions";
import { PAIN_STATUS } from "@/lib/wellness";

type WellnessFormProps = {
  defaultValues: {
    date: string;
    sleepDuration?: number;
    sleepQuality?: number;
    fatigue?: number;
    muscleSoreness?: number;
    stress?: number;
    mood?: number;
    motivation?: number;
    painStatus?: string;
    painLocation?: string | null;
    menstrualCycleStatus?: string | null;
    trainingPlannedToday?: boolean;
    notes?: string | null;
  };
};

const ratingFields = [
  { name: "sleepQuality", label: "Sleep quality", low: "Poor", high: "Excellent" },
  { name: "fatigue", label: "Fatigue", low: "Low", high: "High" },
  { name: "muscleSoreness", label: "Muscle soreness", low: "Low", high: "High" },
  { name: "stress", label: "Stress", low: "Low", high: "High" },
  { name: "mood", label: "Mood", low: "Low", high: "Great" },
  { name: "motivation", label: "Motivation/readiness", low: "Low", high: "High" }
] as const;

function FieldError({ state, name }: { state: WellnessFormState; name: string }) {
  const message = state?.errors?.[name]?.[0];
  return message ? <p className="mt-2 text-sm text-danger">{message}</p> : null;
}

function RatingSelect({
  name,
  label,
  low,
  high,
  defaultValue,
  state
}: {
  name: string;
  label: string;
  low: string;
  high: string;
  defaultValue?: number;
  state: WellnessFormState;
}) {
  return (
    <div>
      <label className="text-sm font-medium text-ink" htmlFor={name}>
        {label}
      </label>
      <select
        className="mt-2 w-full rounded-lg border border-line bg-white px-3 py-3 text-base outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/20"
        defaultValue={defaultValue ?? 3}
        id={name}
        name={name}
      >
        {[1, 2, 3, 4, 5].map((value) => (
          <option key={value} value={value}>
            {value} {value === 1 ? `- ${low}` : value === 5 ? `- ${high}` : ""}
          </option>
        ))}
      </select>
      <FieldError name={name} state={state} />
    </div>
  );
}

export function WellnessForm({ defaultValues }: WellnessFormProps) {
  const [state, action, isPending] = useActionState(saveWellnessAction, null);

  return (
    <form action={action} className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="text-sm font-medium text-ink" htmlFor="date">
            Date
          </label>
          <input
            className="mt-2 w-full rounded-lg border border-line bg-white px-3 py-3 text-base outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/20"
            defaultValue={defaultValues.date}
            id="date"
            name="date"
            type="date"
          />
          <FieldError name="date" state={state} />
        </div>
        <div>
          <label className="text-sm font-medium text-ink" htmlFor="sleepDuration">
            Sleep duration
          </label>
          <div className="mt-2 flex rounded-lg border border-line bg-white focus-within:border-brand focus-within:ring-2 focus-within:ring-brand/20">
            <input
              className="min-w-0 flex-1 rounded-l-lg px-3 py-3 text-base outline-none"
              defaultValue={defaultValues.sleepDuration ?? 7}
              id="sleepDuration"
              min="0"
              name="sleepDuration"
              step="0.25"
              type="number"
            />
            <span className="flex items-center rounded-r-lg bg-panel px-3 text-sm text-muted">hours</span>
          </div>
          <FieldError name="sleepDuration" state={state} />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {ratingFields.map((field) => (
          <RatingSelect
            defaultValue={defaultValues[field.name]}
            high={field.high}
            key={field.name}
            label={field.label}
            low={field.low}
            name={field.name}
            state={state}
          />
        ))}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="text-sm font-medium text-ink" htmlFor="painStatus">
            Pain/injury status
          </label>
          <select
            className="mt-2 w-full rounded-lg border border-line bg-white px-3 py-3 text-base outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/20"
            defaultValue={defaultValues.painStatus ?? PAIN_STATUS.NONE}
            id="painStatus"
            name="painStatus"
          >
            <option value={PAIN_STATUS.NONE}>None</option>
            <option value={PAIN_STATUS.MILD}>Mild</option>
            <option value={PAIN_STATUS.MODERATE}>Moderate</option>
            <option value={PAIN_STATUS.SEVERE}>Severe</option>
          </select>
          <FieldError name="painStatus" state={state} />
        </div>
        <div>
          <label className="text-sm font-medium text-ink" htmlFor="painLocation">
            Pain location
          </label>
          <input
            className="mt-2 w-full rounded-lg border border-line bg-white px-3 py-3 text-base outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/20"
            defaultValue={defaultValues.painLocation ?? ""}
            id="painLocation"
            name="painLocation"
            placeholder="Optional if no pain"
            type="text"
          />
          <FieldError name="painLocation" state={state} />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="text-sm font-medium text-ink" htmlFor="menstrualCycleStatus">
            Menstrual cycle status
          </label>
          <input
            className="mt-2 w-full rounded-lg border border-line bg-white px-3 py-3 text-base outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/20"
            defaultValue={defaultValues.menstrualCycleStatus ?? ""}
            id="menstrualCycleStatus"
            name="menstrualCycleStatus"
            placeholder="Optional"
            type="text"
          />
          <FieldError name="menstrualCycleStatus" state={state} />
        </div>
        <div>
          <label className="text-sm font-medium text-ink" htmlFor="trainingPlannedToday">
            Training planned today
          </label>
          <select
            className="mt-2 w-full rounded-lg border border-line bg-white px-3 py-3 text-base outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/20"
            defaultValue={defaultValues.trainingPlannedToday === false ? "no" : "yes"}
            id="trainingPlannedToday"
            name="trainingPlannedToday"
          >
            <option value="yes">Yes</option>
            <option value="no">No</option>
          </select>
          <FieldError name="trainingPlannedToday" state={state} />
        </div>
      </div>

      <div>
        <label className="text-sm font-medium text-ink" htmlFor="notes">
          Notes
        </label>
        <textarea
          className="mt-2 min-h-28 w-full rounded-lg border border-line bg-white px-3 py-3 text-base outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/20"
          defaultValue={defaultValues.notes ?? ""}
          id="notes"
          name="notes"
          placeholder="Anything coaches should know today?"
        />
        <FieldError name="notes" state={state} />
      </div>

      {state?.message ? <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-danger">{state.message}</p> : null}

      <button
        className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-brand px-4 py-3 font-semibold text-white transition hover:bg-brandDark disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
        disabled={isPending}
        type="submit"
      >
        <Save size={18} aria-hidden />
        {isPending ? "Saving" : "Save check-in"}
      </button>
    </form>
  );
}
