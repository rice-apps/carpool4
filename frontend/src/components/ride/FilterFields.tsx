"use client";

import { useState, type ReactNode } from "react";

import { Popover } from "radix-ui";

import type { Location } from "@/gen/carpool/v1/ride_pb";

import { dayKey, formatDayLabel } from "@/lib/ride";

import { useIsDesktop } from "@/hooks/useIsDesktop";

import { MonthGrid } from "@/components/form/MonthGrid";
import { CAPTION } from "@/components/form/classes";
import {
  NativeDateInput,
  NativeSelect,
  PANEL,
  PopupSelect,
} from "@/components/form/controls";
import { SelectorIcon, TripsIcon } from "@/components/icons";

function Trigger({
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
        <span className={CAPTION}>{label}</span>
        <span className="truncate text-[15px] font-semibold text-t1">
          {children}
        </span>
      </span>
      <span className="shrink-0 text-t2">{glyph}</span>
    </span>
  );
}

const ANYWHERE = "Anywhere";

export function Leg({
  label,
  value,
  locations,
  disabled,
  onChange,
}: {
  label: string;
  value: string;
  locations: readonly Location[];
  disabled?: boolean;
  onChange: (value: string) => void;
}) {
  const choices = locations.map((location) => ({
    value: location.id,
    label: location.title,
  }));
  const trigger = (
    <Trigger label={label} glyph={<SelectorIcon className="size-4" />}>
      {locations.find((item) => item.id === value)?.title ?? ANYWHERE}
    </Trigger>
  );

  return useIsDesktop() ? (
    <PopupSelect
      label={label}
      value={value}
      choices={choices}
      clearLabel={ANYWHERE}
      disabled={disabled}
      className="flex min-w-0 flex-1 outline-none focus-visible:bg-fill"
      onChange={onChange}
    >
      {trigger}
    </PopupSelect>
  ) : (
    <NativeSelect
      label={label}
      value={value}
      choices={choices}
      clearLabel={ANYWHERE}
      disabled={disabled}
      className="relative flex min-w-0 flex-1"
      onChange={onChange}
    >
      {trigger}
    </NativeSelect>
  );
}

export function DateField({
  value,
  onChange,
}: {
  value: string;
  onChange: (value: string) => void;
}) {
  const desktop = useIsDesktop();
  const [open, setOpen] = useState(false);
  /* Search only covers upcoming rides, so past days can't be picked. */
  const today = dayKey(new Date());
  const trigger = (
    <Trigger label="Date" glyph={<TripsIcon className="size-4" />}>
      {value ? formatDayLabel(value) : "Any date"}
    </Trigger>
  );

  if (!desktop)
    return (
      <NativeDateInput
        label="Date"
        type="date"
        value={value}
        min={today}
        className="relative flex min-w-0 flex-1"
        onChange={onChange}
      >
        {trigger}
      </NativeDateInput>
    );

  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <Popover.Trigger
        aria-label="Date"
        className="flex min-w-0 flex-1 outline-none focus-visible:bg-fill"
      >
        {trigger}
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          align="start"
          sideOffset={6}
          className={`${PANEL} p-3`}
        >
          <MonthGrid
            value={value}
            min={today}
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
