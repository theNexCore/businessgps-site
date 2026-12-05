"use server";

import { sql } from "./members/db";

export type SubscribeState = { ok?: string; error?: string } | undefined;

/**
 * Newsletter sign-up. Saved here first, then added to Sender (group SENDER_GROUP_ID)
 * when SENDER_API_TOKEN is set, so nobody is lost if Sender is down or not connected yet.
 */
export async function subscribe(_: SubscribeState, form: FormData): Promise<SubscribeState> {
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const name = String(form.get("name") ?? "").trim().slice(0, 120);
  if (String(form.get("company") ?? "")) return { ok: "You’re on the list." }; // honeypot
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return { error: "That email doesn’t look right." };

  await sql`INSERT INTO subscribers (email, name) VALUES (${email}, ${name || null})
            ON CONFLICT (email) DO UPDATE SET name = COALESCE(EXCLUDED.name, subscribers.name)`;

  const token = process.env.SENDER_API_TOKEN;
  if (token) {
    try {
      const [first, ...rest] = name.split(/\s+/);
      const res = await fetch("https://api.sender.net/v2/subscribers", {
        method: "POST",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({
          email,
          ...(first ? { firstname: first } : {}),
          ...(rest.length ? { lastname: rest.join(" ") } : {}),
          ...(process.env.SENDER_GROUP_ID ? { groups: [process.env.SENDER_GROUP_ID] } : {}),
          trigger_automation: true,
        }),
      });
      if (res.ok) await sql`UPDATE subscribers SET sent_to_sender = true WHERE email = ${email}`;
    } catch {}
  }
  return { ok: "You’re on the list. Watch your inbox." };
}
