"use client";

import { useId } from "react";
import { get, type FieldErrors, type FieldValues, type Path, type UseFormReturn } from "react-hook-form";
import { Field, fieldAria } from "@/components/form/field";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/form/native-select";
import { Textarea } from "@/components/ui/textarea";

/**
 * react-hook-form-bound controls wrapped in the shared `<Field>` layout, so a form is one line per
 * field instead of a hand-rolled label/control/error trio. Ids come from `useId`, which keeps the
 * label, control and `aria-describedby` pairing correct even when two forms share a page.
 */

function errorMessage<T extends FieldValues>(errors: FieldErrors<T>, name: Path<T>): string | undefined {
  // `get` walks a dotted path, so a field in an array ("admins.0.email") finds its own message.
  const message = get(errors, name)?.message;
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

interface SelectFieldProps<T extends FieldValues> extends BaseProps<T> {
  options: { value: string; label: string }[];
  /** Label of the empty first option, whose value is `""`. */
  placeholder: string;
}

/** A native `<select>`: it registers with react-hook-form directly, with no controlled wrapper. */
export function SelectField<T extends FieldValues>({
  name, label, form, optional, required, description, className, inputClassName, disabled, options, placeholder,
}: SelectFieldProps<T>) {
  const id = useId();
  const error = errorMessage(form.formState.errors, name);
  const register = form.register;
  return (
    <Field label={label} htmlFor={id} error={error} optional={optional} required={required}
      description={description} className={className}>
      <NativeSelect id={id} disabled={disabled} className={inputClassName}
        {...fieldAria(id, error, description)} {...register(name)}>
        <option value="">{placeholder}</option>
        {options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
      </NativeSelect>
    </Field>
  );
}
