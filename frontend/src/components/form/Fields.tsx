"use client";

import { useState, type ReactNode, type ComponentProps } from "react";

import { Popover } from "radix-ui";

import { formatDayLabel } from "@/lib/ride";
import { cn } from "@/lib/utils";

import { useIsDesktop } from "@/hooks/useIsDesktop";

import { MonthGrid } from "@/components/form/MonthGrid";
import { BOX, BOX_FOCUS, CAPTION } from "@/components/form/classes";
import {
  NativeDateInput,
  NativeSelect,
  PANEL,
  PopupSelect,
  type Choice,
} from "@/components/form/controls";
import { SelectorIcon, TripsIcon } from "@/components/icons";
import { Clock } from "@/components/ride/Clock";

export function FormPanel({ children }: { children: ReactNode }) {
  return <div className="grid grid-cols-1 gap-5 px-4 sm:px-0">{children}</div>;
}

const CONTROL = `mt-1.5 block w-full px-3.5 py-2.5 text-[16px] leading-6 text-t1 placeholder:text-t3 ${BOX} ${BOX_FOCUS}`;

function Help({ children }: { children: ReactNode }) {
  return (
    <span className="mt-1.5 block text-[12px] leading-4 text-t2">
      {children}
    </span>
  );
}

/**
 * Popup triggers name themselves with aria-label, so this visible label is
 * hidden from assistive tech rather than read twice.
 */
function Labeled({
  label,
  help,
  children,
}: {
  label: string;
  help?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div>
      <span className={`block ${CAPTION}`} aria-hidden="true">
        {label}
      </span>
      {children}
      {help && <Help>{help}</Help>}
    </div>
  );
}

export function Field({
  label,
  help,
  children,
}: {
  label: string;
  help?: ReactNode;
  children: ReactNode;
}) {
  return (
    <label className="block">
      <span className={`block ${CAPTION}`}>{label}</span>
      {children}
      {help && <Help>{help}</Help>}
    </label>
  );
}

export function TextField({
  label,
  help,
  className,
  ...props
}: { label: string; help?: ReactNode } & ComponentProps<"input">) {
  return (
    <Field label={label} help={help}>
      <input {...props} className={cn(CONTROL, className)} />
    </Field>
  );
}

export function ReadOnlyField({
  label,
  help,
  value,
}: {
  label: string;
  help?: ReactNode;
  value: string;
}) {
  return (
    <Field label={label} help={help}>
      <span
        className={cn(CONTROL, "border-line bg-fill text-t2 hover:border-line")}
      >
        {value}
      </span>
    </Field>
  );
}

export function TextAreaField({
  label,
  help,
  className,
  ...props
}: { label: string; help?: ReactNode } & ComponentProps<"textarea">) {
  return (
    <Field label={label} help={help}>
      <textarea
        {...props}
        className={cn(CONTROL, "resize-y", className)}
      />
    </Field>
  );
}

function Row({
  placeholder,
  value,
  glyph,
}: {
  placeholder: string;
  value?: string;
  glyph: ReactNode;
}) {
  return (
    <span className="flex w-full min-w-0 items-center gap-2 px-3.5 py-2.5 text-left">
      <span
        className={`min-w-0 flex-1 truncate text-[16px] leading-6 ${value ? "text-t1" : "text-t3"}`}
      >
        {value || placeholder}
      </span>
      <span className="shrink-0 text-t2">{glyph}</span>
    </span>
  );
}

const TRIGGER = `mt-1.5 flex w-full min-w-0 ${BOX}`;

export function SelectField({
  label,
  value,
  options,
  placeholder = "Select…",
  required,
  disabled,
  onChange,
}: {
  label: string;
  value: string;
  options: readonly Choice[];
  placeholder?: string;
  required?: boolean;
  disabled?: boolean;
  onChange: (value: string) => void;
}) {
  const row = (
    <Row
      placeholder={placeholder}
      value={options.find((option) => option.value === value)?.label}
      glyph={<SelectorIcon className="size-4" />}
    />
  );

  return (
    <Labeled label={label}>
      {useIsDesktop() ? (
        <PopupSelect
          label={label}
          value={value}
          choices={options}
          disabled={disabled}
          className={`${TRIGGER} ${BOX_FOCUS} disabled:opacity-60`}
          onChange={onChange}
        >
          {row}
        </PopupSelect>
      ) : (
        <NativeSelect
          label={label}
          value={value}
          choices={options}
          clearLabel={placeholder}
          required={required}
          disabled={disabled}
          className={`relative ${TRIGGER}`}
          onChange={onChange}
        >
          {row}
        </NativeSelect>
      )}
    </Labeled>
  );
}

const pad = (value: number) => String(value).padStart(2, "0");

/** "2026-12-05T17:30" → ["2026-12-05", "17:30"] */
function split(value: string): [string, string] {
  const [day = "", time = ""] = value.split("T");
  return [day, time.slice(0, 5)];
}

