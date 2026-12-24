"use client";

import { useRef, useState, type FormEvent } from "react";

import Link from "next/link";
import { useRouter } from "next/navigation";

import { timestampFromDate } from "@bufbuild/protobuf/wkt";
import { useMutation, useQuery } from "@connectrpc/connect-query";
import { useQueryClient } from "@tanstack/react-query";

import {
  createRide,
  listLocations,
  updateRide,
} from "@/gen/carpool/v1/ride-RideService_connectquery";
import type { Ride } from "@/gen/carpool/v1/ride_pb";
import {
  getUser,
  updateUser,
} from "@/gen/carpool/v1/user-UserService_connectquery";

import { useEmailNotifications } from "@/hooks/useEmailNotifications";
import { requestErrorMessage } from "@/lib/requestError";
import { rideHref } from "@/lib/rideLink";
import {
  departureTime,
  earliestHoustonDateTime,
  houstonDateTime,
  parseHoustonDateTime,
} from "@/lib/ride";

import { BackLink } from "@/components/BackLink";
import { PageShell } from "@/components/PageShell";
import {
  DateTimeField,
  FormError,
  FormPanel,
  SelectField,
  TextAreaField,
  TextField,
} from "@/components/form/Fields";
import { Button } from "@/components/ui/button";

export function RideForm({
  ride,
  fromSearch = false,
}: {
  ride?: Ride;
  fromSearch?: boolean;
}) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const locations = useQuery(listLocations, {});
  const profile = useQuery(getUser, {});
  const create = useMutation(createRide);
  const update = useMutation(updateRide);
  const saveProfile = useMutation(updateUser);
  const emailNotifications = useEmailNotifications();
  const submitting = useRef(false);
  const [from, setFrom] = useState(ride?.departureLocation?.id || "");
  const [to, setTo] = useState(ride?.arrivalLocation?.id || "");
  const original = ride ? departureTime(ride) : null;
  const originalWhen = original ? houstonDateTime(original) : "";
  const [when, setWhen] = useState(originalWhen);
  const [capacity, setCapacity] = useState(ride?.capacity || 4);
  const [notes, setNotes] = useState(ride?.notes || "");
  const [phone, setPhone] = useState("");
  const [error, setError] = useState("");
  const minCapacity = ride?.riders.length || 1;
  const isPending =
    create.isPending || update.isPending || saveProfile.isPending;

  const user = profile.data?.user;
  const needsPhone = !ride && Boolean(user) && !user?.phone;

  const options =
    locations.data?.locations.map((location) => ({
      value: location.id,
      label: location.title,
    })) ?? [];

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting.current) return;
    setError("");
    // Re-parsing an untouched time could pick the wrong pass of a fall-back hour.
    const departure =
      original && when === originalWhen ? original : parseHoustonDateTime(when);
    if (!from || !to) return setError("Choose both locations.");
    if (from === to)
      return setError("Choose different departure and arrival locations.");
    if (!departure || departure.getTime() <= Date.now())
      return setError("Choose a future departure time.");
    if (!Number.isInteger(capacity) || capacity < minCapacity)
      return setError(
        `Capacity must be at least ${minCapacity}, including everyone already on this ride.`,
      );
    if (notes.length > 500)
      return setError("Notes must be 500 characters or fewer.");
    if (needsPhone && !phone.trim())
      return setError("Add a phone number so riders can reach you.");

    submitting.current = true;
    try {
      if (needsPhone && user) {
        await saveProfile.mutateAsync({
          firstName: user.firstName,
          lastName: user.lastName,
          phone: phone.trim(),
        });
      }
      const input = {
        departureLocationId: from,
        arrivalLocationId: to,
        departureTime: timestampFromDate(departure),
        capacity,
        notes: notes.trim(),
      };
      const result = ride
        ? await update.mutateAsync({ id: ride.id, ...input })
        : await create.mutateAsync(input);
      await queryClient.invalidateQueries();
      const savedRideId = result.ride?.id || ride?.id;
      router.push(savedRideId ? rideHref(savedRideId) : "/my-rides");
    } catch (cause) {
      setError(
        requestErrorMessage(
          cause,
          ride ? "Updating rides" : "Posting rides",
          ride ? "Couldn’t save your changes." : "Couldn’t post the ride.",
        ),
      );
      submitting.current = false;
    }
  }

  const back = ride ? rideHref(ride.id) : "/";
  const showBackLink = Boolean(ride) || fromSearch;

  let notificationMessage: string | null = null;
  if (emailNotifications) {
    notificationMessage = ride
      ? "Riders will get an email if you change the route or departure time."
      : "You’ll get an email when someone joins or leaves your ride.";
  }
  const showNotice = !ride || Boolean(notificationMessage);

  return (
    <PageShell>
      <div className="px-4 pt-4 sm:px-0 sm:pt-6">
        {showBackLink && (
          <BackLink href={back}>
            {ride ? "Back to ride" : "Back to results"}
          </BackLink>
        )}
        <h1 className={showBackLink ? "mt-3" : undefined}>
          {ride ? "Edit your ride" : "Post a ride"}
        </h1>
      </div>

      <form className="mt-5" onSubmit={(event) => void save(event)}>
        <FormPanel>
          <SelectField
            label="Leaving from"
            value={from}
            options={options}
            placeholder="Select a location"
            required
            disabled={locations.isLoading}
            onChange={setFrom}
          />
          <SelectField
            label="Going to"
            value={to}
            options={options}
            placeholder="Select a location"
            required
            disabled={locations.isLoading}
            onChange={setTo}
          />
          <DateTimeField
            label="Departure date and time"
            value={when}
            min={earliestHoustonDateTime()}
            onChange={setWhen}
          />
          <TextField
            label="Total seats, including you"
            help={
              ride
                ? `${ride.riders.length} people are already on this ride.`
                : undefined
            }
            type="number"
            min={minCapacity}
            step={1}
            required
            value={capacity}
            onChange={(event) => setCapacity(Number(event.target.value))}
          />
          <TextAreaField
            label="Notes for riders (optional)"
            help={`Visible to anyone with a Rice account. ${notes.length}/500 characters`}
            value={notes}
            onChange={(event) => setNotes(event.target.value)}
            maxLength={500}
            rows={3}
            placeholder="Where to meet, airport terminal, luggage space, or anything else"
          />
          {needsPhone && (
            <TextField
              label="Phone number"
              help="We’ll save this number to your profile. People on your past and canceled rides can see it too."
              type="tel"
              value={phone}
              onChange={(event) => setPhone(event.target.value)}
              maxLength={32}
              autoComplete="tel"
              placeholder="(713) 555-0123"
            />
          )}
        </FormPanel>

        {locations.error && (
          <FormError onRetry={() => void locations.refetch()}>
            {requestErrorMessage(
              locations.error,
              "Getting locations",
              "Couldn’t load locations.",
            )}
          </FormError>
        )}
        {!ride && profile.error && (
          <FormError onRetry={() => void profile.refetch()}>
            {requestErrorMessage(
              profile.error,
              "Getting your profile",
              "Couldn’t load your profile.",
            )}
          </FormError>
        )}
        {error && <FormError>{error}</FormError>}

        {showNotice && (
          <div className="space-y-1 px-4 pt-5 text-[14px] leading-5 text-t2 sm:px-0">
            {!ride && (
              <p>Once riders join, you’ll see each other’s contact info on the ride page.</p>
            )}
            {notificationMessage && <p>{notificationMessage}</p>}
          </div>
        )}
        <div
          className={`flex flex-wrap items-center gap-3 px-4 sm:px-0 ${showNotice ? "pt-3" : "pt-5"}`}
        >
          <Button
            type="submit"
            size="lg"
            disabled={isPending || locations.isLoading}
          >
            {isPending ? "Saving…" : ride ? "Save ride" : "Post ride"}
          </Button>
          {ride && (
            <Button asChild variant="quiet" size="lg">
              <Link href={back}>Cancel</Link>
            </Button>
          )}
        </div>
      </form>
    </PageShell>
  );
}
