"use client";

import { useActionState } from "react";
import { submitEvent } from "@/lib/members/member-actions";
import { inputClass } from "@/components/members/fields";

export function SubmitEventForm({ eventTypes }: { eventTypes: string[] }) {
  const [state, action, pending] = useActionState(submitEvent, undefined);

  if (state?.ok) {
    return (
      <div className="rounded-2xl bg-tealink/10 p-6 text-tealink">
        <p className="font-bold">{state.ok}</p>
      </div>
    );
  }

  return (
    <form action={action} className="space-y-5">
      {state?.error && (
        <p className="rounded-xl bg-redink/10 px-4 py-3 text-sm font-semibold text-redink">{state.error}</p>
      )}
      <label className="block">
        <span className="text-sm font-bold uppercase tracking-wider text-navy/55">Event type</span>
        <select name="event_type" required className={`${inputClass} mt-1`}>
          <option value="">Select a type…</option>
          {eventTypes.map((t) => <option key={t} value={t}>{t}</option>)}
        </select>
      </label>
      <label className="block">
        <span className="text-sm font-bold uppercase tracking-wider text-navy/55">Title</span>
        <input name="title" required className={`${inputClass} mt-1`} placeholder="e.g. After-Hours Mixer at my shop" />
      </label>
      <label className="block">
        <span className="text-sm font-bold uppercase tracking-wider text-navy/55">Date</span>
        <input name="meets_on" type="date" required className={`${inputClass} mt-1`} />
      </label>
      <label className="block">
        <span className="text-sm font-bold uppercase tracking-wider text-navy/55">Location <span className="font-normal normal-case text-navy/40">(optional)</span></span>
        <input name="location" className={`${inputClass} mt-1`} placeholder="Address or venue name" />
      </label>
      <label className="block">
        <span className="text-sm font-bold uppercase tracking-wider text-navy/55">Description <span className="font-normal normal-case text-navy/40">(optional)</span></span>
        <textarea name="description" rows={3} className={`${inputClass} mt-1`} placeholder="What's happening, who it's for, what to bring…" />
      </label>
      <button type="submit" disabled={pending}
        className="rounded-full bg-navy px-7 py-3 font-bold text-white hover:bg-blue disabled:opacity-50">
        {pending ? "Submitting…" : "Submit for review"}
      </button>
    </form>
  );
}
