import type { Metadata } from "next";

import { PAST, TEAM } from "@/lib/credits";

import { PageHeading, PageShell } from "@/components/PageShell";

export const metadata: Metadata = {
  title: "About",
};

function Heading({ children }: { children: string }) {
  return (
    <h2 className="mt-12 border-b pb-2 text-[26px] font-medium leading-10">
      {children}
    </h2>
  );
}

export default function AboutPage() {
  return (
    <PageShell>
      <PageHeading title="About" />

      <div className="px-4 sm:px-0">
        <p className="mt-5 max-w-prose text-pretty text-[18px] leading-7">
          Getting to the airport from Rice costs the same whether you ride solo
          or split it four ways. Rice Carpool is a platform where students post
          their upcoming trips so others heading the same way can share the
          ride.
        </p>
        <p className="mt-4 max-w-prose text-pretty text-[16px] font-light leading-6 text-t2">
          Rice Carpool is maintained by{" "}
          <a
            href="https://riceapps.org/"
            className="font-medium text-accent underline decoration-accent/40 decoration-1 transition-colors hover:decoration-accent"
          >
            RiceApps
          </a>
          , a student-run organization that builds software for the Rice
          community and Houston nonprofits. This application was developed by
          RiceApps Studio, our introductory program for students with little or
          no prior software development experience.
        </p>

        <Heading>Team</Heading>
        <ul className="mt-4 grid grid-cols-2 items-start gap-x-6 gap-y-3 sm:grid-cols-3">
          {TEAM.map((person) => (
            <li key={person.name} className="group text-[16px] leading-6">
              {person.name}
              <span className="block text-[14px] leading-5 text-t3">
                <span className="group-hover:hidden">{person.role}</span>
                <span className="hidden group-hover:inline">
                  {person.college ?? person.role}
                </span>
              </span>
            </li>
          ))}
        </ul>

        <Heading>Built on their work</Heading>
        <dl className="mt-4">
          {PAST.map((crew) => (
            <div key={crew.group} className="mt-5 first:mt-0">
              <dt className="text-[16px] font-medium text-primary">
                {crew.group}
              </dt>
              <dd className="mt-1 text-pretty text-[14px] leading-6 text-t2">
                {crew.names.join(", ")}
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </PageShell>
  );
}
