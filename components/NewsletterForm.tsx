"use client";

import { useActionState } from "react";
import { subscribe } from "@/lib/newsletter";

type Tone = "navy" | "light";

export function NewsletterForm({ tone }: { tone: Tone }) {
  const [state, action, pending] = useActionState(subscribe, undefined);
  const input = `w-full rounded-xl border-2 bg-white px-4 py-3 text-base text-navy placeholder:text-navy/50 focus:border-teal focus:outline-none ${tone === "navy" ? "border-white" : "border-faint"}`;

  if (state?.ok) {
    return <p role="status" className={`rounded-xl px-4 py-3 font-bold ${tone === "navy" ? "bg-white/10 text-white" : "bg-teal/10 text-tealink"}`}>{state.ok}</p>;
  }
  return (
    <form action={action} className="grid gap-3 sm:grid-cols-[1fr_1fr_auto]">
      <label className="sr-only" htmlFor={`nl-email-${tone}`}>Email</label>
      <input id={`nl-email-${tone}`} name="email" type="email" required autoComplete="email" placeholder="Your email" className={input} />
      <label className="sr-only" htmlFor={`nl-name-${tone}`}>Name</label>
      <input id={`nl-name-${tone}`} name="name" autoComplete="name" placeholder="Your name" className={input} />
      <input name="company" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" />
      <button disabled={pending} className="rounded-full bg-redink px-7 py-3 text-base font-bold text-white transition-colors hover:bg-[#b30000] disabled:opacity-60">
        {pending ? "Adding…" : "Subscribe"}
      </button>
      {state?.error && <p className={`text-sm font-semibold sm:col-span-3 ${tone === "navy" ? "text-white" : "text-redink"}`}>{state.error}</p>}
    </form>
  );
}
