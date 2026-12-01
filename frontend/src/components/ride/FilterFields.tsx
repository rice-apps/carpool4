"use client";

import { useState, type ReactNode } from "react";

import { Popover } from "radix-ui";

import type { Location } from "@/gen/carpool/v1/ride_pb";

import { dayKey, formatDayLabel } from "@/lib/ride";

import { useIsDesktop } from "@/hooks/useIsDesktop";

import { MonthGrid } from "@/components/form/MonthGrid";
import {
  NativeDateInput,
  NativeSelect,
  PANEL,
  PopupSelect,
} from "@/components/form/controls";
import { SelectorIcon, TripsIcon } from "@/components/icons";

/* The kit's search field: a full pill with a quiet leading label. */
const PILL =
  "flex w-full min-w-0 rounded-full border border-edge bg-card transition-[border-color,box-shadow] hover:border-t3 disabled:opacity-60";
const PILL_FOCUS =
  "outline-none focus-visible:border-accent focus-visible:ring-[3px] focus-visible:ring-accent/20";

function Trigger({
  label,
  muted,
  children,
}: {
  label: string;
  muted: boolean;
  children: ReactNode;
}) {
  return (
    <span className="flex h-11 min-w-0 flex-1 items-center gap-3 pl-4 pr-4 text-left">
      <span className="w-9 shrink-0 text-[14px] text-t3">{label}</span>
      <span
        className={`min-w-0 flex-1 truncate text-[16px] ${muted ? "text-t2" : "font-medium text-t1"}`}
      >
        {children}
      </span>
      <SelectorIcon className="size-4 shrink-0 text-t3" />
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
  const title = locations.find((item) => item.id === value)?.title;
  const trigger = (
    <Trigger label={label} muted={!title}>
      {title ?? ANYWHERE}
    </Trigger>
  );

  return useIsDesktop() ? (
    <PopupSelect
      label={label}
      value={value}
      choices={choices}
      clearLabel={ANYWHERE}
      disabled={disabled}
      className={`${PILL} ${PILL_FOCUS}`}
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
      className={`relative ${PILL}`}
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
  /* The kit's chip: outlined while open-ended, blue-tinted once a day is set. */
  const chip = `relative inline-flex h-8 items-center gap-2.5 rounded-full border px-4 text-[14px] transition-[background-color,border-color,box-shadow] ${
    value
      ? "border-accent-soft bg-accent-soft font-medium text-primary"
      : "border-edge bg-card text-t2 hover:bg-fill hover:text-t1"
  }`;
  const trigger = (
    <>
      <TripsIcon className="size-4 shrink-0" />
      {value ? formatDayLabel(value) : "Any date"}
    </>
  );

  if (!desktop)
    return (
      <NativeDateInput
        label="Date"
        type="date"
        value={value}
        min={today}
        className={chip}
        onChange={onChange}
      >
        {trigger}
      </NativeDateInput>
    );

  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <Popover.Trigger
        aria-label="Date"
        className={`${chip} ${PILL_FOCUS}`}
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
