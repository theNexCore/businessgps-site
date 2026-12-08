import Link from "next/link";

/**
 * Focus10 is the what; L.I.N.K. is the how. Two equal panels, then the line
 * that ties them together.
 *
 * The ring diagram is a simplified reading aid, not the Focus10 artwork (that
 * stays in components/Focus10Diagram.tsx): you at the centre, then Core,
 * Expression and Influence, coloured as on /philosophy/focus10.
 */

const rings = [
  { name: "Influence", r: 92, stroke: "#005FFE" },
  { name: "Expression", r: 66, stroke: "#FF0000" },
  { name: "Core", r: 40, stroke: "#01A6C2" },
];

function RingDiagram() {
  return (
    <svg
      viewBox="0 0 200 200"
      role="img"
      aria-label="The Focus10: you at the centre, surrounded by Core, Expression and Influence."
      className="h-auto w-full max-w-[240px]"
    >
      {rings.map((ring) => (
        <circle key={ring.name} cx="100" cy="100" r={ring.r} fill="none" stroke={ring.stroke} strokeWidth="10" />
      ))}
      <text x="100" y="105" textAnchor="middle" fontSize="15" fontWeight="800" fill="#FFFFFF">
        You
      </text>
    </svg>
  );
}

const practices = [
  { initial: "L", rest: "isten", color: "text-blue", bar: "bg-blue" },
  { initial: "I", rest: "nvest", color: "text-tealink", bar: "bg-tealink" },
  { initial: "N", rest: "urture", color: "text-redink", bar: "bg-red" },
  { initial: "K", rest: "indle", color: "text-navy", bar: "bg-navy" },
];

export function WhatAndHow() {
  return (
    <div>
      <div className="grid gap-6 lg:grid-cols-2">
        <Link
          href="/philosophy/focus10"
          className="on-navy group flex flex-col rounded-panel bg-navy p-8 text-white transition-colors hover:bg-[#04205e] sm:p-10"
        >
          <p className="eyebrow text-teal">The what</p>
          <h3 className="text-h3 mt-2 text-white">Focus10</h3>
          <div className="mt-8 flex flex-1 items-center justify-center">
            <RingDiagram />
          </div>
          <ul className="text-small mt-8 flex flex-wrap gap-x-5 gap-y-2 text-slate-light">
            {rings
              .slice()
              .reverse()
              .map((ring) => (
                <li key={ring.name} className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: ring.stroke }} aria-hidden="true" />
                  {ring.name}
                </li>
              ))}
          </ul>
          <span className="mt-6 font-semibold text-white underline underline-offset-4">See the Focus10</span>
        </Link>

        <Link
          href="/philosophy/link"
          className="group flex flex-col rounded-panel border border-faint bg-white p-8 transition-colors hover:border-tealink/50 sm:p-10"
        >
          <p className="eyebrow text-tealink">The how</p>
          <h3 className="text-h3 mt-2 text-navy">L.I.N.K.</h3>
          <p className="mt-3 text-base text-slate">
            L.I.N.K. is the how: how the Focus10 gets lived, week after week.
          </p>
          <ul className="mt-8 flex-1 space-y-4">
            {practices.map((p) => (
              <li key={p.initial} className="flex items-center gap-5">
                <span className={`h-12 w-1.5 shrink-0 rounded-full ${p.bar}`} aria-hidden="true" />
                <span className="font-display text-3xl font-extrabold tracking-tight text-navy sm:text-4xl">
                  <span className={p.color}>{p.initial}</span>
                  {p.rest}
                </span>
              </li>
            ))}
          </ul>
          <span className="mt-8 font-semibold text-blue underline underline-offset-4">See L.I.N.K.</span>
        </Link>
      </div>

      <p className="text-h4 mt-10 max-w-4xl text-balance text-navy">
        Together they cover every aspect of relationships, personal growth, development and
        accountability, with no gaps. BusinessGPS is the room where it&rsquo;s practiced.
      </p>
    </div>
  );
}
