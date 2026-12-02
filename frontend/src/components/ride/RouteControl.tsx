"use client";

import { useRef } from "react";

import type { Location } from "@/gen/carpool/v1/ride_pb";

import { CloseIcon, SwapIcon } from "@/components/icons";
import { DateField, Leg } from "@/components/ride/FilterFields";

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
  onClear: () => void;
};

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
  onClear,
}: Props) {
  const root = useRef<HTMLDivElement>(null);
  const showClear = Boolean(from || to);

  return (
    <div ref={root} className="px-4 pb-1 pt-4 sm:px-0 sm:pt-6">
      <div className="flex items-center gap-2">
        <div className="grid min-w-0 flex-1 gap-2">
          <Leg
            label="From"
            value={from}
            locations={locations}
            disabled={disabled}
            onChange={onFrom}
          />
          <Leg
            label="To"
            value={to}
            locations={locations}
            disabled={disabled}
            onChange={onTo}
          />
        </div>
        <button
          type="button"
          aria-label="Swap departure and arrival"
          onClick={onSwap}
          className="flex size-10 shrink-0 items-center justify-center rounded-full border border-edge bg-card text-primary transition-[background-color,border-color] hover:border-t3 hover:bg-fill"
        >
          <SwapIcon className="size-[18px] rotate-90" />
        </button>
      </div>

      <div className="mt-3 flex items-center gap-1">
        <DateField value={date} onChange={onDate} />
        {date && (
          <button
            type="button"
            aria-label="Show any date"
            onClick={() => onDate("")}
            className="flex size-8 items-center justify-center rounded-full text-t2 transition-colors hover:bg-fill hover:text-t1"
          >
            <CloseIcon className="size-4" />
          </button>
        )}
        {showClear && (
          <button
            type="button"
            onClick={() => {
              onClear();
              root.current
                ?.querySelector<HTMLElement>('[aria-label="From"]')
                ?.focus();
            }}
            className="-mr-3 ml-auto flex h-8 shrink-0 items-center rounded-full px-3 text-[14px] text-t2 transition-colors hover:bg-fill hover:text-t1"
          >
            Clear filters
          </button>
        )}
      </div>
    </div>
  );
}
