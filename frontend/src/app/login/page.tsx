"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { LoadingScreen } from "@/components/LoadingScreen";
import { useAuth } from "@/lib/auth";
import { supabase } from "@/lib/supabase";
import { returnToKey, safeReturnTo } from "@/lib/returnTo";
import { Button } from "@/components/ui/button";

/**
 * The gate already told us where the visitor was heading, so say it back to
 * them. Arriving at a generic sign-in page after being bounced off a specific
 * one is the moment people ask "wait, why?".
 */
function reasonFor(next: string): string {
  if (next.startsWith("/rides/new"))
    return "Use your Rice Google account to post a ride.";
  if (next.startsWith("/my-rides"))
    return "Use your Rice Google account to see your rides.";
  if (next.startsWith("/profile"))
    return "Use your Rice Google account to manage your profile.";
  if (next.startsWith("/rides/"))
    return "Use your Rice Google account to join this ride.";
  return "Use your Rice Google account to post or join a ride.";
}

export default function LoginPage() {
  /*
   * useSearchParams needs a boundary in a prerendered route. Reading the query
   * in a useState initializer instead looks simpler and is wrong: the
   * initializer runs during prerender with no window, and hydration keeps that
   * value — so the page never learned where the visitor was heading.
   */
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
    <div className="mx-auto w-full max-w-measure px-4 py-10">
      <h1>Sign in</h1>
      <p className="mt-1 text-pretty text-[15px] leading-snug text-t2">
        {reasonFor(next)}
      </p>

      <Button
        size="lg"
        onClick={() => void signIn()}
        disabled={pending}
        className="mt-6 w-full sm:w-auto"
      >
        {pending ? "Opening Google…" : "Continue with Rice Google"}
      </Button>

      {error && (
        <p className="mt-3 text-[14px] text-destructive" role="alert">
          {error}
        </p>
      )}

      <p className="mt-3 text-[13px] text-t2">
        A Rice-managed Google account is required.
      </p>
      <Link
        href="/"
        className="mt-6 inline-block text-[14px] font-semibold text-primary underline"
      >
        Browse rides without signing in
      </Link>
    </div>
  );
}
