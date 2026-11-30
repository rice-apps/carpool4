"use client";

import type { ReactNode } from "react";

import { Select } from "radix-ui";

import { OVERLAY } from "@/components/form/classes";

export type Choice = { value: string; label: string };

export const PANEL =
  "z-50 overflow-hidden rounded-lg border bg-card shadow-overlay";

/* Radix rejects an empty value, so "nothing chosen" travels as this instead. */
const EMPTY = "__empty";

/*
 * The real control is transparent and sits on top, so its own focus ring is
 * invisible. The wrapper below it carries the indicator instead, matching what
 * the popup triggers show.
 */
const FOCUS = "focus-within:bg-fill";

function Item({ value, children }: { value: string; children: ReactNode }) {
  return (
    <Select.Item
      value={value}
      className="cursor-pointer select-none rounded-md px-2.5 py-2 text-[15px] outline-none data-[highlighted]:bg-fill data-[state=checked]:font-semibold"
    >
      <Select.ItemText>{children}</Select.ItemText>
    </Select.Item>
  );
}

type SelectProps = {
  label: string;
  value: string;
  choices: readonly Choice[];
  /** The row that clears the choice. Omitted where clearing is not offered. */
  clearLabel?: string;
  disabled?: boolean;
  className: string;
  /** What the viewer sees. Neither control draws its own chosen label. */
  children: ReactNode;
  onChange: (value: string) => void;
};

export function PopupSelect({
  label,
  value,
  choices,
  clearLabel,
  disabled,
  className,
  children,
  onChange,
}: SelectProps) {
  return (
    <Select.Root
      value={value || EMPTY}
      disabled={disabled}
      onValueChange={(next) => onChange(next === EMPTY ? "" : next)}
    >
      <Select.Trigger aria-label={label} className={className}>
        {children}
      </Select.Trigger>
      <Select.Portal>
        <Select.Content
          position="popper"
          sideOffset={6}
          className={PANEL}
          style={{ minWidth: "var(--radix-select-trigger-width)" }}
        >
          <Select.Viewport className="p-1">
            {clearLabel && <Item value={EMPTY}>{clearLabel}</Item>}
            {choices.map((choice) => (
              <Item key={choice.value} value={choice.value}>
                {choice.label}
              </Item>
            ))}
          </Select.Viewport>
        </Select.Content>
      </Select.Portal>
    </Select.Root>
  );
}

export function NativeSelect({
  label,
  value,
  choices,
  clearLabel,
  required,
  disabled,
  className,
  children,
  onChange,
}: SelectProps & { clearLabel: string; required?: boolean }) {
  return (
    <span className={`${className} ${FOCUS}`}>
      {children}
      <select
        aria-label={label}
        required={required}
        disabled={disabled}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className={OVERLAY}
      >
        <option value="">{clearLabel}</option>
        {choices.map((choice) => (
          <option key={choice.value} value={choice.value}>
            {choice.label}
          </option>
        ))}
      </select>
    </span>
  );
}

export function NativeDateInput({
  label,
  type,
  value,
  min,
  required,
  className,
  children,
  onChange,
}: {
  label: string;
  type: "date" | "datetime-local";
  value: string;
  min?: string;
  required?: boolean;
  className: string;
  children: ReactNode;
  onChange: (value: string) => void;
}) {
  return (
    <span className={`${className} ${FOCUS}`}>
      {children}
      <input
        type={type}
        aria-label={label}
        required={required}
        value={value}
        min={min}
        onChange={(event) => onChange(event.target.value)}
        onClick={(event) => {
          try {
            event.currentTarget.showPicker();
          } catch {
            /* Older browsers fall back to keyboard entry. */
          }
        }}
        className={OVERLAY}
      />
    </span>
  );
}
