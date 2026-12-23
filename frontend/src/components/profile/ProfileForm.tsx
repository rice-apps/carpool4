"use client";

import { useState, type FormEvent } from "react";

import { useRouter } from "next/navigation";

import { useMutation, useQuery } from "@connectrpc/connect-query";
import { useQueryClient } from "@tanstack/react-query";

import {
  getUser,
  updateUser,
} from "@/gen/carpool/v1/user-UserService_connectquery";
import type { User } from "@/gen/carpool/v1/user_pb";

import { useAuth } from "@/lib/auth";
import { formatPhone } from "@/lib/phone";
import {
  isNotFound,
  isUnimplemented,
  requestErrorMessage,
} from "@/lib/requestError";
import { safeReturnTo } from "@/lib/returnTo";

import { useSignOut } from "@/hooks/useSignOut";

import { LoadingScreen } from "@/components/LoadingScreen";
import { PageHeading, PageShell } from "@/components/PageShell";
import { ProfileError } from "@/components/profile/ProfileError";
import {
  FormError,
  FormPanel,
  ReadOnlyField,
  TextField,
} from "@/components/form/Fields";
import { Button } from "@/components/ui/button";

export function ProfileForm({ onboarding = false }: { onboarding?: boolean }) {
  const profile = useQuery(getUser, {});

  if (profile.isLoading) return <LoadingScreen label="Loading your profile…" />;

  if (
    profile.error &&
    !isNotFound(profile.error) &&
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
        phone: phone.trim(),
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
    <PageShell>
      <PageHeading
        title={onboarding ? "Complete your profile" : "Your profile"}
        action={
          <Button
            type="button"
            variant="quiet"
            size="sm"
            className="self-start"
            onClick={() => void leave()}
          >
            Sign out
          </Button>
        }
      >
        {onboarding && "Add your name to post or join a ride."}
      </PageHeading>

      <form className="mt-5" onSubmit={(event) => void save(event)}>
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
          <ReadOnlyField label="Rice email" value={session?.user.email || ""} />
          <TextField
            label="Phone number"
            help="People on your rides can see your current number, including anyone still listed on past or canceled rides."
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
            className="px-4 pt-3 text-[14px] font-medium leading-6 text-accent sm:px-0"
            role="status"
          >
            Profile saved.
          </p>
        )}

        <div className="px-4 pt-5 sm:px-0">
          <Button type="submit" size="lg" disabled={update.isPending}>
            {update.isPending
              ? "Saving…"
              : onboarding
                ? "Finish profile"
                : "Save changes"}
          </Button>
        </div>
      </form>
    </PageShell>
  );
}
