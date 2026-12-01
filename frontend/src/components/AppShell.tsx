"use client";

import type { ComponentType, ReactNode, SVGProps } from "react";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { useAuth } from "@/lib/auth";

import { Wordmark } from "@/components/Logo";
import {
  FeedbackIcon,
  PersonIcon,
  PlusIcon,
  SearchIcon,
  TripsIcon,
} from "@/components/icons";
import { Button } from "@/components/ui/button";

type Item = {
  href: string;
  label: string;
  icon: ComponentType<SVGProps<SVGSVGElement>>;
};

const navigation: Item[] = [
  { href: "/", label: "Find a ride", icon: SearchIcon },
  { href: "/rides/new", label: "Post a ride", icon: PlusIcon },
  { href: "/my-rides", label: "My rides", icon: TripsIcon },
  { href: "/profile", label: "Profile", icon: PersonIcon },
];

function Brand() {
  return (
    <Link href="/" aria-label="Rice Carpool home">
      <Wordmark />
    </Link>
  );
}

const UNNAVIGABLE = new Set(["/login", "/onboarding"]);

const TABLESS = new Set(["/onboarding"]);

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { session } = useAuth();
  const isCurrent = (href: string) => pathname === href;
  const bare = UNNAVIGABLE.has(pathname);
  const tabless = TABLESS.has(pathname);

  return (
    <>
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:block focus:p-3"
      >
        Skip to content
      </a>

      {/*
        One compact bar at every width. No large title: the board is the page.
        Fixed height rather than padded, because the contents are not a fixed
        height — a Sign in button stands 31.5px against a bare wordmark's 26px,
        and the bar must not change height between routes.
      */}
      <header className="sticky top-0 z-10 border-b bg-background/90 backdrop-blur-md">
        <div className="mx-auto flex h-[52px] w-full max-w-measure items-center gap-2 px-4">
          <Brand />

          <div className="ml-auto flex items-center gap-2">
            {!bare && (
              <nav
                className="hidden items-center gap-3 whitespace-nowrap sm:flex"
                aria-label="Main"
              >
                {navigation.map(({ href, label }) => (
                  <Link
                    key={href}
                    href={href}
                    aria-current={isCurrent(href) ? "page" : undefined}
                    /* -my-1/py-1 lifts the hit area to 29px without changing
                       the bar's layout: the text alone is 21px, under WCAG
                       2.5.8's 24px floor. */
                    className={`-my-1 py-1 text-[14px] font-semibold ${
                      isCurrent(href) ? "text-primary" : "text-t2 hover:text-t1"
                    }`}
                  >
                    {label}
                  </Link>
                ))}
                {!session && (
                  <Button asChild size="sm">
                    <Link href="/login">Sign in</Link>
                  </Button>
                )}
              </nav>
            )}

            {!bare && !session && (
              <Button asChild size="sm" className="sm:hidden">
                <Link href="/login">Sign in</Link>
              </Button>
            )}

            <a
              href="https://forms.gle/9sqL5NAwcmEwp8267"
              target="_blank"
              rel="noopener noreferrer"
              title="Feedback"
              className="inline-flex size-10 shrink-0 items-center justify-center rounded-md text-t2 hover:bg-fill hover:text-t1 sm:h-auto sm:w-auto sm:py-1 sm:text-[14px] sm:font-semibold"
            >
              <FeedbackIcon className="size-5 sm:hidden" />
              <span className="sr-only sm:not-sr-only">Feedback</span>
            </a>
          </div>
        </div>
      </header>

      <main id="main-content" className="pb-8">
        {children}
      </main>

      <footer
        className={`mx-auto w-full max-w-measure px-4 text-[12px] text-t3 ${
          tabless
            ? "pb-10"
            : "pb-[calc(4.75rem+env(safe-area-inset-bottom,0px))] sm:pb-10"
        }`}
      >
        Built by RiceApps.{" "}
        <Link href="/about" className="font-semibold text-primary">
          About
        </Link>
      </footer>

      {!tabless && (
        <nav
          aria-label="Main"
          className="fixed inset-x-0 bottom-0 z-10 grid grid-cols-4 border-t bg-card pb-[env(safe-area-inset-bottom)] sm:hidden"
        >
          {navigation.map(({ href, label, icon: Icon }) => {
            const current = isCurrent(href);
            return (
              <Link
                key={href}
                href={href}
                aria-current={current ? "page" : undefined}
                className={`flex flex-col items-center gap-1 px-1 pb-2.5 pt-2 text-[11px] font-semibold ${
                  current ? "text-primary" : "text-t3"
                }`}
              >
                <Icon className="size-[21px]" />
                {label}
              </Link>
            );
          })}
        </nav>
      )}
    </>
  );
}
