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

function ProfileGate({ children }: { children: ReactNode }) {
  const router = useRouter();
  const { data, error, isLoading, refetch } = useQuery(getUser, {});
  const missing = error && ConnectError.from(error).code === Code.NotFound;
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
