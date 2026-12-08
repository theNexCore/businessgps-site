export type NavItem = {
  href: string;
  label: string;
  children?: { href: string; label: string }[];
};

/**
 * The header nav, left to right: What It Is · Philosophy · In Practice ·
 * Chapters · Visit. Members and Apply sit to the right of it and are not
 * part of this list; History and Subscribe live in the footer.
 */
export const navLinks: NavItem[] = [
  { href: "/what-it-is", label: "What It Is" },
  {
    href: "/philosophy",
    label: "Philosophy",
    // L.I.N.K. leads: it is the philosophy, not a sub-topic of the framework.
    children: [
      { href: "/philosophy/link", label: "L.I.N.K." },
      { href: "/philosophy/focus10", label: "The Focus10" },
    ],
  },
  { href: "/in-practice", label: "In Practice" },
  {
    href: "/chapters",
    label: "Chapters",
    children: [
      { href: "/chapters", label: "Find a Chapter" },
      { href: "/chapters/leadership", label: "Chapter Leadership" },
      { href: "/chapters#launch", label: "Launch a Chapter" },
    ],
  },
  { href: "/visit", label: "Visit" },
];

/** The footer's Explore column. */
export const footerLinks = [
  { href: "/what-it-is", label: "What It Is" },
  { href: "/philosophy", label: "Philosophy" },
  { href: "/in-practice", label: "In Practice" },
  { href: "/chapters", label: "Chapters" },
  { href: "/history", label: "History" },
];

export const contact = {
  phone: "314.347.1120",
  phoneHref: "tel:+13143471120",
  address: "11820 Tesson Ferry Rd, Ste 1120, Saint Louis, MO 63128",
  mapHref:
    "https://www.google.com/maps/search/?api=1&query=11820+Tesson+Ferry+Rd+Ste+1120+Saint+Louis+MO+63128",
};

export const socials = [
  { label: "YouTube", href: "https://youtube.com/@ourbizgps" },
  { label: "X", href: "https://x.com/ourbizgps" },
  { label: "LinkedIn", href: "https://linkedin.com/company/ourbizgps" },
  { label: "Facebook", href: "https://facebook.com/ourbizgps" },
  { label: "Instagram", href: "https://instagram.com/ourbizgps" },
];
