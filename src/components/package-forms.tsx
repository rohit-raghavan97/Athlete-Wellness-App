"use client";

import { useActionState } from "react";
import { CalendarPlus, PackagePlus, Save } from "lucide-react";
import { addCoachNoteAction, logPackageSessionAction, savePackageAction } from "@/lib/actions";
import { PACKAGE_TYPES, SESSION_STATUS, VALIDITY_TYPES } from "@/lib/wellness";
import { ActionMessage } from "./action-message";

type CoachOption = { id: string; name: string };
type PackageOption = { id: string; name: string };
type PackageDefaults = {
  id?: string;
  name?: string;
  amountInr?: number;
  totalSessions?: number;
  packageType?: string;
  validityType?: string;
  startDate?: string;
  endDate?: string;
  notes?: string | null;
};

const inputClass =
  "mt-2 w-full rounded-lg border border-line bg-white px-3 py-3 text-base outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/20";

function todayInput() {
  return new Date().toISOString().slice(0, 10);
}

export function PackageForm({
  athleteId,
  coaches,
  defaultCoachId,
  defaults
}: {
  athleteId: string;
  coaches: CoachOption[];
  defaultCoachId: string;
  defaults?: PackageDefaults;
}) {
  const [state, action, isPending] = useActionState(savePackageAction, null);

  return (
    <form action={action} className="space-y-3">
      <ActionMessage state={state} />
      {defaults?.id ? <input name="packageId" type="hidden" value={defaults.id} /> : null}
      <input name="athleteId" type="hidden" value={athleteId} />
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="text-sm font-medium">Package name<input className={inputClass} name="name" defaultValue={defaults?.name ?? "Personal training package"} /></label>
        <label className="text-sm font-medium">Coach
          <select className={inputClass} name="coachId" defaultValue={defaultCoachId}>
            {coaches.map((coach) => <option key={coach.id} value={coach.id}>{coach.name}</option>)}
          </select>
        </label>
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        <label className="text-sm font-medium">Amount INR<input className={inputClass} name="amountInr" type="number" defaultValue={defaults?.amountInr ?? 12000} /></label>
        <label className="text-sm font-medium">Sessions<input className={inputClass} name="totalSessions" type="number" defaultValue={defaults?.totalSessions ?? 12} /></label>
        <label className="text-sm font-medium">Package type
          <select className={inputClass} name="packageType" defaultValue={defaults?.packageType ?? PACKAGE_TYPES.IN_PERSON}>
            <option value={PACKAGE_TYPES.IN_PERSON}>In-person</option>
            <option value={PACKAGE_TYPES.ONLINE}>Online</option>
            <option value={PACKAGE_TYPES.HYBRID}>Hybrid</option>
          </select>
        </label>
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        <label className="text-sm font-medium">Validity
          <select className={inputClass} name="validityType" defaultValue={defaults?.validityType ?? VALIDITY_TYPES.MONTHLY}>
            <option value={VALIDITY_TYPES.MONTHLY}>Monthly</option>
            <option value={VALIDITY_TYPES.QUARTERLY}>Quarterly</option>
            <option value={VALIDITY_TYPES.HALF_YEARLY}>Half-yearly</option>
            <option value={VALIDITY_TYPES.ANNUALLY}>Annually</option>
            <option value={VALIDITY_TYPES.CUSTOM}>Custom</option>
          </select>
        </label>
        <label className="text-sm font-medium">Start date<input className={inputClass} name="startDate" type="date" defaultValue={defaults?.startDate ?? todayInput()} /></label>
        <label className="text-sm font-medium">End date<input className={inputClass} name="endDate" type="date" defaultValue={defaults?.endDate ?? ""} /></label>
      </div>
      <label className="text-sm font-medium">Notes<textarea className={`${inputClass} min-h-24`} name="notes" defaultValue={defaults?.notes ?? ""} /></label>
      <button className="inline-flex items-center gap-2 rounded-lg bg-brand px-4 py-3 font-semibold text-white" disabled={isPending}>
        <PackagePlus size={18} aria-hidden />
        Save package
      </button>
    </form>
  );
}

export function SessionForm({ packages }: { packages: PackageOption[] }) {
  const [state, action, isPending] = useActionState(logPackageSessionAction, null);
  if (packages.length === 0) return <p className="text-sm text-muted">Create a package before logging sessions.</p>;

  return (
    <form action={action} className="space-y-3">
      <ActionMessage state={state} />
      <label className="text-sm font-medium">Package
        <select className={inputClass} name="packageId">{packages.map((pkg) => <option key={pkg.id} value={pkg.id}>{pkg.name}</option>)}</select>
      </label>
      <div className="grid gap-3 sm:grid-cols-3">
        <label className="text-sm font-medium">Date<input className={inputClass} name="date" type="date" defaultValue={todayInput()} /></label>
        <label className="text-sm font-medium">Session type
          <select className={inputClass} name="sessionType">
            <option value={PACKAGE_TYPES.IN_PERSON}>In-person</option>
            <option value={PACKAGE_TYPES.ONLINE}>Online</option>
            <option value={PACKAGE_TYPES.HYBRID}>Hybrid</option>
          </select>
        </label>
        <label className="text-sm font-medium">Status
          <select className={inputClass} name="status">
            <option value={SESSION_STATUS.COMPLETED}>Completed</option>
            <option value={SESSION_STATUS.CANCELLED}>Cancelled</option>
            <option value={SESSION_STATUS.MISSED}>Missed</option>
          </select>
        </label>
      </div>
      <label className="text-sm font-medium">Notes<textarea className={`${inputClass} min-h-20`} name="notes" /></label>
      <button className="inline-flex items-center gap-2 rounded-lg bg-brand px-4 py-3 font-semibold text-white" disabled={isPending}>
        <CalendarPlus size={18} aria-hidden />
        Log session
      </button>
    </form>
  );
}

export function CoachNoteForm({ athleteId }: { athleteId: string }) {
  const [state, action, isPending] = useActionState(addCoachNoteAction, null);

  return (
    <form action={action} className="space-y-3">
      <ActionMessage state={state} />
      <input name="athleteId" type="hidden" value={athleteId} />
      <label className="text-sm font-medium">New observation<textarea className={`${inputClass} min-h-24`} name="note" /></label>
      <button className="inline-flex items-center gap-2 rounded-lg bg-brand px-4 py-3 font-semibold text-white" disabled={isPending}>
        <Save size={18} aria-hidden />
        Save note
      </button>
    </form>
  );
}
