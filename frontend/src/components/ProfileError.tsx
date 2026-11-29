"use client";

import { requestErrorMessage } from "@/lib/requestError";
import { useSignOut } from "@/hooks/useSignOut";
import { Notice } from "./Notice";
import { Button } from "./ui/button";

/**
 * Shown when the profile will not load. Sign out matters here more than
 * anywhere: a broken profile can strand someone on this screen, and retrying
 * may never succeed.
 */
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
          <Button onClick={onRetry}>Try again</Button>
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
