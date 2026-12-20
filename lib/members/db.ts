import "server-only";
import { Pool, types } from "pg";

// Return DATE columns as "YYYY-MM-DD" strings, not JS Dates shifted by timezone.
types.setTypeParser(1082, (v) => v);

const globalForPool = globalThis as unknown as { bgpsPool?: Pool };

function pool(): Pool {
  if (!globalForPool.bgpsPool) {
    const url = process.env.DATABASE_URL;
    if (!url) throw new Error("DATABASE_URL is not set.");
    const local = /localhost|127\.0\.0\.1/.test(url);
    globalForPool.bgpsPool = new Pool({
      connectionString: url,
      max: Number(process.env.PG_POOL_MAX ?? 5),
      ssl: local ? false : { rejectUnauthorized: true },
    });
  }
  return globalForPool.bgpsPool;
}

/** Tagged-template SQL: values become $1, $2 … parameters, never string-spliced. */
export async function sql<T = Record<string, unknown>>(
  strings: TemplateStringsArray,
  ...values: unknown[]
): Promise<T[]> {
  const text = strings.reduce((acc, s, i) => acc + s + (i < values.length ? `$${i + 1}` : ""), "");
  const res = await pool().query(text, values);
  return res.rows as T[];
}

/** Plain parameterised query, for when column lists are built from constants. */
export async function sqlRaw<T = Record<string, unknown>>(text: string, values: unknown[] = []): Promise<T[]> {
  return (await pool().query(text, values)).rows as T[];
}

export type PaymentStatus = "not set up" | "waiting" | "current" | "past due" | "cancelled" | "comped";
export const PAYMENT_STATUSES: PaymentStatus[] = ["not set up", "waiting", "current", "past due", "cancelled", "comped"];
/** What people see for each membership payment status. */
export const PAYMENT_LABELS: Record<PaymentStatus, string> = {
  "not set up": "Not set up",
  waiting: "Paid · starts at launch",
  current: "Active",
  "past due": "Past due",
  cancelled: "Cancelled",
  comped: "Comped",
};

export type Role = "member" | "leader" | "admin";
export type Status = "pending" | "active" | "inactive";

export type Member = {
  id: number;
  email: string;
  name: string;
  business: string | null;
  industry: string | null;
  phone: string | null;
  website: string | null;
  bio: string | null;
  ideal_referral: string | null;
  photo_url: string | null;
  chapter_id: string;
  seat: string | null;
  /** Every seat held in the active chapter (seat first). */
  seats?: string[];
  role: Role;
  status: Status;
  must_change_password: boolean;
  payment_status: PaymentStatus;
  paid_through: string | null;
  /** Active chapter's join date (from member_chapters). */
  joined_on: string;
  /** Every chapter this member belongs to, with their seat there. */
  chapters: { chapter_id: string; seat: string | null; seats?: string[] }[];
};

/**
 * Member columns for a roster query that joins member_chapters as "mc":
 * chapter_id, seat and joined_on come from the membership, not the member row.
 */
export const MEMBER_COLUMNS =
  "m.id, m.email, m.name, m.business, m.industry, m.phone, m.website, m.bio, m.ideal_referral, m.photo_url, mc.chapter_id, mc.seat, (CASE WHEN mc.seat IS NULL THEN mc.extra_seats ELSE array_prepend(mc.seat, mc.extra_seats) END) AS seats, m.role, m.status, m.must_change_password, m.payment_status, m.paid_through, mc.joined_on";

export type Meeting = {
  id: number;
  chapter_id: string;
  meets_on: string;
  title: string;
  focus: string | null;
  summary: string | null;
  prep: string | null;
  cancelled: boolean;
  week: number | null;
};

export type Referral = {
  id: number;
  from_member: number;
  to_member: number;
  contact_name: string;
  contact_info: string | null;
  notes: string | null;
  status: "new" | "contacted" | "won" | "not a fit";
  value_cents: number | null;
  created_at: Date;
  from_name: string;
  to_name: string;
};

export type Post = {
  id: number;
  chapter_id: string | null;
  kind: "announcement" | "event" | "giveback" | "news";
  title: string;
  body: string;
  event_on: string | null;
  location: string | null;
  link: string | null;
  pinned: boolean;
  created_at: Date;
  author: string | null;
};

export type Book = {
  id: number;
  chapter_id: string | null;
  month: string;
  title: string;
  author: string | null;
  discuss_on: string | null;
  why: string | null;
  kindle_url: string | null;
  paperback_url: string | null;
  audible_url: string | null;
  summary_material_id: number | null;
  audio_material_id: number | null;
  audio_alt_material_id: number | null;
  audio_male_duration: number | null;
  audio_female_duration: number | null;
  summary_text: string | null;
  audio_status: string | null;
  audio_error: string | null;
};

export type MaterialRow = {
  id: number;
  slot: string | null;
  week: number | null;
  meeting_id: number | null;
  meets_on: string | null;
  meeting_title: string | null;
  title: string;
  filename: string;
  audience: string[];
  chapter_id: string | null;
  month: string | null;
  note: string | null;
  size_bytes: number;
  uploaded_at: Date;
};

export function canSeeMaterial(audience: string[], m: { seat: string | null; seats?: string[]; role: Role }): boolean {
  const seats = m.seats ?? (m.seat ? [m.seat] : []);
  // The Chapter Launch Coach sees every chapter document.
  if (seats.includes("Chapter Launch Coach")) return true;
  const leader = m.role !== "member" || seats.length > 0;
  return audience.some((a) => a === "all" || (a === "leaders" && leader) || seats.includes(a));
}
