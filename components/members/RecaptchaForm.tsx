"use client";

import { useEffect, useRef, type ReactNode, type FormEvent } from "react";
import { createContext, startTransition, useActionState, useContext } from "react";
import { useFormStatus } from "react-dom";
import type { FormState } from "@/lib/members/auth-actions";

const Pending = createContext(false);
type Action = (state: FormState, form: FormData) => Promise<FormState>;

declare global {
  interface Window {
    grecaptcha: {
      ready: (cb: () => void) => void;
      execute: (siteKey: string, opts: { action: string }) => Promise<string>;
    };
  }
}

/** ActionForm with Google reCAPTCHA v3 — injects a token before every submit. */
export function RecaptchaForm({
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
  const siteKey = process.env.NEXT_PUBLIC_RECAPTCHA_SITE_KEY ?? "";
  const [state, formAction, pending] = useActionState(action, undefined);
  const ref = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (resetOnSuccess && state?.ok) ref.current?.reset();
    if (state?.crm) {
      const body = new FormData();
      for (const [k, v] of Object.entries(state.crm)) body.append(k, v);
      fetch("https://formspree.io/f/maeydybz", { method: "POST", headers: { Accept: "application/json" }, body }).catch(() => {});
    }
  }, [state, resetOnSuccess]);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const submitter = (e.nativeEvent as SubmitEvent).submitter;
    const data = new FormData(form, submitter);

    if (siteKey) {
      try {
        await new Promise<void>((resolve) => window.grecaptcha.ready(resolve));
        const token = await window.grecaptcha.execute(siteKey, { action: "signup" });
        data.set("recaptcha_token", token);
      } catch {
        // If reCAPTCHA fails to load, let the server reject via the missing token check.
      }
    }

    startTransition(() => formAction(data));
  }

  return (
    <Pending.Provider value={pending}>
      {siteKey && (
        <script
          src={`https://www.google.com/recaptcha/api.js?render=${siteKey}`}
          async
          defer
        />
      )}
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

export function RecaptchaSubmit({ children, className = "" }: { children: ReactNode; className?: string }) {
  const formPending = useFormStatus().pending;
  const pending = useContext(Pending) || formPending;
  return (
    <button
      type="submit"
      disabled={pending}
      className={`inline-flex items-center justify-center rounded-full bg-redink px-6 py-3 text-sm font-bold tracking-tight text-white transition-colors hover:bg-[#b30000] disabled:opacity-60 ${className}`}
    >
      {pending ? "Saving…" : children}
    </button>
  );
}
