"use client";

import { useActionState } from "react";
import { Save, UserPlus } from "lucide-react";
import {
  createAthleteAction,
  createCoachAction,
  saveRulesAction,
  type BasicFormState
} from "@/lib/actions";
import { ActionMessage } from "./action-message";

type CoachOption = {
  id: string;
  name: string;
};

type Rules = {
  wellnessDropPercent: number;
  lowSleepHours: number;
  fatigueThreshold: number;
  sorenessThreshold: number;
  flagModeratePain: boolean;
  flagSeverePain: boolean;
};

function ErrorText({ state, name }: { state: BasicFormState; name: string }) {
  const message = state?.errors?.[name]?.[0];
  return message ? <p className="mt-1 text-xs text-danger">{message}</p> : null;
}

const inputClass =
  "mt-2 w-full rounded-lg border border-line bg-white px-3 py-3 text-base outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/20";

export function CreateCoachForm() {
  const [state, action, isPending] = useActionState(createCoachAction, null);

  return (
    <form action={action} className="space-y-3">
      <ActionMessage state={state} />
      <div>
        <label className="text-sm font-medium" htmlFor="coachName">Coach name</label>
        <input className={inputClass} id="coachName" name="name" placeholder="Coach name" />
        <ErrorText name="name" state={state} />
      </div>
      <div>
        <label className="text-sm font-medium" htmlFor="coachEmail">Email</label>
        <input className={inputClass} id="coachEmail" name="email" type="email" />
        <ErrorText name="email" state={state} />
      </div>
      <div>
        <label className="text-sm font-medium" htmlFor="coachPassword">Initial password</label>
        <input className={inputClass} id="coachPassword" name="password" type="password" />
        <ErrorText name="password" state={state} />
      </div>
      <div>
        <label className="text-sm font-medium" htmlFor="coachTitle">Title</label>
        <input className={inputClass} id="coachTitle" name="title" placeholder="Optional" />
      </div>
      <button className="inline-flex items-center gap-2 rounded-lg bg-brand px-4 py-3 font-semibold text-white" disabled={isPending}>
        <UserPlus size={18} aria-hidden />
        Create coach
      </button>
    </form>
  );
}

export function CreateAthleteForm({ coaches }: { coaches: CoachOption[] }) {
  const [state, action, isPending] = useActionState(createAthleteAction, null);

  return (
    <form action={action} className="space-y-3">
      <ActionMessage state={state} />
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label className="text-sm font-medium" htmlFor="firstName">First name</label>
          <input className={inputClass} id="firstName" name="firstName" />
          <ErrorText name="firstName" state={state} />
        </div>
        <div>
          <label className="text-sm font-medium" htmlFor="lastName">Last name</label>
          <input className={inputClass} id="lastName" name="lastName" />
          <ErrorText name="lastName" state={state} />
        </div>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label className="text-sm font-medium" htmlFor="athleteEmail">Email</label>
          <input className={inputClass} id="athleteEmail" name="email" type="email" />
          <ErrorText name="email" state={state} />
        </div>
        <div>
          <label className="text-sm font-medium" htmlFor="athletePassword">Initial password</label>
          <input className={inputClass} id="athletePassword" name="password" type="password" />
          <ErrorText name="password" state={state} />
        </div>
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        <div>
          <label className="text-sm font-medium" htmlFor="sport">Sport</label>
          <input className={inputClass} id="sport" name="sport" />
        </div>
        <div>
          <label className="text-sm font-medium" htmlFor="position">Position</label>
          <input className={inputClass} id="position" name="position" placeholder="Optional" />
        </div>
        <div>
          <label className="text-sm font-medium" htmlFor="team">Team</label>
          <input className={inputClass} id="team" name="team" defaultValue="Northside Elite" />
        </div>
      </div>
      <div>
        <label className="text-sm font-medium" htmlFor="primaryCoachId">Primary coach</label>
        <select className={inputClass} id="primaryCoachId" name="primaryCoachId">
          {coaches.map((coach) => (
            <option key={coach.id} value={coach.id}>{coach.name}</option>
          ))}
        </select>
        <ErrorText name="primaryCoachId" state={state} />
      </div>
      <button className="inline-flex items-center gap-2 rounded-lg bg-brand px-4 py-3 font-semibold text-white" disabled={isPending}>
        <UserPlus size={18} aria-hidden />
        Create athlete
      </button>
    </form>
  );
}

export function RulesForm({ rules }: { rules: Rules }) {
  const [state, action, isPending] = useActionState(saveRulesAction, null);

  return (
    <form action={action} className="grid gap-3 sm:grid-cols-2">
      <ActionMessage state={state} />
      <label className="text-sm font-medium">
        Wellness drop %
        <input className={inputClass} defaultValue={rules.wellnessDropPercent} name="wellnessDropPercent" type="number" />
      </label>
      <label className="text-sm font-medium">
        Low sleep hours
        <input className={inputClass} defaultValue={rules.lowSleepHours} name="lowSleepHours" step="0.25" type="number" />
      </label>
      <label className="text-sm font-medium">
        Fatigue threshold
        <input className={inputClass} defaultValue={rules.fatigueThreshold} max="5" min="1" name="fatigueThreshold" type="number" />
      </label>
      <label className="text-sm font-medium">
        Soreness threshold
        <input className={inputClass} defaultValue={rules.sorenessThreshold} max="5" min="1" name="sorenessThreshold" type="number" />
      </label>
      <label className="flex items-center gap-2 text-sm font-medium">
        <input defaultChecked={rules.flagModeratePain} name="flagModeratePain" type="checkbox" />
        Flag moderate pain
      </label>
      <label className="flex items-center gap-2 text-sm font-medium">
        <input defaultChecked={rules.flagSeverePain} name="flagSeverePain" type="checkbox" />
        Flag severe pain
      </label>
      <button className="inline-flex w-fit items-center gap-2 rounded-lg bg-brand px-4 py-3 font-semibold text-white" disabled={isPending}>
        <Save size={18} aria-hidden />
        Save rules
      </button>
    </form>
  );
}
