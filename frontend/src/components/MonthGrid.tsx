"use client";

import { useEffect, useRef, useState } from "react";
import { dayKey, formatDayLabel } from "@/lib/ride";
import { ChevronLeftIcon, ChevronRightIcon } from "./icons";

const pad = (value: number) => String(value).padStart(2, "0");
const keyOf = (y: number, m: number, d: number) =>
  `${y}-${pad(m + 1)}-${pad(d)}`;

/** Add `days` to a day key, crossing month and year ends on UTC arithmetic. */
function shift(key: string, days: number): string {
  const [y, m, d] = key.split("-").map(Number);
  const moved = new Date(Date.UTC(y, m - 1, d + days));
  return keyOf(moved.getUTCFullYear(), moved.getUTCMonth(), moved.getUTCDate());
}

/**
 * One month of days, as our own control rather than the browser's. Shared by
 * the board's date filter and the post form, which differ only in whether the
 * past is selectable.
 *
 * Keyboard support follows the grid pattern rather than leaving 30 tab stops
 * in a row: one day holds the tab stop and the arrows move between days, a
 * week at a time vertically, with Home and End for the week's ends.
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

  /* The one day holding the tab stop. Arrow keys move it; focus follows. */
  const [active, setActive] = useState(value || min || today);
  const gridRef = useRef<HTMLDivElement>(null);
  const moved = useRef(false);

  useEffect(() => {
    if (!moved.current) return;
    moved.current = false;
    gridRef.current
      ?.querySelector<HTMLButtonElement>(`[data-day="${active}"]`)
      ?.focus();
  }, [active]);

  function moveTo(key: string) {
    moved.current = true;
    setActive(key);
    const [y, m] = key.split("-").map(Number);
    if (y !== cursor.year || m - 1 !== cursor.month) {
      setCursor({ year: y, month: m - 1 });
    }
  }

  function onKeyDown(event: React.KeyboardEvent<HTMLDivElement>) {
    const by: Record<string, number> = {
      ArrowLeft: -1,
      ArrowRight: 1,
      ArrowUp: -7,
      ArrowDown: 7,
      PageUp: -28,
      PageDown: 28,
    };
    if (event.key in by) {
      event.preventDefault();
      moveTo(shift(active, by[event.key]));
      return;
    }
    if (event.key === "Home" || event.key === "End") {
      event.preventDefault();
      const weekday = new Date(`${active}T00:00:00Z`).getUTCDay();
      moveTo(shift(active, event.key === "Home" ? -weekday : 6 - weekday));
    }
  }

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

      <div
        ref={gridRef}
        role="grid"
        aria-label="Choose a date"
        onKeyDown={onKeyDown}
        className="grid grid-cols-7 gap-0.5"
      >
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
              data-day={key}
              aria-label={formatDayLabel(key)}
              aria-pressed={selected}
              disabled={disabled}
              /* One tab stop for the whole grid; the arrows do the rest. */
              tabIndex={key === active ? 0 : -1}
              onFocus={() => setActive(key)}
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
