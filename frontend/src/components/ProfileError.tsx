"use client";

import { requestErrorMessage } from "@/lib/requestError";

import { useSignOut } from "@/hooks/useSignOut";

import { Notice } from "@/components/Notice";
import { Button } from "@/components/ui/button";

/** Sign out matters here: a broken profile can strand someone, and retrying may never work. */
export function ProfileError({
  error,
  onRetry,
}: {
  error: unknown;
  onRetry: () => void;
}) {
  const signOut = useSignOut();
  return (
    <Notice
      alert
      title="We couldn’t load your profile"
      action={
        <>
          <Button variant="outline" onClick={onRetry}>
            Try again
          </Button>
          <Button variant="quiet" onClick={() => void signOut()}>
            Sign out
          </Button>
        </>
      }
    >
      {requestErrorMessage(
        error,
        "Getting your profile",
        "The server didn’t respond.",
      )}
    </Notice>
  );
}
