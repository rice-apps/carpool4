import type { Metadata } from "next";

import { SITE } from "@/lib/site";

import { PageHeading, PageShell } from "@/components/PageShell";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description:
    "What information Rice Carpool collects, who can see it and how to delete it.",
};

function Heading({ children }: { children: string }) {
  return <h2 className="mt-8 border-b pb-2">{children}</h2>;
}

export default function PrivacyPage() {
  return (
    <PageShell>
      <PageHeading title="Privacy Policy">Last updated December 23, 2026</PageHeading>
      <article
        className={[
          "mt-4 px-4 text-pretty text-[15px] leading-[22px] sm:px-0",
          "[&>*+p]:mt-3 [&>*+ul]:mt-3 [&>p]:max-w-prose [&>ul]:max-w-prose",
          "[&_li]:mt-1 [&_ul]:list-disc [&_ul]:pl-5",
          "[&_a]:font-medium [&_a]:text-accent [&_a]:underline [&_a]:decoration-accent/40 [&_a]:decoration-1 [&_a]:transition-colors [&_a:hover]:decoration-accent",
        ].join(" ")}
      >
        <p className="text-[16px] leading-6">
          RiceApps, a Rice University student organization, runs Rice Carpool.
        </p>

        <Heading>What do we collect?</Heading>
        <p>
          To verify your Rice account at sign-in, Supabase stores your Google
          ID, email, verification status and Google Workspace domain (rice.edu).
          It may also store your Google name and photo, which we don’t display.
        </p>
        <p>
          Supabase stores profiles and rides. Your browser saves your
          session, filters and return page.
        </p>
        <p>
          We log request types, timing and errors. When email delivery fails,
          we also log the subject, which can include names, destinations
          and dates.
        </p>

        <Heading>Who sees what?</Heading>
        <ul>
          <li>
            Public listings show routes, times and seat counts up to an
            hour after departure.
          </li>
          <li>
            Signed-in users also see profile names and ride notes, even
            after departure or cancellation.
          </li>
          <li>
            People on your rides see your Rice email and current phone
            number. Updates apply to past and canceled rides too.
          </li>
        </ul>

        <Heading>How do we share and protect data?</Heading>
        <p>
          We use HTTPS and check ride membership before showing contact
          details. We follow the{" "}
          <a href="https://developers.google.com/terms/api-services-user-data-policy">
            Google API Services User Data Policy
          </a>
          . We don’t sell data or use it for ads.
        </p>
        <ul>
          <li>
            For ride emails, Resend uses Rice email addresses, names and
            trip details.
          </li>
          <li>
            When enabled, Umami Cloud measures visits using URLs, referrers,
            browser and device details, and approximate location from your IP
            address.
          </li>
          <li>Google Forms collects feedback.</li>
        </ul>

        <Heading>How can you manage your data?</Heading>
        <p>
          We keep sign-in details and profiles until account deletion.
          Ride history doesn’t expire automatically. Signing out or{" "}
          <a href="https://myaccount.google.com/connections">disconnecting Google</a>{" "}
          doesn’t erase records.
        </p>
        <p>
          Edit your name or phone number in Profile. For access, corrections
          or deletion, email{" "}
          <a href={`mailto:${SITE.contactEmail}`}>{SITE.contactEmail}</a>.
          We verify requests.
        </p>
        <p>
          Deleting your account removes rides you organized from everyone’s
          history. Delivered emails and others’ copies remain.
        </p>
      </article>
    </PageShell>
  );
}
