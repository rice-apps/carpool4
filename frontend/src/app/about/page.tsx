import type { Metadata } from "next";

import { PAST, TEAM } from "@/lib/credits";

import { PageHeading, PageShell } from "@/components/PageShell";

export const metadata: Metadata = {
  title: "About",
};

function Heading({ children }: { children: string }) {
  return (
    <h2 className="mt-9 border-b pb-1.5 text-[12px] font-bold uppercase tracking-[0.09em] text-t3">
      {children}
    </h2>
  );
}

export default function AboutPage() {
  return (
    <PageShell>
      <PageHeading title="About" />

      <div className="px-4 sm:px-0">
        <p className="mt-4 max-w-prose text-pretty text-[15px] leading-relaxed">
          Getting to the airport from Rice costs the same whether you ride solo
          or split it four ways. Rice Carpool is a platform where students post
          their upcoming trips so others heading the same way can share the
          ride.
        </p>
        <p className="mt-3 max-w-prose text-pretty text-[15px] leading-relaxed text-t2">
          Rice Carpool is maintained by{" "}
          <a
            href="https://riceapps.org/"
            className="font-medium text-primary underline"
          >
            RiceApps
          </a>
          , a student-run organization that builds software for the Rice
          community and Houston nonprofits. This application was developed by
          RiceApps Studio, our introductory program for students with little or
          no prior software development experience.
        </p>

        <Heading>Team</Heading>
        <ul className="mt-3 grid grid-cols-2 items-start gap-x-6 gap-y-2 sm:grid-cols-3">
          {TEAM.map((person) => (
            <li key={person.name} className="group text-[14px] leading-snug">
              {person.name}
              <span className="block text-[12px] text-t3">
                <span className="group-hover:hidden">{person.role}</span>
                <span className="hidden group-hover:inline">
                  {person.college ?? person.role}
                </span>
              </span>
            </li>
          ))}
        </ul>

        <Heading>Built on their work</Heading>
        <dl className="mt-3">
          {PAST.map((crew) => (
            <div key={crew.group} className="mt-3.5 first:mt-0">
              <dt className="text-[13px] font-semibold">{crew.group}</dt>
              <dd className="mt-0.5 text-pretty text-[14px] leading-relaxed text-t2">
                {crew.names.join(", ")}
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </PageShell>
  );
}
