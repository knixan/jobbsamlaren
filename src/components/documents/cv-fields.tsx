"use client";

import { useId, type ReactNode } from "react";
import { ArrowDownIcon, ArrowUpIcon, PlusIcon, Trash2Icon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

type TextFieldProps = {
  label: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
  description?: string;
  multiline?: boolean;
  placeholder?: string;
  type?: "text" | "email" | "tel" | "url";
  autoComplete?: string;
  disabled?: boolean;
  className?: string;
};

export function TextField({
  label,
  value,
  onChange,
  error,
  description,
  multiline = false,
  type = "text",
  className,
  ...props
}: TextFieldProps) {
  const id = useId();
  const shared = {
    ...props,
    id,
    value,
    "aria-invalid": error ? true : undefined,
    "aria-describedby": error
      ? `${id}-error`
      : description
        ? `${id}-description`
        : undefined,
  };

  return (
    <Field className={className} data-invalid={error ? true : undefined}>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      {multiline ? (
        <Textarea
          {...shared}
          className="min-h-24"
          onChange={(event) => onChange(event.target.value)}
        />
      ) : (
        <Input
          {...shared}
          type={type}
          className="h-10 sm:h-9"
          onChange={(event) => onChange(event.target.value)}
        />
      )}
      {error ? (
        <FieldError id={`${id}-error`}>{error}</FieldError>
      ) : description ? (
        <FieldDescription id={`${id}-description`}>
          {description}
        </FieldDescription>
      ) : null}
    </Field>
  );
}

type Period = { start: string; end: string; current: boolean };

export function PeriodFields({
  value,
  onChange,
  startError,
  endError,
  currentLabel,
}: {
  value: Period;
  onChange: (value: Partial<Period>) => void;
  startError?: string;
  endError?: string;
  currentLabel: string;
}) {
  const id = useId();

  return (
    <>
      <TextField
        label="Start"
        value={value.start}
        placeholder="2022-08"
        error={startError}
        onChange={(start) => onChange({ start })}
      />
      <TextField
        label="Slut"
        value={value.current ? "" : value.end}
        placeholder={value.current ? "Pågående" : "2024-06"}
        disabled={value.current}
        error={endError}
        onChange={(end) => onChange({ end })}
      />
      <div className="flex items-center gap-2 sm:col-span-2">
        <Checkbox
          id={id}
          checked={value.current}
          onCheckedChange={(current) =>
            // Slutdatumet töms, annars stoppar ett fel i det låsta fältet Spara.
            onChange(current ? { current, end: "" } : { current })
          }
        />
        <label htmlFor={id} className="text-sm">
          {currentLabel}
        </label>
      </div>
    </>
  );
}

/** Lista av poster som går att lägga till, flytta och ta bort. */
export function ItemList<Item extends { id: string }>({
  items,
  max,
  itemLabel,
  addLabel,
  createItem,
  onChange,
  children,
  error,
}: {
  items: Item[];
  max: number;
  /** Namnet på en post, till exempel "Jobb 1". */
  itemLabel: (item: Item, index: number) => string;
  addLabel: string;
  createItem: () => Item;
  onChange: (items: Item[]) => void;
  children: (
    item: Item,
    index: number,
    update: (changes: Partial<Item>) => void,
  ) => ReactNode;
  error?: string;
}) {
  function move(index: number, step: -1 | 1) {
    const next = [...items];
    [next[index], next[index + step]] = [next[index + step], next[index]];
    onChange(next);
  }

  return (
    <div className="flex flex-col gap-4">
      {items.length > 0 ? (
        <ul className="flex flex-col gap-4">
          {items.map((item, index) => {
            const label = itemLabel(item, index);
            return (
              <li
                key={item.id}
                className="flex flex-col gap-3 rounded-xl border border-border p-3 sm:p-4"
              >
                <div className="flex items-center gap-1">
                  <p className="mb-0! min-w-0 flex-1 truncate text-sm font-medium">
                    {label}
                  </p>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    aria-label={`Flytta upp ${label}`}
                    disabled={index === 0}
                    onClick={() => move(index, -1)}
                  >
                    <ArrowUpIcon aria-hidden="true" />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    aria-label={`Flytta ner ${label}`}
                    disabled={index === items.length - 1}
                    onClick={() => move(index, 1)}
                  >
                    <ArrowDownIcon aria-hidden="true" />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    aria-label={`Ta bort ${label}`}
                    onClick={() =>
                      onChange(items.filter(({ id }) => id !== item.id))
                    }
                  >
                    <Trash2Icon aria-hidden="true" />
                  </Button>
                </div>
                {children(item, index, (changes) =>
                  onChange(
                    items.map((current) =>
                      current.id === item.id
                        ? { ...current, ...changes }
                        : current,
                    ),
                  ),
                )}
              </li>
            );
          })}
        </ul>
      ) : null}
      {error ? <FieldError>{error}</FieldError> : null}
      <Button
        type="button"
        variant="outline"
        className="self-start"
        disabled={items.length >= max}
        onClick={() => onChange([...items, createItem()])}
      >
        <PlusIcon data-icon="inline-start" aria-hidden="true" />
        {items.length >= max ? `Högst ${max}` : addLabel}
      </Button>
    </div>
  );
}

export function FieldGrid({
  className,
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className={cn("grid gap-3 sm:grid-cols-2", className)}>{children}</div>
  );
}
