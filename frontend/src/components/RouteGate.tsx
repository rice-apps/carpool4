"use client";

import { useEffect, type ReactNode } from "react";

import { useRouter } from "next/navigation";

import { useQuery } from "@connectrpc/connect-query";

import { getUser } from "@/gen/carpool/v1/user-UserService_connectquery";

import { useAuth } from "@/lib/auth";
import { isNotFound, isUnimplemented } from "@/lib/requestError";
import { onboardingHref, safeReturnTo } from "@/lib/returnTo";

import { LoadingScreen } from "@/components/LoadingScreen";
import { ProfileError } from "@/components/profile/ProfileError";

function currentDestination(): string {
  if (typeof window === "undefined") return "/";
  const { pathname, search, hash } = window.location;
  return safeReturnTo(`${pathname}${search}${hash}`);
}

export function RequireAuth({ children }: { children: ReactNode }) {
  const { session, loading, justSignedOut } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && !session) {
      router.replace(
        justSignedOut
          ? "/"
          : `/login?next=${encodeURIComponent(currentDestination())}`,
      );
    }
  }, [loading, session, justSignedOut, router]);

  if (loading || !session) return <LoadingScreen />;
  return children;
}

/** The signed-in student's profile, and whether it still needs onboarding. */
// oxlint-disable-next-line react/only-export-components -- Shares the gate's profile check with the board.
export function useProfileStatus({ enabled = true } = {}) {
  const query = useQuery(getUser, {}, { enabled });
  const { data, error } = query;
  const missing = Boolean(error && isNotFound(error));
  const incomplete = Boolean(
    data && !(data.user?.firstName && data.user?.lastName),
  );
  return { ...query, needsProfile: missing || incomplete };
}

function ProfileGate({ children }: { children: ReactNode }) {
  const router = useRouter();
  const { error, isLoading, refetch, needsProfile } = useProfileStatus();

  useEffect(() => {
    if (needsProfile) router.replace(onboardingHref(currentDestination()));
  }, [needsProfile, router]);

  if (isLoading || needsProfile) return <LoadingScreen />;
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
