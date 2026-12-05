"use client";

import { useEffect, useState } from "react";

type Alert = { id: number; from_name: string; contact_name: string; notes: string | null };

const SEEN = "bgps_seen_referrals";
const seen = (): number[] => { try { return JSON.parse(localStorage.getItem(SEEN) ?? "[]"); } catch { return []; } };
const markSeen = (id: number) => { try { localStorage.setItem(SEEN, JSON.stringify([...seen(), id].slice(-200))); } catch {} };

/** Pops up as soon as someone sends this member a referral (checks every 20 seconds and on return to the tab). */
export function ReferralAlert() {
  const [alert, setAlert] = useState<Alert | null>(null);

  useEffect(() => {
    let stop = false;
    async function check() {
      try {
        const res = await fetch("/members/alerts", { cache: "no-store" });
        if (!res.ok) return;
        const { referrals } = (await res.json()) as { referrals: Alert[] };
        const done = seen();
        const next = referrals.find((r) => !done.includes(r.id));
        if (!stop && next) setAlert((cur) => cur ?? next);
      } catch {}
    }
    check();
    const t = setInterval(check, 20000);
    const onFocus = () => check();
    window.addEventListener("focus", onFocus);
    return () => { stop = true; clearInterval(t); window.removeEventListener("focus", onFocus); };
  }, []);

  if (!alert) return null;
  const close = () => { markSeen(alert.id); setAlert(null); };

  return (
    <div role="dialog" aria-modal="true" aria-labelledby="ref-alert" className="fixed inset-0 z-[100] flex items-center justify-center bg-navy/50 p-4">
      <div className="w-full max-w-md rounded-2xl bg-white p-7 shadow-2xl">
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-tealink">New referral</p>
        <h2 id="ref-alert" className="mt-2 text-2xl font-extrabold tracking-tight text-navy">{alert.from_name} sent you a referral</h2>
        <p className="mt-3 text-navy/80"><span className="font-bold">{alert.contact_name}</span>{alert.notes ? ` · ${alert.notes}` : ""}</p>
        <div className="mt-6 flex flex-wrap gap-3">
          <a href="/members/referrals?tab=got" onClick={close} className="rounded-full bg-redink px-6 py-3 text-sm font-bold text-white hover:bg-[#b30000]">See it</a>
          <button type="button" onClick={close} className="rounded-full border-2 border-faint px-6 py-3 text-sm font-bold text-navy hover:border-navy">Later</button>
        </div>
      </div>
    </div>
  );
}
