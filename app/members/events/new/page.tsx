import type { Metadata } from "next";
import { requireMember } from "@/lib/members/dal";
import { EVENT_TYPES } from "@/lib/members/member-actions";
import { SubmitEventForm } from "./SubmitEventForm";

export const metadata: Metadata = { title: "Submit an Event" };

export default async function SubmitEventPage() {
  await requireMember();
  return (
    <div className="mx-auto max-w-xl">
      <p className="text-xs font-bold uppercase tracking-[0.2em] text-navy/50">Chapter Calendar</p>
      <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-navy">Submit an Event</h1>
      <p className="mt-2 text-navy/60">
        Chapter leadership reviews all submitted events before they go live on the calendar.
      </p>
      <div className="mt-8">
        <SubmitEventForm eventTypes={[...EVENT_TYPES]} />
      </div>
    </div>
  );
}