function timeLabel(time: string): string {
  const [hour, minute] = time.split(":").map(Number);
  const hour12 = hour % 12 === 0 ? 12 : hour % 12;
  return `${hour12}:${pad(minute)} ${hour < 12 ? "AM" : "PM"}`;
}

function timeOptions(current: string): string[] {
  const slots: string[] = [];
  for (let minutes = 0; minutes < 24 * 60; minutes += 15) {
    slots.push(`${pad(Math.floor(minutes / 60))}:${pad(minutes % 60)}`);
  }
  if (current && !slots.includes(current)) {
    slots.push(current);
    slots.sort();
  }
  return slots;
}

type DateTimeProps = {
  label: string;
  /** A local "YYYY-MM-DDTHH:mm", or "" when unset. */
  value: string;
  /** Earliest allowed value, in the same shape. */
  min: string;
  onChange: (value: string) => void;
};

export function DateTimeField(props: DateTimeProps) {
  return (
    <Labeled label={props.label}>
      {useIsDesktop() ? (
        <CustomDateTime {...props} />
      ) : (
        <NativeDateTime {...props} />
      )}
    </Labeled>
  );
}

function NativeDateTime({ label, value, min, onChange }: DateTimeProps) {
  const [day, time] = split(value);
  return (
    <NativeDateInput
      label={label}
      type="datetime-local"
      value={value}
      min={min}
      required
      className={`relative ${TRIGGER}`}
      onChange={onChange}
    >
      <Row
        placeholder="Pick a date and time"
        value={
          day && time ? `${formatDayLabel(day)} at ${timeLabel(time)}` : ""
        }
        glyph={<TripsIcon className="size-4" />}
      />
    </NativeDateInput>
  );
}

function CustomDateTime({ label, value, min, onChange }: DateTimeProps) {
  const [open, setOpen] = useState(false);
  const [day, time] = split(value);
  const [minDay, minTime] = split(min);
  const [draftDay, setDraftDay] = useState("");
  const chosenDay = day || draftDay;
  const effectiveDay = chosenDay || minDay;

  const slots = timeOptions(time);
  const disabledSlot = (slot: string) =>
    effectiveDay === minDay && slot < minTime;
  const anchor = time || slots.find((slot) => !disabledSlot(slot));

  return (
    <div>
      <Popover.Root
        open={open}
        onOpenChange={(next) => {
          setOpen(next);
          if (!next) setDraftDay("");
        }}
      >
        <Popover.Trigger
          aria-label={label}
          className={`${TRIGGER} ${BOX_FOCUS}`}
        >
          <Row
            placeholder="Pick a date and time"
            value={
              day && time
                ? `${formatDayLabel(day)} at ${timeLabel(time)}`
                : chosenDay
                  ? `${formatDayLabel(chosenDay)} (pick a time)`
                  : ""
            }
            glyph={<TripsIcon className="size-4" />}
          />
        </Popover.Trigger>
        <Popover.Portal>
          <Popover.Content
            align="start"
            sideOffset={6}
            className={`${PANEL} flex gap-3 p-3`}
          >
            <MonthGrid
              value={chosenDay}
              min={minDay}
              onChange={(next) => {
                if (time) onChange(`${next}T${time}`);
                else setDraftDay(next);
              }}
            />
            <div
              role="group"
              aria-label="Departure time"
              className="h-[18rem] w-[8rem] shrink-0 overflow-y-auto border-l pl-3"
            >
              {slots.map((slot) => {
                const selected = slot === time;
                /* Only the earliest allowed day can have times behind it. */
                const disabled = disabledSlot(slot);
                return (
                  <button
                    key={slot}
                    type="button"
                    disabled={disabled}
                    aria-pressed={selected}
                    ref={
                      slot === anchor
                        ? (node) =>
                            node?.scrollIntoView({
                              block: selected ? "center" : "start",
                            })
                        : undefined
                    }
                    onClick={() => {
                      onChange(`${effectiveDay}T${slot}`);
                      setDraftDay("");
                      setOpen(false);
                    }}
                    className={`block w-full whitespace-nowrap rounded-full px-3 py-1.5 text-left text-[14px] tabular-nums outline-none ${
                      disabled
                        ? "text-t3 opacity-40"
                        : selected
                          ? "bg-primary font-medium text-primary-foreground"
                          : "hover:bg-fill"
                    }`}
                  >
                    <Clock value={timeLabel(slot)} />
                  </button>
                );
              })}
            </div>
          </Popover.Content>
        </Popover.Portal>
      </Popover.Root>
    </div>
  );
}

export function FormError({
  children,
  onRetry,
}: {
  children: ReactNode;
  onRetry?: () => void;
}) {
  return (
    <p
      className="px-4 pt-3 text-[14px] leading-6 text-destructive sm:px-0"
      role="alert"
    >
      {children}
      {onRetry && (
        <>
          {" "}
          <button
            type="button"
            onClick={onRetry}
            className="font-medium underline"
          >
            Try again
          </button>
        </>
      )}
    </p>
  );
}
