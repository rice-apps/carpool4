"use client";

import { useEffect, type ReactNode } from "react";

import { useRouter } from "next/navigation";

import { Code, ConnectError } from "@connectrpc/connect";
import { useQuery } from "@connectrpc/connect-query";

import { getUser } from "@/gen/carpool/v1/user-UserService_connectquery";

import { useAuth } from "@/lib/auth";
import { isUnimplemented } from "@/lib/requestError";
import { safeReturnTo } from "@/lib/returnTo";

import { LoadingScreen } from "@/components/LoadingScreen";
import { ProfileError } from "@/components/ProfileError";

/**
 * Where to come back to after signing in. Read from the live URL because
 * usePathname drops the query string and the hash, which a filtered or
 * deep-linked page needs. Reading `window` also avoids `useSearchParams`,
 * which would force a Suspense boundary on all four layouts that mount this.
 */
function currentDestination(): string {
  if (typeof window === "undefined") return "/";
  const { pathname, search, hash } = window.location;
  return safeReturnTo(`${pathname}${search}${hash}`);
}

export function RequireAuth({ children }: { children: ReactNode }) {
  const { session, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && !session) {
      router.replace(`/login?next=${encodeURIComponent(currentDestination())}`);
    }
  }, [loading, session, router]);

  if (loading || !session) return <LoadingScreen />;
  return children;
}

function ProfileGate({ children }: { children: ReactNode }) {
  const router = useRouter();
  const { data, error, isLoading, refetch } = useQuery(getUser, {});
  const missing = error && ConnectError.from(error).code === Code.NotFound;
  /* Matches what the form actually requires, so nobody is asked twice. */
  const incomplete = data && !(data.user?.firstName && data.user?.lastName);
  const needsProfile = missing || incomplete;

  useEffect(() => {
    if (needsProfile) {
      router.replace(
        `/onboarding?next=${encodeURIComponent(currentDestination())}`,
      );
    }
  }, [needsProfile, router]);

  if (isLoading || needsProfile) return <LoadingScreen />;
  // Other operations can still be used while profile lookup is being built.
  if (error && isUnimplemented(error)) return children;
  if (error)
    return <ProfileError error={error} onRetry={() => void refetch()} />;
  return children;
}

export function RequireProfile({ children }: { children: ReactNode }) {
  return (
    <RequireAuth>
      <ProfileGate>{children}</ProfileGate>
    </RequireAuth>
  );
}
