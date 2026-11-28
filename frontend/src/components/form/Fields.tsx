"use client";

import { useState, type ReactNode, type ComponentProps } from "react";
import { Popover, Select } from "radix-ui";
import { useIsDesktop } from "@/hooks/useIsDesktop";
import { formatDayLabel } from "@/lib/ride";
import { MonthGrid } from "@/components/MonthGrid";
import { Clock } from "@/components/ride/Clock";
import { SelectorIcon, TripsIcon } from "@/components/icons";

/**
 * Form fields in the board's own language: a grouped panel of hairline-separated
 * rows, caption above value.
 *
 * Pickers follow the same rule as the board's filter bar — the OS control on a
 * touch device, where it beats anything we can build with a thumb, and our own
 * on a pointer. Text, number and notes stay plain inputs at every width: they
 * are fields to type in, not pickers, and the platform keyboard and validation
 * are worth more than a custom look.
 */
export function FormPanel({ children }: { children: ReactNode }) {
  return <div className="tt-group">{children}</div>;
}

const CONTROL =
  "mt-0.5 block w-full bg-transparent text-[15px] text-t1 outline-none placeholder:text-t3";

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
    <label className="block border-t px-4 py-2.5">
      <span className="block text-[11px] font-bold uppercase tracking-[0.09em] text-t3">
        {label}
      </span>
      {children}
      {help && (
        <span className="mt-1 block text-[12px] leading-snug text-t2">
          {help}
        </span>
      )}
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
      {/* className is merged, not dropped: spreading props and then setting
          className silently discarded every caller's override. */}
      <input {...props} className={`${CONTROL} ${className ?? ""}`} />
    </Field>
  );
}

/**
 * A value the form shows but does not collect. `readOnly` on an input still
 * takes focus and draws a caret, so it invites typing it will silently refuse;
 * this is text in the same shell, out of the tab order and out of the form.
 */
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
      <span className={`${CONTROL} text-t2`}>{value}</span>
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
        className={`${CONTROL} resize-y ${className ?? ""}`}
      />
    </Field>
  );
}

/*
 * One row spec for every picker: caption above, value below, a glyph at the
 * trailing edge. The native and the custom control both wear it, so the closed
 * state is identical whichever is underneath.
 */
function Row({
  label,
  placeholder,
  value,
  glyph,
}: {
  label: string;
  placeholder: string;
  value?: string;
  glyph: ReactNode;
}) {
  return (
    <span className="flex w-full items-center gap-2 px-4 py-2.5 text-left">
      <span className="grid min-w-0 flex-1 gap-px">
        <span className="text-[11px] font-bold uppercase tracking-[0.09em] text-t3">
          {label}
        </span>
        <span
          className={`truncate text-[15px] ${value ? "text-t1" : "text-t3"}`}
        >
          {value || placeholder}
        </span>
      </span>
      <span className="shrink-0 text-t2">{glyph}</span>
    </span>
  );
}

const PANEL = "z-50 overflow-hidden rounded-lg border bg-card shadow-overlay";

type SelectProps = {
  label: string;
  value: string;
  options: readonly { value: string; label: string }[];
  placeholder?: string;
  required?: boolean;
  disabled?: boolean;
  onChange: (value: string) => void;
};

/** Radix reserves the empty string, so the unset state needs a value of its own. */
const NONE = "none";

export function SelectField(props: SelectProps) {
  return useIsDesktop() ? (
    <CustomSelect {...props} />
  ) : (
    <NativeSelect {...props} />
  );
}

function NativeSelect({
  label,
  value,
  options,
  placeholder = "Select…",
  required,
  disabled,
  onChange,
}: SelectProps) {
  const selected = options.find((option) => option.value === value);
  return (
    <div className="relative border-t">
      <Row
        label={label}
        placeholder={placeholder}
        value={selected?.label}
        glyph={<SelectorIcon className="size-4" />}
      />
      {/* A real select, painted over rather than replaced, so a phone opens
          the OS picker and the keyboard still drives it. */}
      <select
        aria-label={label}
        required={required}
        disabled={disabled}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="absolute inset-0 cursor-pointer opacity-0"
      >
        <option value="">{placeholder}</option>
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </div>
  );
}

