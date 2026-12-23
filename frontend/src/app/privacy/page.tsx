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
          RiceApps, a student organization at Rice University, maintains Rice
          Carpool.
        </p>

        <Heading>What information do we collect?</Heading>
        <p>
          When you sign in with Google, we receive your Google account ID, your
          Rice email address and whether Google verified it. Google may also
          send your name and profile photo. We store these but don’t display
          them.
        </p>
        <p>
          We also store the name and phone number on your profile, and the
          rides you post or join, with their route, departure time, seats and
          notes.
        </p>
        <p>
          Our server logs record the type of each request, how long it took
          and any error message. Your browser stores your sign-in session, your
          search filters and the page to return to after you sign in.
        </p>

        <Heading>Who can see your information?</Heading>
        <ul>
          <li>
            Anyone, even without signing in, can see the route, departure time
            and open seats of upcoming rides.
          </li>
          <li>
            Signed-in users can also see the names of people on each ride and
            the organizer’s notes, on upcoming, past and canceled rides.
          </li>
          <li>
            People on a ride with you can also see your Rice email and your
            current phone number, on upcoming, past and canceled rides.
          </li>
        </ul>

        <Heading>How do we use and share your information?</Heading>
        <p>
          We use Google sign-in to check that you have a Rice account, and we
          follow the{" "}
          <a href="https://developers.google.com/terms/api-services-user-data-policy">
            Google API Services User Data Policy
          </a>
          . We don’t sell your information or use it for ads.
        </p>
        <p>We use these services to run the site:</p>
        <ul>
          <li>Supabase hosts our database of accounts, profiles and rides.</li>
          <li>
            Resend sends our ride emails, which include your Rice email
            address, riders’ names and trip details.
          </li>
          <li>
            Umami Cloud counts site visits. It records the pages you visit, the site that linked you, your browser
            and device type, and your approximate location based on your IP
            address.
          </li>
          <li>Google Forms collects any feedback you send us.</li>
        </ul>

        <Heading>How do we protect your information?</Heading>
        <ul>
          <li>All connections to the site use HTTPS.</li>
          <li>
            Only people on the same ride can see each other’s email and phone
            number.
          </li>
        </ul>

        <Heading>How long do we keep your information?</Heading>
        <p>
          We store your account and profile until you delete your account.
          Ride history doesn’t expire. Signing out or{" "}
          <a href="https://myaccount.google.com/connections">
            removing Rice Carpool’s access in your Google account
          </a>{" "}
          doesn’t delete your information.
        </p>

        <Heading>How can you get, correct or delete your information?</Heading>
        <p>
          You can change your name and phone number on your Profile page. To
          get a copy of your information, make other corrections or delete
          your account, email{" "}
          <a href={`mailto:${SITE.contactEmail}`}>{SITE.contactEmail}</a>.
        </p>
        <p>
          Deleting your account also deletes the rides you organized, for
          everyone on those rides. We can’t recall emails we’ve already sent.
        </p>
      </article>
    </PageShell>
  );
}
