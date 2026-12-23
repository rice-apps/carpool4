import type { Metadata } from "next";

import { SITE } from "@/lib/site";

import { PageHeading, PageShell } from "@/components/PageShell";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description:
    "How Rice Carpool uses your Google account and ride information, who can see it, and how to request deletion.",
};

export default function PrivacyPage() {
  return (
    <PageShell>
      <PageHeading title="Privacy Policy">Last updated December 22, 2026</PageHeading>
      <article className="mt-5 space-y-3 px-4 text-pretty text-[15px] leading-6 sm:px-0 [&_a]:font-medium [&_a]:text-accent [&_a]:underline [&_h2]:mt-6">
        <p>
          RiceApps runs Rice Carpool. Supabase stores profiles and rides.
          To verify your Rice account at sign-in, it stores your Google ID,
          email, domain and verification status. It may also store your
          Google name and photo, which we don’t display.
        </p>
        <p>
          We use and share Google data under the{" "}
          <a href="https://developers.google.com/terms/api-services-user-data-policy">
            Google API Services User Data Policy
          </a>
          , including applicable Limited Use rules. We don’t sell data or
          use it for ads.
        </p>

        <h2>Who sees what</h2>
        <p>
          <strong>Public listings</strong> show routes, departure times,
          seat counts and status. <strong>Signed-in users</strong> see
          riders’ chosen names and organizers’ notes through ride links,
          even after departure or cancellation.
        </p>
        <p>
          <strong>People on your rides</strong>, including past or canceled
          rides, see your Rice email and current phone number, even if
          added later. Only posting requires a number.
        </p>

        <h2>Data handling</h2>
        <p>
          We use HTTPS and check ride membership before sharing contact
          details. Your browser saves your session, filters and return page.
          We log request types, timing and errors.
        </p>
        <p>
          For ride updates, Resend uses Rice email addresses, names and
          trip details. When enabled, Umami Cloud measures visits using
          URLs, referrers, browser and device details, and approximate
          location from your IP address. Google Forms collects feedback.
        </p>

        <h2>Retention and deletion</h2>
        <p>
          We keep sign-in details and profiles until account deletion.
          Ride history doesn’t expire automatically. Signing out or{" "}
          <a href="https://myaccount.google.com/connections">disconnecting Google</a>{" "}
          doesn’t erase records.
        </p>
        <p>
          Email{" "}
          <a href={`mailto:${SITE.contactEmail}`}>{SITE.contactEmail}</a>{" "}
          for access, corrections or deletion. We verify requests and review
          rides you organized. Account deletion removes those rides from
          everyone’s history. Delivered emails and others’ copies remain.
        </p>
      </article>
    </PageShell>
  );
}
