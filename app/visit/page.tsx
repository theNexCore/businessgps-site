import type { Metadata } from "next";
import { GuestForm } from "@/components/GuestForm";
import { contact } from "@/components/nav-links";
import { SocialIcons } from "@/components/SocialIcons";
import { Band, PageHero } from "@/components/ui";
import { chapters } from "@/data/chapters";

export const metadata: Metadata = {
  title: "Register as a guest",
  description:
    "Visit a BusinessGPS chapter meeting as a guest. Visiting is free — pick a meeting and the chapter will be expecting you.",
  alternates: { canonical: "/visit" },
};

export default function VisitPage() {
  const scheduled = chapters.filter((chapter) => chapter.day !== "TBD");

  return (
    <>
      <PageHero
        eyebrow="Guests"
        title="Register as a guest."
        lead={<>Visiting is free. Pick a meeting, tell us who&rsquo;s coming, and the chapter will be expecting you.</>}
      />

      <Band tone="white">
        <div className="grid gap-10 lg:grid-cols-12 lg:gap-12">
          <div className="lg:col-span-7">
            <GuestForm />
          </div>

          <aside className="space-y-6 lg:col-span-5">
            {/* Address card. The map is a placeholder until an embed is chosen. */}
            <div className="overflow-hidden rounded-panel border border-faint bg-white">
              <a
                href={contact.mapHref}
                target="_blank"
                rel="noopener noreferrer"
                className="group flex aspect-[16/10] flex-col items-center justify-center gap-3 bg-paper text-navy"
              >
                <svg viewBox="0 0 24 24" className="h-8 w-8 text-tealink" aria-hidden="true" fill="currentColor">
                  <path d="M12 2a7 7 0 0 0-7 7c0 5.2 7 13 7 13s7-7.8 7-13a7 7 0 0 0-7-7Zm0 9.5A2.5 2.5 0 1 1 12 6.5a2.5 2.5 0 0 1 0 5Z" />
                </svg>
                <span className="font-semibold underline-offset-4 group-hover:underline">Open in Google Maps</span>
              </a>
              <div className="p-7">
                <h2 className="text-h4 text-navy">Where we meet</h2>
                <p className="mt-3 text-base text-navy">{contact.address}</p>
                <a
                  href={contact.phoneHref}
                  className="mt-3 inline-flex min-h-11 items-center font-semibold text-blue underline-offset-4 hover:underline"
                >
                  {contact.phone}
                </a>
                <SocialIcons className="mt-3 text-navy" />
              </div>
            </div>

            <div className="rounded-panel border border-faint bg-paper p-7">
              <h2 className="text-h4 text-navy">Meeting times</h2>
              <ul className="mt-4 divide-y divide-faint">
                {scheduled.map((chapter) => (
                  <li key={chapter.id} className="py-3">
                    <p className="font-semibold text-navy">
                      {chapter.day}, {chapter.time}
                    </p>
                    <p className="text-small text-slate">
                      {chapter.name}
                      {chapter.note ? ` · ${chapter.note}` : ""}
                    </p>
                  </li>
                ))}
              </ul>
            </div>
          </aside>
        </div>
      </Band>
    </>
  );
}
