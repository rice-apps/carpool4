"use client";

import { useState } from "react";
import { dayKey, formatDayLabel } from "@/lib/ride";
import { ChevronLeftIcon, ChevronRightIcon } from "./icons";

const pad = (value: number) => String(value).padStart(2, "0");
const keyOf = (y: number, m: number, d: number) =>
  `${y}-${pad(m + 1)}-${pad(d)}`;

/**
 * One month of days, as our own control rather than the browser's. Shared by
 * the board's date filter and the post form, which differ only in whether the
 * past is selectable.
 *
 * @param min Earliest selectable day key. Earlier days render disabled.
 */
export function MonthGrid({
  value,
  min,
  onChange,
}: {
  value: string;
  min?: string;
  onChange: (value: string) => void;
}) {
  const today = dayKey(new Date());
  const [cursorYear, cursorMonth] = (value || min || today)
    .split("-")
    .map(Number);
  const [cursor, setCursor] = useState({
    year: cursorYear,
    month: cursorMonth - 1,
  });

  /* Built on UTC so month arithmetic never meets a daylight-saving change. */
  const first = new Date(Date.UTC(cursor.year, cursor.month, 1));
  const lead = first.getUTCDay();
  const length = new Date(
    Date.UTC(cursor.year, cursor.month + 1, 0),
  ).getUTCDate();
  const step = (by: number) => {
    const moved = new Date(Date.UTC(cursor.year, cursor.month + by, 1));
    setCursor({ year: moved.getUTCFullYear(), month: moved.getUTCMonth() });
  };

  return (
    <div className="w-[17rem]">
      <div className="mb-1.5 flex items-center justify-between">
        <button
          type="button"
          aria-label="Previous month"
          onClick={() => step(-1)}
          className="flex size-7 items-center justify-center rounded-md text-t2 hover:bg-fill"
        >
          <ChevronLeftIcon className="size-4" />
        </button>
        <span className="text-[14px] font-semibold">
          {new Intl.DateTimeFormat("en-US", {
            timeZone: "UTC",
            month: "long",
            year: "numeric",
          }).format(first)}
        </span>
        <button
          type="button"
          aria-label="Next month"
          onClick={() => step(1)}
          className="flex size-7 items-center justify-center rounded-md text-t2 hover:bg-fill"
        >
          <ChevronRightIcon className="size-4" />
        </button>
      </div>

      <div className="grid grid-cols-7 gap-0.5">
        {["S", "M", "T", "W", "T", "F", "S"].map((initial, index) => (
          <span
            key={index}
            aria-hidden="true"
            className="pb-1 text-center text-[11px] font-bold text-t3"
          >
            {initial}
          </span>
        ))}
        {Array.from({ length: lead }, (_, index) => (
          <span key={`lead-${index}`} />
        ))}
        {Array.from({ length }, (_, index) => {
          const day = index + 1;
          const key = keyOf(cursor.year, cursor.month, day);
          const selected = key === value;
          /* Keys are zero-padded, so a string compare is a date compare. */
          const disabled = Boolean(min) && key < min!;
          return (
            <button
              key={key}
              type="button"
              aria-label={formatDayLabel(key)}
              aria-pressed={selected}
              disabled={disabled}
              onClick={() => onChange(key)}
              className={`h-8 rounded-md text-[14px] tabular-nums outline-none ${
                disabled
                  ? "text-t3 opacity-40"
                  : selected
                    ? "bg-primary font-bold text-primary-foreground"
                    : key === today
                      ? "font-bold text-primary hover:bg-fill"
                      : "hover:bg-fill"
              }`}
            >
              {day}
            </button>
          );
        })}
      </div>
    </div>
  );
}
