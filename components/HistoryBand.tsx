import Link from "next/link";

const beats = [
  {
    year: "2017",
    text: "BusinessGPS launches its first chapter out of the NexCore building in St. Louis and grows to multiple chapters.",
  },
  {
    year: "Since",
    text: "The ideas — Listen, Invest, Nurture, Kindle — are taught in its rooms from the start.",
  },
  {
    year: "2026",
    text: "BusinessGPS relaunches. Same beliefs, built to reach even further.",
  },
];

export function HistoryBand() {
  return (
    <div>
      <ol className="grid gap-9 md:grid-cols-3 md:gap-10">
        {beats.map((beat) => (
          <li key={beat.year}>
            <p className="text-3xl font-extrabold tracking-tighter text-navy sm:text-4xl">{beat.year}</p>
            <p className="prose-body mt-3 text-slate">{beat.text}</p>
          </li>
        ))}
      </ol>

      <Link
        href="/history"
        className="mt-9 inline-flex min-h-11 items-center font-semibold text-blue underline underline-offset-4"
      >
        Read the history
      </Link>
    </div>
  );
}
