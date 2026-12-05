"use client";

import Script from "next/script";
import { useEffect, useRef, useState } from "react";
import { submitCard } from "@/lib/members/billing-actions";

type SquareCard = { attach: (sel: string) => Promise<void>; tokenize: () => Promise<{ status: string; token?: string; errors?: { message: string }[] }>; destroy: () => Promise<void> };
type SquareGlobal = { payments: (appId: string, locationId: string) => Promise<{ card: (opts?: object) => Promise<SquareCard> }> };

/** Square's card field, embedded right in the page (no pop-up). The card number goes to Square, never to our server. */
export function CardForm({ appId, locationId, sandbox, label }: { appId: string; locationId: string; sandbox: boolean; label: string }) {
  const card = useRef<SquareCard | null>(null);
  const [ready, setReady] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok?: string; error?: string }>({});

  useEffect(() => {
    const Square = (window as unknown as { Square?: SquareGlobal }).Square;
    if (!loaded || !Square || card.current) return;
    let cancelled = false;
    (async () => {
      try {
        const payments = await Square.payments(appId, locationId);
        const c = await payments.card();
        if (cancelled) return;
        await c.attach("#bgps-card");
        card.current = c;
        setReady(true);
      } catch {
        setMsg({ error: "The card form couldn’t load. Refresh the page and try again." });
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [loaded, appId, locationId]);

  async function pay() {
    if (!card.current) return;
    setBusy(true);
    setMsg({});
    const t = await card.current.tokenize();
    if (t.status !== "OK" || !t.token) {
      setMsg({ error: t.errors?.[0]?.message ?? "Check the card details and try again." });
      setBusy(false);
      return;
    }
    const res = await submitCard(t.token);
    if (res.crm) {
      const body = new FormData();
      for (const [k, v] of Object.entries(res.crm)) body.append(k, v);
      fetch("https://formspree.io/f/maeydybz", { method: "POST", headers: { Accept: "application/json" }, body }).catch(() => {});
    }
    setMsg(res);
    setBusy(false);
  }

  return (
    <div>
      <Script
        src={sandbox ? "https://sandbox.web.squarecdn.com/v1/square.js" : "https://web.squarecdn.com/v1/square.js"}
        onReady={() => setLoaded(true)}
      />
      <div id="bgps-card" className="min-h-24" />
      <button
        type="button"
        onClick={pay}
        disabled={!ready || busy}
        className="mt-2 inline-flex w-full items-center justify-center rounded-full bg-redink px-6 py-3 text-sm font-bold text-white hover:bg-[#b30000] disabled:opacity-60"
      >
        {busy ? "Processing…" : ready ? label : "Loading secure card form…"}
      </button>
      <p className="mt-2 text-xs text-navy/55">Secured by Square. Your card number never touches our site.</p>
      <div aria-live="polite">
        {msg.error && <p className="mt-3 rounded-xl bg-red/10 px-4 py-2.5 text-sm font-semibold text-redink">{msg.error}</p>}
        {msg.ok && <p className="mt-3 rounded-xl bg-teal/10 px-4 py-2.5 text-sm font-semibold text-tealink">{msg.ok}</p>}
      </div>
    </div>
  );
}
