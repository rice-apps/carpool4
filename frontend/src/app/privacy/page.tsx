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
          This policy explains what information Rice Carpool collects, who
          can see it and how to delete it. RiceApps, a student organization
          at Rice University, runs Rice Carpool.
        </p>

        <Heading>What information do we collect?</Heading>
        <ul>
          <li>
            <strong>When you sign in with Google:</strong> your Google account
            ID, your Rice email address, your email domain and whether Google
            has verified your email. Google may also send your name and
            profile photo. We store them but don’t show them.
          </li>
          <li>
            <strong>From your profile:</strong> your name and phone number.
          </li>
          <li>
            <strong>From your rides:</strong> the rides you post or join,
            including the route, departure time, seats and notes.
          </li>
        </ul>

        <Heading>Who can see your information?</Heading>
        <ul>
          <li>
            <strong>Anyone</strong> can see the route, departure time and
            open seats of upcoming rides.
          </li>
          <li>
            <strong>Anyone signed in</strong> can also see the names of people
            on each ride and the organizer’s notes, including on past and
            canceled rides.
          </li>
          <li>
            <strong>People on a ride with you</strong> can also see your Rice
            email and phone number. This includes past and canceled rides. If
            you change your number, they see the new one.
          </li>
        </ul>
        <p>You only need a phone number to post a ride.</p>

        <Heading>How do we use and share your information?</Heading>
        <p>
          We use Google sign-in to confirm you have a Rice account. We follow
          the{" "}
          <a href="https://developers.google.com/terms/api-services-user-data-policy">
            Google API Services User Data Policy
          </a>
          . We don’t sell your information or use it for ads.
        </p>
        <p>These services handle your information for us:</p>
        <ul>
          <li>
            <strong>Supabase</strong> hosts our database of accounts, profiles
            and rides.
          </li>
          <li>
            <strong>Resend</strong> sends ride update emails. It gets your
            Rice email, names and trip details.
          </li>
          <li>
            <strong>Umami Cloud</strong> counts site visits when we turn it
            on. It gets the pages you visit, the site that sent you there,
            your browser and device type, and your approximate location from
            your IP address.
          </li>
          <li>
            <strong>Google Forms</strong> collects feedback you choose to send.
          </li>
        </ul>

        <Heading>How do we protect your information?</Heading>
        <ul>
          <li>We encrypt all connections to the site with HTTPS.</li>
          <li>
            We only show contact details after checking that you’re on the
            ride.
          </li>
          <li>
            Our server logs record the type of each request, how long it took
            and, if it failed, the error message. These messages can
            occasionally include an email address.
          </li>
          <li>
            Your browser stores your sign-in session, your search filters and
            the page to return to after you sign in.
          </li>
        </ul>

        <Heading>How long do we keep your information?</Heading>
        <p>
          We keep your account and profile until you delete your account.
          Ride history doesn’t expire. Signing out doesn’t delete your
          information. Neither does{" "}
          <a href="https://myaccount.google.com/connections">
            removing Rice Carpool’s access to your Google account
          </a>
          .
        </p>

        <Heading>How can you get, correct or delete your information?</Heading>
        <p>
          You can change your name and phone number on your Profile page. For
          anything else, email{" "}
          <a href={`mailto:${SITE.contactEmail}`}>{SITE.contactEmail}</a>. We’ll
          confirm the request comes from you before we act on it.
        </p>
        <ul>
          <li>We can send you a copy of your information.</li>
          <li>
            If you delete your account, we also delete the rides you
            organized. They disappear for everyone on them.
          </li>
          <li>We can’t recall emails we already sent.</li>
        </ul>
      </article>
    </PageShell>
  );
}
