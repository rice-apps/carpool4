"use client";

import { useState, type ReactNode } from "react";
import { Popover, Select } from "radix-ui";
import type { Location } from "@/gen/carpool/v1/ride_pb";
import { formatDayLabel } from "@/lib/ride";
import { MonthGrid } from "@/components/MonthGrid";
import { SelectorIcon, TripsIcon } from "@/components/icons";

/** Radix reserves the empty string, so "anywhere" needs a value of its own. */
const ANY = "any";

/*
 * One trigger spec for every field: caption above, value below, a glyph at the
 * trailing edge. Both the native and the custom control wear it, so the closed
 * state is identical whichever is underneath.
 */
export function Trigger({
  label,
  children,
  glyph,
}: {
  label: string;
  children: ReactNode;
  glyph: ReactNode;
}) {
  return (
    <span className="flex min-w-0 flex-1 items-center gap-2 px-3 py-1.5">
      <span className="grid min-w-0 flex-1 gap-px text-left">
        <span className="text-[11px] font-bold uppercase tracking-[0.09em] text-t3">
          {label}
        </span>
        <span className="truncate text-[15px] font-semibold text-t1">
          {children}
        </span>
      </span>
      <span className="shrink-0 text-t2">{glyph}</span>
    </span>
  );
}

type LegProps = {
  label: string;
  value: string;
  locations: readonly Location[];
  disabled?: boolean;
  onChange: (value: string) => void;
};

/** Phones: the OS picker, with our trigger painted over it. */
export function NativeLeg({
  label,
  value,
  locations,
  disabled,
  onChange,
}: LegProps) {
  const title = locations.find((item) => item.id === value)?.title;
  return (
    <span className="relative flex min-w-0 flex-1">
      <Trigger label={label} glyph={<SelectorIcon className="size-4" />}>
        {title ?? "Anywhere"}
      </Trigger>
      <select
        aria-label={label}
        className="absolute inset-0 cursor-pointer opacity-0"
        value={value}
        disabled={disabled}
        onChange={(event) => onChange(event.target.value)}
      >
        <option value="">Anywhere</option>
        {locations.map((location) => (
          <option value={location.id} key={location.id}>
            {location.title}
          </option>
        ))}
      </select>
    </span>
  );
}

function Option({ value, children }: { value: string; children: ReactNode }) {
  return (
    <Select.Item
      value={value}
      className="cursor-pointer select-none rounded-md px-2.5 py-2 text-[15px] outline-none data-[highlighted]:bg-fill data-[state=checked]:font-semibold"
    >
      <Select.ItemText>{children}</Select.ItemText>
    </Select.Item>
  );
}

/** Pointer devices: our own listbox. */
export function SelectLeg({
  label,
  value,
  locations,
  disabled,
  onChange,
}: LegProps) {
  const title = locations.find((item) => item.id === value)?.title;
  return (
    <Select.Root
      value={value || ANY}
      disabled={disabled}
      onValueChange={(next) => onChange(next === ANY ? "" : next)}
    >
      <Select.Trigger
        aria-label={label}
        className="flex min-w-0 flex-1 outline-none focus-visible:bg-fill"
      >
        <Trigger label={label} glyph={<SelectorIcon className="size-4" />}>
          {title ?? "Anywhere"}
        </Trigger>
      </Select.Trigger>
      <Select.Portal>
        <Select.Content
          position="popper"
          sideOffset={6}
          className="z-50 overflow-hidden rounded-lg border bg-card shadow-overlay"
          style={{ minWidth: "var(--radix-select-trigger-width)" }}
        >
          <Select.Viewport className="p-1">
            <Option value={ANY}>Anywhere</Option>
            {locations.map((location) => (
              <Option key={location.id} value={location.id}>
                {location.title}
              </Option>
            ))}
          </Select.Viewport>
        </Select.Content>
      </Select.Portal>
    </Select.Root>
  );
}

type DateProps = { value: string; onChange: (value: string) => void };

/** Phones: the OS calendar, with our trigger painted over it. */
export function NativeDate({ value, onChange }: DateProps) {
  return (
    <span className="relative flex min-w-0 flex-1">
      <Trigger label="Date" glyph={<TripsIcon className="size-4" />}>
        {value ? formatDayLabel(value) : "Any date"}
      </Trigger>
      <input
        type="date"
        aria-label="Date"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        /* Desktop browsers only open the calendar from their own indicator,
           which is hidden here, so ask for it directly. */
        onClick={(event) => {
          try {
            event.currentTarget.showPicker();
          } catch {
            /* Older browsers fall back to keyboard entry. */
          }
        }}
        className="absolute inset-0 cursor-pointer opacity-0"
      />
    </span>
  );
}

/** Pointer devices: our own calendar. */
export function PopoverDate({ value, onChange }: DateProps) {
  const [open, setOpen] = useState(false);
  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <Popover.Trigger
        aria-label="Date"
        className="flex min-w-0 flex-1 outline-none focus-visible:bg-fill"
      >
        <Trigger label="Date" glyph={<TripsIcon className="size-4" />}>
          {value ? formatDayLabel(value) : "Any date"}
        </Trigger>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          align="start"
          sideOffset={6}
          className="z-50 rounded-lg border bg-card p-3 shadow-overlay"
        >
          <MonthGrid
            value={value}
            onChange={(next) => {
              onChange(next);
              setOpen(false);
            }}
          />
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
