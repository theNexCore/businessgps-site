"use client";

import { createContext, startTransition, useActionState, useContext, useEffect, useRef, type FormEvent, type ReactNode } from "react";
import { useFormStatus } from "react-dom";

import type { FormState } from "@/lib/members/auth-actions";

/** Pending state for forms submitted through onSubmit (useFormStatus only sees `action=` submissions). */
const Pending = createContext(false);

type Action = (state: FormState, form: FormData) => Promise<FormState>;

/** A form bound to a server action that shows its error / success line. */
export function ActionForm({
  action,
  children,
  className = "",
  resetOnSuccess = false,
}: {
  action: Action;
  children: ReactNode;
  className?: string;
  resetOnSuccess?: boolean;
}) {
  const [state, formAction, pending] = useActionState(action, undefined);
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (resetOnSuccess && state?.ok) ref.current?.reset();
    // Same path as the public guest form: Formspree emails it, and the CRM picks it up from Gmail.
    if (state?.crm) {
      const body = new FormData();
      for (const [k, v] of Object.entries(state.crm)) body.append(k, v);
      fetch("https://formspree.io/f/maeydybz", { method: "POST", headers: { Accept: "application/json" }, body }).catch(() => {});
    }
  }, [state, resetOnSuccess]);
  // Submitting through onSubmit instead of action= keeps what was typed when the
  // server sends back an error; React resets action= forms after every submit.
  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget, (e.nativeEvent as SubmitEvent).submitter);
    startTransition(() => formAction(data));
  }
  return (
    <Pending.Provider value={pending}>
    <form ref={ref} onSubmit={onSubmit} className={className}>
      {children}
      <div aria-live="polite">
        {state?.error && <p className="mt-3 rounded-xl bg-red/10 px-4 py-2.5 text-sm font-semibold text-redink">{state.error}</p>}
        {state?.ok && <p className="mt-3 rounded-xl bg-teal/10 px-4 py-2.5 text-sm font-semibold text-tealink">{state.ok}</p>}
      </div>
    </form>
    </Pending.Provider>
  );
}

export function Submit({ children, variant = "red", className = "" }: { children: ReactNode; variant?: "red" | "navy" | "outline"; className?: string }) {
  const formPending = useFormStatus().pending;
  const pending = useContext(Pending) || formPending;
  const v = {
    red: "bg-redink text-white hover:bg-[#b30000]",
    navy: "bg-navy text-white hover:bg-blue",
    outline: "border-2 border-navy/25 text-navy hover:border-navy",
  }[variant];
  return (
    <button
      type="submit"
      disabled={pending}
      className={`inline-flex items-center justify-center rounded-full px-6 py-3 text-sm font-bold tracking-tight transition-colors disabled:opacity-60 ${v} ${className}`}
    >
      {pending ? "Saving…" : children}
    </button>
  );
}
