import "server-only";
import { seatNames } from "./seats";

/** Which Materials slot/title a reference file belongs to, from its name. */
export function refDocKind(filename: string): { slot: string; title: string } | null {
  const lower = filename.toLowerCase();
  if (lower.includes("member expectations")) return { slot: "ref-member", title: "Member Expectations" };
  if (lower.includes("leadership expectations")) return { slot: "ref-leadership", title: "General Leadership Expectations" };
  const seat = seatNames.find((s) => lower.includes(s.toLowerCase()));
  return seat && /role\s*\d/.test(lower) ? { slot: "ref-role", title: seat } : null;
}

/** The one-time December 2026 import has run; kept as a no-op so callers stay simple. */
export async function importPendingDocs(): Promise<void> {}
