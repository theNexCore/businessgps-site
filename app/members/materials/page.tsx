import { requireMember } from "@/lib/members/dal";
import { SEATS } from "@/lib/members/seats";
import { ResourceUpload } from "@/components/members/ResourceUpload";
import { VideoUpload } from "@/components/members/VideoUpload";
import { type MaterialRow } from "@/lib/members/db";
import { addMonths, archivedVideos, bookMonthKey, materialsList, todayCentral } from "@/lib/members/queries";
import Link from "next/link";
import { Card } from "@/components/members/fields";

export const metadata = { title: "Resources" };

const kb = (n: number) => (n > 1024 * 1024 ? `${(n / 1024 / 1024).toFixed(1)} MB` : `${Math.round(n / 1024)} KB`);

function List({ items }: { items: MaterialRow[] }) {
  return (
    <ul className="divide-y divide-faint">
      {items.map((m) => (
        <li key={m.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
          <div>
            <p className="font-bold">{m.title}</p>
            <p className="text-sm text-navy/60">
              {[m.month, kb(m.size_bytes)].filter(Boolean).join(" · ")}
              {!m.audience.includes("all") && ` · For: ${m.audience.join(", ")}`}
            </p>
            {m.note && <p className="mt-1 text-sm text-navy/80">{m.note}</p>}
            {m.filename.match(/\.(mp3|m4a|wav)$/i) && <audio controls preload="none" src={`/members/files/${m.id}`} className="mt-3 w-full max-w-md" />}
          </div>
          <a href={`/members/files/${m.id}`} className="rounded-full bg-navy px-5 py-2 text-sm font-bold text-white hover:bg-blue">Download</a>
        </li>
      ))}
    </ul>
  );
}

export default async function MaterialsPage() {
  const me = await requireMember();
  const today = todayCentral();
  const [all, videos] = await Promise.all([materialsList(me.chapter_id), archivedVideos()]);
  // Members get two things here: the Spotlight materials and each month's Month at a glance.
  // Next month's appears on the 20th, same as everything else for next month.
  const thisMonth = today.slice(0, 7);
  const lastVisible = Number(today.slice(8, 10)) >= 20 ? addMonths(thisMonth, 1) : thisMonth;
  const refMember = all.find((m) => m.slot === "ref-member");
  const refLeadership = all.find((m) => m.slot === "ref-leadership");
  const roles = SEATS.map((x) => all.find((m) => m.slot === "ref-role" && m.title === x.name)).filter((m): m is MaterialRow => !!m);
  const general = all.filter((m) => m.slot === "ref-general").sort((a, b) => a.title.localeCompare(b.title));
  const teaser = all.find((m) => m.slot === "spotlight-teaser" && m.filename !== "__na__");
  const months = all
    .filter((m) => m.slot === "packet" && m.filename !== "__na__" && m.month && (bookMonthKey(m.month) ?? "9999") <= lastVisible)
    .sort((a, b) => (bookMonthKey(b.month!) ?? "").localeCompare(bookMonthKey(a.month!) ?? ""));


  return (
    <div className="space-y-6">
      {me.role === "admin" && (
        <Card eyebrow="Admins" title="Upload a standing doc">
          <ResourceUpload seats={SEATS.map((x) => x.name)} />
        </Card>
      )}
      {me.role === "admin" && (
        <Card eyebrow="Admins" title="Post a pop-up video">
          <p className="mb-3 text-sm text-navy/65">Pops up every time members log in between the two dates. They can close it each time. After the end date it moves to Archived videos below.</p>
          <VideoUpload />
        </Card>
      )}
      <Card eyebrow="Expectations" title="What we expect of each other">
        {refMember || refLeadership ? <List items={[refMember, refLeadership].filter((m): m is MaterialRow => !!m)} /> : <p className="text-navy/70">Coming soon.</p>}
      </Card>
      <Card eyebrow="Leadership" title="Chapter leadership roles">
        {roles.length ? <List items={roles} /> : <p className="text-navy/70">Coming soon.</p>}
      </Card>
      <Card eyebrow="Spotlight" title="Spotlight materials">
        {teaser ? <List items={[teaser]} /> : <p className="text-navy/60">Coming soon.</p>}
      </Card>
      <Card eyebrow="General" title="General docs">
        {general.length ? <List items={general} /> : <p className="text-navy/60">Flyers and anything else we share will show up here.</p>}
      </Card>
      <Card eyebrow="How to" title="Sending and using referrals">
        <div className="space-y-5 text-navy/85">
          <p>Referrals are how this room pays off. Every one you give or get goes through the back office, so the person on the other end hears about it right away and the whole chapter can see what we&rsquo;re doing for each other.</p>
          <div>
            <p className="font-bold text-navy">Give a referral</p>
            <ol className="mt-2 list-decimal space-y-1 pl-5">
              <li>Go to <Link href="/members/referrals" className="font-bold text-blue hover:underline">Referrals &amp; Wins</Link> and stay on <b>Give a referral</b>.</li>
              <li>Not sure who to send it to? Use the directory at the top. Find the industry, and the member who does that work.</li>
              <li>In <b>I have a referral for&hellip;</b>, pick the member.</li>
              <li>Add who the referral is, how to reach them, and what they need. Be specific: &ldquo;Needs a new roof estimate this month&rdquo; beats &ldquo;Needs a roofer.&rdquo;</li>
              <li>Tap <b>Send referral</b>. They get an email right away, and it shows up in their back office. They can reply to that email to reach you.</li>
            </ol>
          </div>
          <div>
            <p className="font-bold text-navy">When you get one</p>
            <ol className="mt-2 list-decimal space-y-1 pl-5">
              <li>Reach out within a day. A referral cools off fast, and someone vouched for you.</li>
              <li>Open <b>Got a referral</b> and update its status as it moves: <b>Contacted</b>, then <b>Won</b> or <b>Not a fit</b>.</li>
              <li>If it closes, add the dollar amount. That&rsquo;s how the chapter&rsquo;s numbers add up.</li>
              <li>Got one in person or by phone? Log it yourself under <b>I received a referral from&hellip;</b> so the person who sent it gets credit.</li>
              <li>Thank them out loud at the next meeting.</li>
            </ol>
          </div>
          <div>
            <p className="font-bold text-navy">Need one?</p>
            <p className="mt-1">Under <b>Need a referral</b>, tell the network what you&rsquo;re looking for. Every member sees it. And when it closes, post it under <b>Wins</b>.</p>
          </div>
          <p className="text-sm text-navy/60">A good referral is someone who already needs the work and is expecting the call. A name and a number alone is just a lead.</p>
        </div>
      </Card>

      <Card eyebrow="Every month" title="Month at a glance">
        {months.length ? <List items={months} /> : <p className="text-navy/60">This month’s isn’t posted yet.</p>}
      </Card>
      {videos.length > 0 && (
        <Card eyebrow="Videos" title="Archived videos">
          <ul className="space-y-6">
            {videos.map((v) => (
              <li key={v.id}>
                <p className="font-bold text-navy">{v.title}</p>
                <p className="text-sm text-navy/55">Shown {v.starts_on} to {v.ends_on}</p>
                <video src={`/members/files/${v.material_id}`} controls preload="none" playsInline className="mt-2 w-full max-w-2xl rounded-2xl bg-black" />
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}