function CustomSelect({
  label,
  value,
  options,
  placeholder = "Select…",
  disabled,
  onChange,
}: SelectProps) {
  const selected = options.find((option) => option.value === value);
  return (
    <Select.Root
      value={value || NONE}
      disabled={disabled}
      onValueChange={(next) => onChange(next === NONE ? "" : next)}
    >
      <Select.Trigger
        aria-label={label}
        className="flex w-full border-t outline-none focus-visible:bg-fill"
      >
        <Row
          label={label}
          placeholder={placeholder}
          value={selected?.label}
          glyph={<SelectorIcon className="size-4" />}
        />
      </Select.Trigger>
      <Select.Portal>
        <Select.Content
          position="popper"
          sideOffset={6}
          className={PANEL}
          style={{ minWidth: "var(--radix-select-trigger-width)" }}
        >
          <Select.Viewport className="p-1">
            {options.map((option) => (
              <Select.Item
                key={option.value}
                value={option.value}
                className="cursor-pointer select-none rounded-md px-2.5 py-2 text-[15px] outline-none data-[highlighted]:bg-fill data-[state=checked]:font-semibold"
              >
                <Select.ItemText>{option.label}</Select.ItemText>
              </Select.Item>
            ))}
          </Select.Viewport>
        </Select.Content>
      </Select.Portal>
    </Select.Root>
  );
}

/* ── departure date and time ── */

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

/**
 * Quarter hours, which is as fine as a shared airport run is ever planned. An
 * existing ride posted on a different grid keeps its own time: it is added to
 * the list rather than rounded away under the person editing it.
 */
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
  return useIsDesktop() ? (
    <CustomDateTime {...props} />
  ) : (
    <NativeDateTime {...props} />
  );
}

function NativeDateTime({ label, value, min, onChange }: DateTimeProps) {
  const [day, time] = split(value);
  return (
    <div className="relative border-t">
      <Row
        label={label}
        placeholder="Pick a date and time"
        value={
          day && time ? `${formatDayLabel(day)} at ${timeLabel(time)}` : ""
        }
        glyph={<TripsIcon className="size-4" />}
      />
      <input
        type="datetime-local"
        aria-label={label}
        required
        value={value}
        min={min}
        onChange={(event) => onChange(event.target.value)}
        className="absolute inset-0 cursor-pointer opacity-0"
      />
    </div>
  );
}

function CustomDateTime({ label, value, min, onChange }: DateTimeProps) {
  const [open, setOpen] = useState(false);
  const [day, time] = split(value);
  const [minDay, minTime] = split(min);
  /* A day chosen before a time is not yet a value the form can hold. */
  const [draftDay, setDraftDay] = useState("");
  const chosenDay = day || draftDay;
  /*
   * Times stay live before a day is picked, defaulting to the earliest allowed
   * one. A whole column rendered disabled reads as broken, and picking a time
   * first — "the 5:30am run" — is how people actually think about this.
   */
  const effectiveDay = chosenDay || minDay;

  const slots = timeOptions(time);
  const disabledSlot = (slot: string) =>
    effectiveDay === minDay && slot < minTime;
  /*
   * Open on something useful. Late in the day most of this list is in the past,
   * and a column scrolled to a wall of greyed-out midnight hours looks broken
   * rather than full.
   */
  const anchor = time || slots.find((slot) => !disabledSlot(slot));

  return (
    <div className="border-t">
      <Popover.Root
        open={open}
        onOpenChange={(next) => {
          setOpen(next);
          if (!next) setDraftDay("");
        }}
      >
        <Popover.Trigger
          aria-label={label}
          className="flex w-full outline-none focus-visible:bg-fill"
        >
          <Row
            label={label}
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
              className="h-[15.25rem] w-[7.75rem] shrink-0 overflow-y-auto border-l pl-3"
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
                    className={`block w-full whitespace-nowrap rounded-md px-2 py-1.5 text-left text-[14px] tabular-nums outline-none ${
                      disabled
                        ? "text-t3 opacity-40"
                        : selected
                          ? "bg-primary font-bold text-primary-foreground"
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
    <p className="px-4 pt-2 text-[13px] text-destructive" role="alert">
      {children}
      {onRetry && (
        <>
          {" "}
          <button type="button" onClick={onRetry} className="underline">
            Try again
          </button>
        </>
      )}
    </p>
  );
}
