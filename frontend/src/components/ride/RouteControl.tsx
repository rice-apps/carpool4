"use client";

import type { Location } from "@/gen/carpool/v1/ride_pb";
import { useIsDesktop } from "@/hooks/useIsDesktop";
import { SwapIcon } from "@/components/icons";
import { NativeDate, NativeLeg, PopoverDate, SelectLeg } from "./FilterFields";

type Props = {
  locations: readonly Location[];
  from: string;
  to: string;
  /** A Houston calendar day as YYYY-MM-DD, or "" for any date. */
  date: string;
  disabled?: boolean;
  onFrom: (value: string) => void;
  onTo: (value: string) => void;
  onDate: (value: string) => void;
  onSwap: () => void;
};

/** From, To, swap — and the day the flight is on. Nothing else belongs here. */
export function RouteControl({
  locations,
  from,
  to,
  date,
  disabled,
  onFrom,
  onTo,
  onDate,
  onSwap,
}: Props) {
  const isDesktop = useIsDesktop();
  const Leg = isDesktop ? SelectLeg : NativeLeg;
  const DateField = isDesktop ? PopoverDate : NativeDate;

  return (
    <div className="mx-3 mb-2.5 mt-3.5 overflow-hidden rounded-lg border bg-card sm:mx-0 sm:mt-5">
      <div className="flex items-stretch">
        <Leg
          label="From"
          value={from}
          locations={locations}
          disabled={disabled}
          onChange={onFrom}
        />
        <span className="w-px shrink-0 bg-[var(--line)]" aria-hidden="true" />
        <Leg
          label="To"
          value={to}
          locations={locations}
          disabled={disabled}
          onChange={onTo}
        />
        <button
          type="button"
          aria-label="Swap departure and arrival"
          onClick={onSwap}
          className="flex w-11 shrink-0 items-center justify-center border-l text-t2 transition-[background-color] hover:bg-fill"
        >
          <SwapIcon className="size-[18px]" />
        </button>
      </div>

      <div className="flex items-stretch border-t">
        <DateField value={date} onChange={onDate} />
        {date && (
          <button
            type="button"
            onClick={() => onDate("")}
            className="shrink-0 border-l px-3 text-[12px] font-bold text-primary hover:bg-fill"
          >
            Any date
          </button>
        )}
      </div>
    </div>
  );
}
