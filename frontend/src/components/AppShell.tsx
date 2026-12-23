"use client";

import type { ComponentType, ReactNode, SVGProps } from "react";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { useAuth } from "@/lib/auth";

import { Wordmark } from "@/components/Logo";
import {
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
      <header className="sticky top-0 z-10 border-b bg-background">
        <div className="mx-auto flex h-14 w-full max-w-measure items-center gap-2 px-4">
          <Brand />

          {!bare && (
            <nav
              className="ml-auto hidden items-center gap-5 sm:flex"
              aria-label="Main"
            >
              {navigation.map(({ href, label }) => (
                <Link
                  key={href}
                  href={href}
                  aria-current={isCurrent(href) ? "page" : undefined}
                  className={`-my-1 py-1 text-[14px] transition-colors ${
                    isCurrent(href)
                      ? "font-medium text-primary"
                      : "text-t2 hover:text-primary"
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
            <Button asChild size="sm" className="ml-auto sm:hidden">
              <Link href="/login">Sign in</Link>
            </Button>
          )}
        </div>
      </header>

      <main id="main-content" className="pb-8">
        {children}
      </main>

      <footer
        className={`mx-auto w-full max-w-measure px-4 text-[12px] leading-5 text-t3 ${
          tabless
            ? "pb-10"
            : "pb-[calc(4.75rem+env(safe-area-inset-bottom,0px))] sm:pb-10"
        }`}
      >
        <p>
          Rice Carpool helps the Rice community share rides and split costs.
        </p>
        {/*
          Each item carries its separator in a left gap that the wrapper
          clips, so a link that wraps to a new line doesn't start with a dot.
          The wrapper's 4px of padding leaves room for a focus outline.
        */}
        <div className="-ml-1 overflow-x-clip pl-1">
          <p className="-ml-4 flex flex-wrap">
            <span className="pl-4">
              Have an idea or found a bug?{" "}
              <a
                href="https://forms.gle/9sqL5NAwcmEwp8267"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-block py-1 font-medium text-accent hover:underline"
              >
                Send feedback
              </a>
            </span>
            <span className="pl-4">
              <span aria-hidden="true" className="-ml-4 inline-block w-4 text-center">
                ·
              </span>
              <Link href="/privacy" className="inline-block py-1 font-medium text-accent hover:underline">
                Privacy Policy
              </Link>
            </span>
          </p>
        </div>
        <p>
          Built by RiceApps.{" "}
          <Link href="/about" className="inline-block py-1 font-medium text-accent hover:underline">
            About
          </Link>
        </p>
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
                className={`flex flex-col items-center gap-1 px-1 pb-2.5 pt-2 text-[12px] leading-4 ${
                  current ? "font-medium text-primary" : "text-t3"
                }`}
              >
                <Icon className="size-[22px]" />
                {label}
              </Link>
            );
          })}
        </nav>
      )}
    </>
  );
}
