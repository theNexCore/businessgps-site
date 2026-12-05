import "server-only";

/**
 * Email through Resend (https://resend.com) when RESEND_API_KEY is set.
 * NOTIFY_FROM must be an address on a domain verified in Resend, e.g. "BusinessGPS <notices@ourbizgps.com>".
 * Without a key, nothing is sent here and the browser falls back to Formspree.
 */
const FROM = () => process.env.NOTIFY_FROM ?? "BusinessGPS <notices@ourbizgps.com>";
const TEAM = () => process.env.NOTIFY_TO ?? "join@ourbizgps.com";

export const emailReady = () => !!process.env.RESEND_API_KEY;

export async function sendEmail(msg: { to: string; subject: string; text: string; replyTo?: string }): Promise<boolean> {
  const key = process.env.RESEND_API_KEY;
  if (!key) return false;
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: FROM(), to: [msg.to], subject: msg.subject, text: msg.text, ...(msg.replyTo ? { reply_to: msg.replyTo } : {}) }),
    });
    return res.ok;
  } catch {
    return false;
  }
}

/**
 * Team notice (new sign-up, guest, payment). Sent from the server when Resend is set up;
 * otherwise handed back so the browser sends it through Formspree as before.
 * Same "field: value" lines as the Formspree emails, so the CRM reads them the same way.
 */
export async function routeNotice(fields?: Record<string, string>): Promise<Record<string, string> | undefined> {
  if (!fields || !emailReady()) return fields;
  const { _subject, ...rest } = fields;
  const text = Object.entries(rest).filter(([, v]) => v).map(([k, v]) => `${k}: ${v}`).join("\n");
  const sent = await sendEmail({ to: TEAM(), subject: _subject ?? "BusinessGPS notice", text, replyTo: rest.email || undefined });
  return sent ? undefined : fields;
}
