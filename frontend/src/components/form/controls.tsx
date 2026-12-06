"use client";

import type { ReactNode } from "react";

import { Select } from "radix-ui";

import { OVERLAY } from "@/components/form/classes";

export type Choice = { value: string; label: string };

export const PANEL =
  "z-50 overflow-hidden rounded-xl border border-edge bg-card shadow-overlay";

// Radix rejects "" as a value.
const EMPTY = "__empty";

const FOCUS =
  "focus-within:border-accent focus-within:ring-[3px] focus-within:ring-accent/20";

function Item({ value, children }: { value: string; children: ReactNode }) {
  return (
    <Select.Item
      value={value}
      className="cursor-pointer select-none rounded-lg px-3 py-2 text-[16px] leading-6 text-t1 outline-none data-[highlighted]:bg-fill data-[state=checked]:font-medium data-[state=checked]:text-primary"
    >
      <Select.ItemText>{children}</Select.ItemText>
    </Select.Item>
  );
}

type SelectProps = {
  label: string;
  value: string;
  choices: readonly Choice[];
  clearLabel?: string;
  disabled?: boolean;
  className: string;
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
          style={{
            minWidth: "var(--radix-select-trigger-width)",
            maxHeight: "var(--radix-select-content-available-height)",
          }}
        >
          <Select.Viewport className="p-1" style={{ scrollbarWidth: "thin" }}>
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
            // Not supported.
          }
        }}
        className={OVERLAY}
      />
    </span>
  );
}
