"use client";

import { useId } from "react";
import { Controller, get, type FieldErrors, type FieldValues, type Path, type UseFormReturn } from "react-hook-form";
import { Field, fieldAria } from "@/components/form/field";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

/**
 * react-hook-form-bound controls wrapped in the shared `<Field>` layout, so a form is one line per
 * field instead of a hand-rolled label/control/error trio. Ids come from `useId`, which keeps the
 * label, control and `aria-describedby` pairing correct even when two forms share a page.
 */

function errorMessage<T extends FieldValues>(errors: FieldErrors<T>, name: Path<T>): string | undefined {
  // `get` walks a dotted path, so a field in an array ("admins.0.email") finds its own message.
  const message = (get(errors, name) as { message?: unknown } | undefined)?.message;
  return typeof message === "string" ? message : undefined;
}

interface BaseProps<T extends FieldValues> {
  name: Path<T>;
  label: React.ReactNode;
  /** The form the field belongs to; its `register` and `formState.errors` are read from here. */
  form: Pick<UseFormReturn<T>, "register" | "formState">;
  optional?: boolean;
  /** Marks the label with `*`, for a form where required fields are marked rather than implied. */
  required?: boolean;
  /** Help text under the control, read out with it via `aria-describedby`. */
  description?: React.ReactNode;
  className?: string;
  /** Extra classes for the control itself — e.g. `font-mono` for a code. */
  inputClassName?: string;
  disabled?: boolean;
}

interface TextFieldProps<T extends FieldValues> extends BaseProps<T> {
  multiline?: boolean;
  rows?: number;
  placeholder?: string;
  type?: React.HTMLInputTypeAttribute;
  autoComplete?: string;
  maxLength?: number;
}

export function TextField<T extends FieldValues>({
  name, label, form, optional, required, description, className, inputClassName, disabled,
  multiline, rows = 4, placeholder, type, autoComplete, maxLength,
}: TextFieldProps<T>) {
  const id = useId();
  const error = errorMessage(form.formState.errors, name);
  const register = form.register;
  const shared = {
    id,
    placeholder,
    maxLength,
    disabled,
    className: inputClassName,
    ...fieldAria(id, error, description),
    ...register(name),
  };
  return (
    <Field label={label} htmlFor={id} error={error} optional={optional} required={required}
      description={description} className={className}>
      {multiline
        ? <Textarea rows={rows} {...shared} />
        : <Input type={type} autoComplete={autoComplete} {...shared} />}
    </Field>
  );
}

interface SelectFieldProps<T extends FieldValues> extends Omit<BaseProps<T>, "form"> {
  form: Pick<UseFormReturn<T>, "control" | "formState">;
  options: { value: string; label: string }[];
  /** Label of the empty option, shown when no value is selected. */
  placeholder: string;
}

/** A themed `<Select>` bound to react-hook-form via `Controller`. */
export function SelectField<T extends FieldValues>({
  name, label, form, optional, required, description, className, inputClassName, disabled, options, placeholder,
}: SelectFieldProps<T>) {
  const id = useId();
  const error = errorMessage(form.formState.errors, name);
  return (
    <Field label={label} htmlFor={id} error={error} optional={optional} required={required}
      description={description} className={className}>
      <Controller
        control={form.control}
        name={name}
        render={({ field }) => {
          const selected = options.find((o) => o.value === field.value);
          return (
            <Select
              modal={false}
              value={field.value ? field.value : null}
              onValueChange={(value) => {
                field.onChange(value ?? "");
                field.onBlur();
              }}
              disabled={disabled}
            >
              <SelectTrigger
                id={id}
                className={cn(
                  "h-8 data-[size=default]:h-8 w-full rounded-md bg-transparent px-2.5 py-1 text-base font-normal shadow-none hover:bg-transparent md:text-sm dark:hover:bg-input/30",
                  inputClassName,
                )}
                {...fieldAria(id, error, description)}
              >
                <SelectValue placeholder={placeholder}>
                  {selected ? selected.label : undefined}
                </SelectValue>
              </SelectTrigger>
              <SelectContent style={{ maxHeight: "200px" }}>
                {options.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          );
        }}
      />
    </Field>
  );
}
