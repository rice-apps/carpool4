"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { useMutation, useQuery } from "@connectrpc/connect-query";
import { Code, ConnectError } from "@connectrpc/connect";
import { useQueryClient } from "@tanstack/react-query";
import {
  getUser,
  updateUser,
} from "@/gen/carpool/v1/user-UserService_connectquery";
import { type User } from "@/gen/carpool/v1/user_pb";
import { useAuth } from "@/lib/auth";
import { isUnimplemented, requestErrorMessage } from "@/lib/requestError";
import { formatPhone, phoneDigits } from "@/lib/phone";
import { safeReturnTo } from "@/lib/returnTo";
import { useSignOut } from "@/hooks/useSignOut";
import { Button } from "./ui/button";
import { ProfileError } from "./ProfileError";
import { FormError, FormPanel, ReadOnlyField, TextField } from "./form/Fields";

export function ProfileForm({ onboarding = false }: { onboarding?: boolean }) {
  const profile = useQuery(getUser, {});

  if (profile.isLoading)
    return (
      <p className="px-4 py-12 text-center text-[14px] text-t2" role="status">
        Loading your profile…
      </p>
    );

  const code = profile.error && ConnectError.from(profile.error).code;
  /*
   * NotFound is the normal onboarding case — an empty form is the right answer.
   * Unimplemented passes through for the same reason RouteGate lets it through:
   * the rest of the product stays usable while the profile service is built.
   * Anything else is a real failure, and it offers a way out rather than a
   * Try-again that may never succeed.
   */
  if (
    profile.error &&
    code !== Code.NotFound &&
    !isUnimplemented(profile.error)
  )
    return (
      <ProfileError
        error={profile.error}
        onRetry={() => void profile.refetch()}
      />
    );

  return <ProfileFields onboarding={onboarding} initial={profile.data?.user} />;
}

function ProfileFields({
  onboarding,
  initial,
}: {
  onboarding: boolean;
  initial?: User;
}) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { session } = useAuth();
  const signOut = useSignOut();
  const update = useMutation(updateUser);
  const [firstName, setFirstName] = useState(initial?.firstName || "");
  const [lastName, setLastName] = useState(initial?.lastName || "");
  const [phone, setPhone] = useState(formatPhone(initial?.phone || ""));
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSaved(false);
    if (!firstName.trim() || !lastName.trim()) {
      setError("Enter your first and last name.");
      return;
    }
    try {
      await update.mutateAsync({
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        phone: phoneDigits(phone),
      });
      await queryClient.invalidateQueries();
      if (onboarding) {
        const next = new URLSearchParams(window.location.search).get("next");
        router.replace(safeReturnTo(next));
      } else {
        setSaved(true);
      }
    } catch (cause) {
      setError(
        requestErrorMessage(
          cause,
          "Saving your profile",
          "Couldn’t save your profile.",
        ),
      );
    }
  }

  async function leave() {
    try {
      await signOut();
    } catch {
      setError("Couldn’t sign out. Try again.");
    }
  }

  return (
    <div className="mx-auto w-full max-w-measure pb-8 sm:px-4">
      <div className="px-4 pt-4 sm:px-0">
        <h1>{onboarding ? "Complete your profile" : "Your profile"}</h1>
        <p className="mt-0.5 text-[14px] text-t2">
          {onboarding
            ? "Add your name to post or join a ride."
            : "Manage your name and contact details."}
        </p>
      </div>

      <form className="mt-4" onSubmit={(event) => void save(event)}>
        <FormPanel>
          <TextField
            label="First name"
            value={firstName}
            onChange={(event) => setFirstName(event.target.value)}
            required
            maxLength={100}
            autoComplete="given-name"
            placeholder="Your first name"
          />
          <TextField
            label="Last name"
            value={lastName}
            onChange={(event) => setLastName(event.target.value)}
            required
            maxLength={100}
            autoComplete="family-name"
            placeholder="Your last name"
          />
          <ReadOnlyField
            label="Rice email"
            help="Your email comes from your Rice Google account."
            value={session?.user.email || ""}
          />
          <TextField
            label="Phone number"
            help="Required to post a ride. Only people on your ride can see it."
            type="tel"
            value={phone}
            onChange={(event) => setPhone(event.target.value)}
            maxLength={32}
            autoComplete="tel"
            placeholder="(713) 555-0123"
          />
        </FormPanel>

        {error && <FormError>{error}</FormError>}
        {saved && (
          <p
            className="px-4 pt-2 text-[14px] font-medium text-primary"
            role="status"
          >
            Profile saved.
          </p>
        )}

        <div className="flex flex-wrap items-center gap-2 px-4 pt-4 sm:px-0">
          <Button type="submit" disabled={update.isPending}>
            {update.isPending
              ? "Saving…"
              : onboarding
                ? "Finish profile"
                : "Save changes"}
          </Button>
          {/* Also on onboarding: a signed-in user who does not want to fill
              this in had no way off the page at all. */}
          <Button type="button" variant="quiet" onClick={() => void leave()}>
            Sign out
          </Button>
        </div>
      </form>
    </div>
  );
}
