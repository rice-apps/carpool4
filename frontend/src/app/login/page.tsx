"use client";

import { Suspense, useEffect, useState } from "react";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";

import { useAuth } from "@/lib/auth";
import { returnToKey, safeReturnTo } from "@/lib/returnTo";
import { supabase } from "@/lib/supabase";

import { BackLink } from "@/components/BackLink";
import { LoadingScreen } from "@/components/LoadingScreen";

function reasonFor(next: string): string {
  const pathname = next.split(/[?#]/, 1)[0];
  if (pathname === "/rides/new")
    return "Use your Rice Google account to post a ride.";
  if (pathname.startsWith("/my-rides"))
    return "Use your Rice Google account to see your rides.";
  if (pathname.startsWith("/profile"))
    return "Use your Rice Google account to manage your profile.";
  if (pathname.startsWith("/rides/"))
    return "Use your Rice Google account to join this ride.";
  return "Use your Rice Google account to post or join a ride.";
}

export default function LoginPage() {
  return (
    <Suspense fallback={<LoadingScreen />}>
      <SignIn />
    </Suspense>
  );
}

function SignIn() {
  const router = useRouter();
  const { session, loading } = useAuth();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const next = safeReturnTo(useSearchParams().get("next"));

  useEffect(() => {
    if (!loading && session) router.replace(next);
  }, [loading, session, router, next]);

  async function signIn() {
    setPending(true);
    setError("");
    try {
      sessionStorage.setItem(returnToKey, next);
    } catch {
      /* Private mode: the ?next= on this URL is the fallback. */
    }
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: window.location.origin,
        queryParams: { hd: "rice.edu" },
      },
    });
    if (error) {
      // Supabase fails here on configuration or network, never on anything
      // the visitor typed, so its text has nothing to tell them.
      setError("Couldn’t reach Google. Try again.");
      setPending(false);
    }
  }

  if (loading || session) return <LoadingScreen />;

  return (
    <div className="mx-auto w-full max-w-measure px-4 pb-10 pt-4 sm:pt-6">
      <BackLink href="/">Find a ride</BackLink>
      <h1 className="mt-6">Sign in</h1>
      <p className="mt-1 text-pretty text-[15px] leading-[22px] text-t2">
        {reasonFor(next)}
      </p>

      <button
        type="button"
        onClick={() => void signIn()}
        disabled={pending}
        className="mt-5 rounded-full hover:shadow-sm disabled:opacity-60"
      >
        <img
          src="/sign-in-with-google.png"
          width={180}
          height={40}
          alt="Sign in with Google"
        />
      </button>

      {pending && (
        <p className="mt-3 text-[14px] text-t2" role="status">
          Opening Google…
        </p>
      )}

      {error && (
        <p className="mt-3 text-[14px] leading-6 text-destructive" role="alert">
          {error}
        </p>
      )}

      <Link
        href="/privacy"
        className="mt-3 block w-fit text-[14px] font-medium text-accent underline"
      >
        Privacy Policy
      </Link>
    </div>
  );
}
