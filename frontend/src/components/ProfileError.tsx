"use client";

import { requestErrorMessage } from "@/lib/requestError";
import { useSignOut } from "@/hooks/useSignOut";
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
    <section className="px-6 pt-12 text-center" role="alert">
      <h2>We couldn’t load your profile</h2>
      <p className="mx-auto mt-1.5 max-w-sm text-[14px] text-t2">
        {requestErrorMessage(
          error,
          "Getting your profile",
          "The server didn’t respond.",
        )}
      </p>
      <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
        <Button onClick={onRetry}>Try again</Button>
        <Button variant="quiet" onClick={() => void signOut()}>
          Sign out
        </Button>
      </div>
    </section>
  );
}
