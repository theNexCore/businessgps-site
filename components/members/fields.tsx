import type { InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from "react";

export const inputClass =
  "mt-1.5 block w-full rounded-xl border border-faint bg-white px-4 py-3 text-base text-navy placeholder:text-navy/40 focus:border-blue focus:outline-none";

function Label({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="block text-sm font-semibold text-navy">
      {label}
      {hint && <span className="ml-1 font-normal text-navy/55">{hint}</span>}
      {children}
    </label>
  );
}

export function Field({ label, hint, ...props }: { label: string; hint?: string } & InputHTMLAttributes<HTMLInputElement>) {
  return (
    <Label label={label} hint={hint}>
      <input className={inputClass} {...props} />
    </Label>
  );
}

export function TextArea({ label, hint, ...props }: { label: string; hint?: string } & TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <Label label={label} hint={hint}>
      <textarea className={`${inputClass} min-h-24`} {...props} />
    </Label>
  );
}

export function Select({ label, hint, children, ...props }: { label: string; hint?: string; children: ReactNode } & SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <Label label={label} hint={hint}>
      <select className={inputClass} {...props}>
        {children}
      </select>
    </Label>
  );
}

export function Card({ title, eyebrow, children, className = "", action, urgent = false }: { title?: string; eyebrow?: string; children: ReactNode; className?: string; action?: ReactNode; urgent?: boolean }) {
  return (
    <section className={`rounded-[var(--radius-panel)] bg-white p-6 sm:p-7 ${urgent ? "border-4 border-red shadow-lg shadow-red/20" : "border border-faint"} ${className}`}>
      {(title || eyebrow) && (
        <div className="mb-4 flex items-start justify-between gap-4">
          <div>
            {eyebrow && (urgent
              ? <p className="inline-block rounded-full bg-red px-3 py-1 text-xs font-extrabold uppercase tracking-[0.18em] text-white">{eyebrow}</p>
              : <p className="text-xs font-bold uppercase tracking-[0.18em] text-blue">{eyebrow}</p>)}
            {title && <h2 className={`mt-1 text-xl font-bold tracking-tight ${urgent ? "text-redink" : "text-navy"}`}>{title}</h2>}
          </div>
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

export function fmtDate(d: string | Date, opts: Intl.DateTimeFormatOptions = { weekday: "short", month: "short", day: "numeric" }) {
  const date = typeof d === "string" ? new Date(`${d}T12:00:00`) : d;
  return new Intl.DateTimeFormat("en-US", { timeZone: "America/Chicago", ...opts }).format(date);
}

export const money = (cents: number) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(cents / 100);

/** 1 → "1st", 2 → "2nd", 3 → "3rd", 11 → "11th". */
export const ordinal = (n: number) => `${n}${["th", "st", "nd", "rd"][n % 100 > 10 && n % 100 < 14 ? 0 : n % 10 < 4 ? n % 10 : 0]}`;
