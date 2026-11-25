import type { Metadata } from "next";
import { PublicFooter, PublicHeader, PublicMain } from "@/components/directory/public-shell";
import { PRIVACY_CONTACT_EMAIL } from "@/lib/site";

export const metadata: Metadata = {
  title: "Privacy",
  description: "What a tutor's public page shows, and what happens to a request you send.",
  robots: { index: false, follow: false },
};

const sections: { title: string; points: string[] }[] = [
  {
    title: "If you search for a tutor",
    points: [
      "Searching needs no account. What you type is used to find tutors and is not stored with your name or any contact details.",
      "This site sets no advertising or tracking cookies.",
    ],
  },
  {
    title: "If you send a request to a tutor",
    points: [
      "Your name, the email address or phone number you give, who the lessons are for, your message and the course you asked about are stored and shown to that one tutor. Nobody else can read them, and they are never shown in public.",
      "The site does not email you or pass your details on. The tutor replies to you directly.",
      "To stop the form being misused, the site keeps a scrambled fingerprint of the network address a request came from. It cannot be turned back into the address.",
      "A request the tutor declines is deleted after 90 days, and one marked as unwanted after 180 days. The tutor can delete any request sooner. If you become their student, your details stay in their records for as long as they teach you.",
      "If you are under 16, ask a parent or guardian to send the request for you.",
    ],
  },
  {
    title: "If you are a tutor",
    points: [
      "Your profile and courses are public only after you press Publish, and only while they stay published. Unpublish takes all of it down at once.",
      "A published profile shows the public name, photo, headline, text, languages, courses and prices you entered, whether you teach online or in person and where, and your time zone if you leave that switched on.",
      "It never shows your account email, your phone number, your students, their parents, lessons, files or payments.",
      "Search engines are asked not to list these pages for now.",
    ],
  },
];

export default function PrivacyPage() {
  return (
    <>
      <PublicHeader>
        <h1 className="mt-4 text-display font-bold tracking-[-0.015em]">Privacy</h1>
        <p className="mt-1 text-rail-ink-2">What is public here, and what happens to what you send.</p>
      </PublicHeader>
      <PublicMain>
        {sections.map((section) => (
          <section key={section.title} className="rounded-panel border border-line bg-surface">
            <h2 className="flex min-h-14 items-center border-b border-line px-4 py-2 text-lead font-bold sm:px-5">
              {section.title}
            </h2>
            <ul>
              {section.points.map((point) => (
                <li key={point} className="max-w-[72ch] border-b border-line px-4 py-3 last:border-b-0 sm:px-5">
                  {point}
                </li>
              ))}
            </ul>
          </section>
        ))}
        <section className="rounded-panel border border-line bg-surface px-4 py-4 sm:px-5">
          <h2 className="text-lead font-bold">Questions, or to have your details removed</h2>
          <p className="mt-1 max-w-[72ch] text-ink-2">
            {PRIVACY_CONTACT_EMAIL ? (
              <>
                Write to the tutor you contacted, or to{" "}
                <a href={`mailto:${PRIVACY_CONTACT_EMAIL}`} className="font-semibold text-ink underline">
                  {PRIVACY_CONTACT_EMAIL}
                </a>
                .
              </>
            ) : (
              "Write to the tutor you contacted. They can show you what they hold and delete it."
            )}
          </p>
        </section>
      </PublicMain>
      <PublicFooter />
    </>
  );
}
