"use client";

import { useId } from "react";
import type { FieldErrors, FieldValues, Path, UseFormReturn } from "react-hook-form";
import { Field, fieldAria } from "@/components/form/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

/**
 * react-hook-form-bound controls wrapped in the shared `<Field>` layout, so a form is one line per
 * field instead of a hand-rolled label/control/error trio. Ids come from `useId`, which keeps the
 * label, control and `aria-describedby` pairing correct even when two forms share a page.
 */

function errorMessage<T extends FieldValues>(errors: FieldErrors<T>, name: Path<T>): string | undefined {
  const message = errors[name]?.message;
  return typeof message === "string" ? message : undefined;
}

interface BaseProps<T extends FieldValues> {
  name: Path<T>;
  label: React.ReactNode;
  /** The form the field belongs to; its `register` and `formState.errors` are read from here. */
  form: Pick<UseFormReturn<T>, "register" | "formState">;
  optional?: boolean;
  className?: string;
}

interface TextFieldProps<T extends FieldValues> extends BaseProps<T> {
  multiline?: boolean;
  rows?: number;
}

export function TextField<T extends FieldValues>({
  name, label, form, optional, className, multiline, rows = 4,
}: TextFieldProps<T>) {
  const id = useId();
  const error = errorMessage(form.formState.errors, name);
  const register = form.register;
  return (
    <Field label={label} htmlFor={id} error={error} optional={optional} className={className}>
      {multiline
        ? <Textarea id={id} rows={rows} {...fieldAria(id, error)} {...register(name)} />
        : <Input id={id} {...fieldAria(id, error)} {...register(name)} />}
    </Field>
  );
}

interface SelectFieldProps<T extends FieldValues> extends BaseProps<T> {
  options: { value: string; label: string }[];
  /** Label of the empty first option, whose value is `""`. */
  placeholder: string;
}

/** A native `<select>`: it registers with react-hook-form directly, with no controlled wrapper. */
export function SelectField<T extends FieldValues>({
  name, label, form, optional, className, options, placeholder,
}: SelectFieldProps<T>) {
  const id = useId();
  const error = errorMessage(form.formState.errors, name);
  const register = form.register;
  return (
    <Field label={label} htmlFor={id} error={error} optional={optional} className={className}>
      <select
        id={id}
        {...fieldAria(id, error)}
        {...register(name)}
        className={cn(
          "h-8 w-full min-w-0 rounded-lg border border-input bg-transparent px-2.5 py-1 text-base outline-none transition-colors",
          "focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50",
          "aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 md:text-sm",
        )}
      >
        <option value="">{placeholder}</option>
        {options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
      </select>
    </Field>
  );
}
