-- BusinessGPS member back office. Neon project: "BusinessGPS Members".
CREATE TABLE members (
  id serial PRIMARY KEY,
  email text UNIQUE NOT NULL,
  name text NOT NULL,
  business text, phone text, website text, industry text, bio text, ideal_referral text,
  chapter_id text NOT NULL,
  seat text,
  role text NOT NULL DEFAULT 'member' CHECK (role IN ('member','leader','admin')),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','active','inactive')),
  password_hash text,
  must_change_password boolean NOT NULL DEFAULT false,
  joined_on date NOT NULL DEFAULT CURRENT_DATE,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE meetings (
  id serial PRIMARY KEY, chapter_id text NOT NULL, meets_on date NOT NULL, title text NOT NULL,
  focus text, summary text, prep text, cancelled boolean NOT NULL DEFAULT false,
  UNIQUE (chapter_id, meets_on)
);
CREATE TABLE attendance (
  meeting_id int NOT NULL REFERENCES meetings(id) ON DELETE CASCADE,
  member_id int NOT NULL REFERENCES members(id) ON DELETE CASCADE,
  present boolean NOT NULL, recorded_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (meeting_id, member_id)
);
CREATE TABLE referrals (
  id serial PRIMARY KEY,
  from_member int NOT NULL REFERENCES members(id) ON DELETE CASCADE,
  to_member int NOT NULL REFERENCES members(id) ON DELETE CASCADE,
  contact_name text NOT NULL, contact_info text, notes text,
  status text NOT NULL DEFAULT 'new' CHECK (status IN ('new','contacted','won','not a fit')),
  value_cents int, created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE guests (
  id serial PRIMARY KEY, chapter_id text NOT NULL, name text NOT NULL, email text, phone text, business text,
  invited_by int REFERENCES members(id) ON DELETE SET NULL, notes text, created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE guest_visits (
  guest_id int NOT NULL REFERENCES guests(id) ON DELETE CASCADE,
  meeting_id int NOT NULL REFERENCES meetings(id) ON DELETE CASCADE,
  recorded_at timestamptz NOT NULL DEFAULT now(), PRIMARY KEY (guest_id, meeting_id)
);
CREATE TABLE posts (
  id serial PRIMARY KEY, chapter_id text,
  kind text NOT NULL CHECK (kind IN ('announcement','event','giveback','news')),
  title text NOT NULL, body text NOT NULL, event_on date, location text, link text,
  posted_by int REFERENCES members(id) ON DELETE SET NULL, pinned boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE wins (
  id serial PRIMARY KEY, member_id int NOT NULL REFERENCES members(id) ON DELETE CASCADE,
  chapter_id text NOT NULL, body text NOT NULL, created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE materials (
  id serial PRIMARY KEY, title text NOT NULL, filename text NOT NULL,
  content_type text NOT NULL DEFAULT 'application/pdf', audience text[] NOT NULL DEFAULT '{all}',
  chapter_id text, month text, note text, size_bytes int NOT NULL, content bytea NOT NULL,
  uploaded_by int REFERENCES members(id) ON DELETE SET NULL, uploaded_at timestamptz NOT NULL DEFAULT now()
);
-- A member can belong to several chapters, with a different seat in each.
-- members.chapter_id is their home chapter; seats live here.
CREATE TABLE member_chapters (
  member_id int NOT NULL REFERENCES members(id) ON DELETE CASCADE,
  chapter_id text NOT NULL,
  seat text,
  joined_on date NOT NULL DEFAULT CURRENT_DATE,
  PRIMARY KEY (member_id, chapter_id)
);
CREATE UNIQUE INDEX member_chapters_one_per_seat ON member_chapters (chapter_id, seat) WHERE seat IS NOT NULL;
-- This month's book: shown on every member's home page.
CREATE TABLE books (
  id serial PRIMARY KEY, chapter_id text, month text NOT NULL, title text NOT NULL, author text,
  discuss_on date, why text, kindle_url text, paperback_url text, audible_url text,
  summary_material_id int REFERENCES materials(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
-- Dues (kept in sync from Square by /api/square/webhook).
ALTER TABLE members
  ADD COLUMN square_customer_id text UNIQUE, ADD COLUMN square_subscription_id text,
  ADD COLUMN payment_status text NOT NULL DEFAULT 'not set up' CHECK (payment_status IN ('not set up','current','past due','cancelled','comped')),
  ADD COLUMN paid_through date, ADD COLUMN last_payment_at timestamptz, ADD COLUMN last_payment_cents int;
-- Dues payments, logged from Square by the webhook. Square is the only way members pay.
CREATE TABLE payments (
  id serial PRIMARY KEY, member_id int NOT NULL REFERENCES members(id) ON DELETE CASCADE,
  amount_cents int NOT NULL, paid_on date NOT NULL DEFAULT CURRENT_DATE, method text NOT NULL DEFAULT 'square',
  note text, square_invoice_id text UNIQUE, recorded_by int REFERENCES members(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
-- Card on file (display only; the card itself lives in Square).
ALTER TABLE members ADD COLUMN card_brand text, ADD COLUMN card_last4 text;
-- Materials can belong to a specific meeting (week by week).
ALTER TABLE materials ADD COLUMN meeting_id int REFERENCES meetings(id) ON DELETE SET NULL;
-- Who's in the spotlight at which meeting (and in which format).
CREATE TABLE spotlights (
  meeting_id int NOT NULL REFERENCES meetings(id) ON DELETE CASCADE,
  member_id int NOT NULL REFERENCES members(id) ON DELETE CASCADE,
  format text, created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (meeting_id, member_id)
);
-- Visits from before the back office (imported from Eventbrite / website forms).
ALTER TABLE guests ADD COLUMN prior_visits int NOT NULL DEFAULT 0, ADD COLUMN last_seen_on date;
-- Pre-launch chapters: members save a card, billing starts when an admin launches the chapter.
CREATE TABLE chapter_status (
  chapter_id text PRIMARY KEY,
  status text NOT NULL DEFAULT 'pre-launch' CHECK (status IN ('pre-launch','launched')),
  launched_on date
);
ALTER TABLE members ADD COLUMN square_card_id text;
-- payment_status also allows 'waiting' (card saved, chapter not launched yet).
ALTER TABLE members DROP CONSTRAINT members_payment_status_check;
ALTER TABLE members ADD CONSTRAINT members_payment_status_check
  CHECK (payment_status IN ('not set up','waiting','current','past due','cancelled','comped'));
-- Declined sign-ups are kept as 'denied' so they can't come back as guests at another chapter.
ALTER TABLE members DROP CONSTRAINT members_status_check;
ALTER TABLE members ADD CONSTRAINT members_status_check CHECK (status IN ('pending','active','inactive','denied'));
ALTER TABLE members ADD COLUMN denied_reason text, ADD COLUMN denied_by int REFERENCES members(id) ON DELETE SET NULL, ADD COLUMN denied_at timestamptz;

-- "Need a referral": a member asks the network for someone or something.
CREATE TABLE referral_needs (
  id serial PRIMARY KEY,
  member_id int NOT NULL REFERENCES members(id) ON DELETE CASCADE,
  chapter_id text NOT NULL,
  need text NOT NULL, details text,
  closed boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Newsletter sign-ups from the site's own form (also sent on to Sender when SENDER_API_TOKEN is set).
CREATE TABLE subscribers (
  id serial PRIMARY KEY, email text UNIQUE NOT NULL, name text,
  sent_to_sender boolean NOT NULL DEFAULT false, created_at timestamptz NOT NULL DEFAULT now()
);

-- Large files (book audio) live in Vercel Blob (private); the row keeps the URL instead of the bytes.
ALTER TABLE materials ADD COLUMN blob_url text;
ALTER TABLE materials ALTER COLUMN content DROP NOT NULL;
ALTER TABLE books ADD COLUMN audio_material_id int REFERENCES materials(id) ON DELETE SET NULL;

-- Book summary audio made with ElevenLabs: two versions (man's and woman's voice).
ALTER TABLE books ADD COLUMN summary_text text;
ALTER TABLE books ADD COLUMN audio_alt_material_id int REFERENCES materials(id) ON DELETE SET NULL;
ALTER TABLE books ADD COLUMN audio_status text;
ALTER TABLE books ADD COLUMN audio_error text;

-- Named upload slots in Plan a month: book-summary, packet, handout (week), facilitator (week).
ALTER TABLE materials ADD COLUMN slot text;
ALTER TABLE materials ADD COLUMN week int; -- week of the month (1-5) for files shared by every chapter
