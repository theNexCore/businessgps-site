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
  chapter_id: string;
  seat: string | null;
  role: Role;
  status: Status;
  must_change_password: boolean;
  joined_on: string;
};

export const MEMBER_COLUMNS =
  "id, email, name, business, industry, phone, website, bio, ideal_referral, chapter_id, seat, role, status, must_change_password, joined_on";

export type Meeting = {
  id: number;
  chapter_id: string;
  meets_on: string;
  title: string;
  focus: string | null;
  summary: string | null;
  prep: string | null;
  cancelled: boolean;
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

export type MaterialRow = {
  id: number;
  title: string;
  filename: string;
  audience: string[];
  chapter_id: string | null;
  month: string | null;
  note: string | null;
  size_bytes: number;
  uploaded_at: Date;
};

export function canSeeMaterial(audience: string[], m: { seat: string | null; role: Role }): boolean {
  const leader = m.role !== "member";
  return audience.some((a) => a === "all" || (a === "leaders" && leader) || a === m.seat);
}
