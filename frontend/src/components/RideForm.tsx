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

import { requestErrorMessage } from "@/lib/requestError";
import { departureTime, localDateTime } from "@/lib/ride";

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

export function RideForm({ ride }: { ride?: Ride }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const locations = useQuery(listLocations, {});
  const profile = useQuery(getUser, {});
  const create = useMutation(createRide);
  const update = useMutation(updateRide);
  const saveProfile = useMutation(updateUser);
  const submitting = useRef(false);
  const [from, setFrom] = useState(ride?.departureLocation?.id || "");
  const [to, setTo] = useState(ride?.arrivalLocation?.id || "");
  const [when, setWhen] = useState(
    ride && departureTime(ride) ? localDateTime(departureTime(ride)!) : "",
  );
  const [capacity, setCapacity] = useState(ride?.capacity || 4);
  const [notes, setNotes] = useState(ride?.notes || "");
  const [phone, setPhone] = useState("");
  const [error, setError] = useState("");
  const minCapacity = ride?.riders.length || 1;
  const isPending =
    create.isPending || update.isPending || saveProfile.isPending;

  const user = profile.data?.user;
  /* Riders need a way to reach you, so the field appears here rather than
     sending anyone out to /profile and back. */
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
    const departure = new Date(when);
    if (!from || !to) return setError("Choose both locations.");
    if (from === to)
      return setError("Choose different departure and arrival locations.");
    if (
      !when ||
      Number.isNaN(departure.getTime()) ||
      departure.getTime() <= Date.now()
    )
      return setError("Choose a future departure time.");
    if (localDateTime(departure) !== when)
      return setError("Choose a valid local departure time.");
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
        // Names come along because the server requires them; only phone changes.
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
      router.push(savedRideId ? `/rides/${savedRideId}` : "/my-rides");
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

  const back = ride ? `/rides/${ride.id}` : "/";

  return (
    <PageShell>
      <div className="px-4 pt-3 sm:px-0">
        <BackLink href={back}>{ride ? "Back to ride" : "Find a ride"}</BackLink>
        <h1 className="mt-3">{ride ? "Edit your ride" : "Post a ride"}</h1>
        <p className="mt-0.5 text-[14px] text-t2">
          Add your route, departure time, and available space.
        </p>
      </div>

      <form className="mt-4" onSubmit={(event) => void save(event)}>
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
            min={localDateTime(new Date())}
            onChange={setWhen}
          />
          <TextField
            label="Total seats, including you"
            help={
              ride
                ? `${ride.riders.length} people are already on this ride.`
                : "For example, 4 means you and 3 other students."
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
            help={`${notes.length}/500 characters`}
            value={notes}
            onChange={(event) => setNotes(event.target.value)}
            maxLength={500}
            rows={3}
            placeholder="Where to meet, airport terminal, luggage space, or anything else"
          />
          {needsPhone && (
            <TextField
              label="Phone number"
              help="Only people on your ride can see this."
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

        <div className="flex flex-wrap items-center gap-2 px-4 pt-4 sm:px-0">
          <Button type="submit" disabled={isPending || locations.isLoading}>
            {isPending ? "Saving…" : ride ? "Save ride" : "Post ride"}
          </Button>
          <Button asChild variant="quiet">
            <Link href={back}>Cancel</Link>
          </Button>
        </div>
      </form>
    </PageShell>
  );
}
