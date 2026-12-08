import Image from "next/image";
import Link from "next/link";
import { statusLabels, type Chapter } from "@/data/chapters";

const badgeStyles: Record<Chapter["status"], string> = {
  meeting: "bg-tealink text-white",
  launching: "bg-blue text-white",
  coming: "border-2 border-navy/20 text-navy",
};

function Row({ label, value, note }: { label: string; value: string; note?: string }) {
  const pending = value === "TBD";
  return (
    <div>
      <dt className="eyebrow text-slate">{label}</dt>
      <dd className={`mt-1 text-base ${pending ? "font-medium text-slate" : "font-semibold text-navy"}`}>{value}</dd>
      {note ? <dd className="text-small mt-1 text-slate">{note}</dd> : null}
    </div>
  );
}

export function ChapterCard({ chapter }: { chapter: Chapter }) {
  const scheduled = chapter.day !== "TBD";
  const displayName = chapter.name === "TBD" ? "Chapter to be named" : chapter.name;

  return (
    <li className="flex flex-col rounded-2xl border border-faint bg-white p-7 sm:p-8">
      <span
        className={`inline-flex w-fit rounded-full px-3.5 py-1 text-xs font-semibold uppercase tracking-[0.12em] ${badgeStyles[chapter.status]}`}
      >
        {statusLabels[chapter.status]}
      </span>

      {/* Day and time lead; the chapter's name sits under them. */}
      <h3 className={`text-h3 mt-5 ${scheduled ? "text-navy" : "text-slate"}`}>
        {scheduled ? `${chapter.day}, ${chapter.time}` : "Day and time to come"}
      </h3>
      <p className="mt-1 font-semibold text-slate">{displayName}</p>
      {chapter.note ? <p className="text-small mt-3 text-navy">{chapter.note}</p> : null}

      <dl className="mt-6 flex-1 space-y-4 border-t border-faint pt-6">
        <Row label="Location" value={chapter.locationName} note={chapter.address === "TBD" ? undefined : chapter.address} />
        <div className="flex items-center gap-4">
          {chapter.leaderPhoto ? (
            <Image
              src={chapter.leaderPhoto}
              alt={chapter.leaderName}
              width={56}
              height={56}
              className="h-14 w-14 shrink-0 rounded-full object-cover"
            />
          ) : null}
          <Row label={chapter.leaderRole === "TBD" ? "Chapter leader" : chapter.leaderRole} value={chapter.leaderName} />
        </div>
      </dl>

      <a
        href={`mailto:${chapter.email}`}
        className="text-small mt-6 inline-flex min-h-11 items-center text-blue underline-offset-4 hover:underline"
      >
        {chapter.email}
      </a>

      <div className="mt-4 flex flex-col gap-3 sm:flex-row">
        <Link
          href={`/join?chapter=${chapter.id}`}
          className="font-display inline-flex min-h-12 flex-1 items-center justify-center rounded-full bg-redink px-6 text-base font-bold text-white transition-colors hover:bg-[#b30000]"
        >
          Apply
        </Link>

        {/* A guest needs a meeting to come to, so unscheduled chapters skip this. */}
        {scheduled ? (
          <Link
            href={`/visit?chapter=${chapter.id}`}
            className="font-display inline-flex min-h-12 flex-1 items-center justify-center rounded-full border-2 border-navy/25 px-6 text-base font-bold text-navy transition-colors hover:border-navy hover:bg-navy/5"
          >
            Register as a guest
          </Link>
        ) : null}
      </div>
    </li>
  );
}
