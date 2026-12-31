/**
 * Reusable form input components.
 *
 * One field style everywhere: a 44px box with a hairline border, a crisp ink
 * outline on focus (no glow), and plain labels above. Errors show a red border
 * and a short message underneath.
 */
"use client";

import { forwardRef, type InputHTMLAttributes, type ReactNode, type TextareaHTMLAttributes, type SelectHTMLAttributes, useState } from "react";
import { cn } from "@/utils/cn";
import { AlertCircle } from "lucide-react";

/** Shared look of every text field, select and textarea. Also used by raw inputs. */
export const fieldBase =
  "field-control block w-full rounded-md border bg-white text-[15px] text-brand-950 transition-[border-color,box-shadow] duration-150 placeholder:text-stone-400 hover:border-stone-400 focus:outline-none disabled:cursor-not-allowed disabled:bg-stone-50 disabled:text-stone-500 disabled:hover:border-stone-300";
const fieldOk = "border-stone-300 focus:border-brand-950 focus:shadow-[0_0_0_1px_var(--color-brand-950)]";
const fieldBad = "border-danger-500 hover:border-danger-600 focus:border-danger-600 focus:shadow-[0_0_0_1px_var(--color-danger-600)]";

function FieldLabel({ htmlFor, children }: { htmlFor?: string; children: ReactNode }) {
  return (
    <label htmlFor={htmlFor} className="mb-1.5 block text-sm font-medium text-brand-900">
      {children}
    </label>
  );
}

function FieldMessage({ id, error, hint }: { id?: string; error?: string; hint?: string }) {
  if (error) {
    return (
      <p id={id ? `${id}-error` : undefined} className="mt-1.5 flex items-start gap-1.5 text-[13px] text-danger-700" role="alert">
        <AlertCircle className="mt-[2px] h-3.5 w-3.5 shrink-0" aria-hidden />
        <span>{error}</span>
      </p>
    );
  }
  if (hint) {
    return (
      <p id={id ? `${id}-hint` : undefined} className="mt-1.5 text-[13px] text-stone-500">
        {hint}
      </p>
    );
  }
  return null;
}

const describedBy = (id: string | undefined, error?: string, hint?: string) =>
  id && error ? `${id}-error` : id && hint ? `${id}-hint` : undefined;

// =============================================================================
// INPUT
// =============================================================================

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  hint?: string;
}

const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ className, label, error, hint, id, type, ...props }, ref) => {
    return (
      <div>
        {label && <FieldLabel htmlFor={id}>{label}</FieldLabel>}
        <input
          ref={ref}
          id={id}
          type={type}
          className={cn(fieldBase, "h-11 px-3.5", error ? fieldBad : fieldOk, className)}
          aria-invalid={error ? "true" : undefined}
          aria-describedby={describedBy(id, error, hint)}
          {...props}
        />
        <FieldMessage id={id} error={error} hint={hint} />
      </div>
    );
  },
);
Input.displayName = "Input";

// =============================================================================
// PASSWORD INPUT
// =============================================================================

export type PasswordInputProps = Omit<InputProps, "type">;

const PasswordInput = forwardRef<HTMLInputElement, PasswordInputProps>(
  ({ className, label, error, hint, id, ...props }, ref) => {
    const [showPassword, setShowPassword] = useState(false);

    return (
      <div>
        {label && <FieldLabel htmlFor={id}>{label}</FieldLabel>}
        <div className="relative">
          <input
            ref={ref}
            id={id}
            type={showPassword ? "text" : "password"}
            className={cn(fieldBase, "h-11 pl-3.5 pr-16", error ? fieldBad : fieldOk, className)}
            aria-invalid={error ? "true" : undefined}
            aria-describedby={describedBy(id, error, hint)}
            {...props}
          />
          <button
            type="button"
            className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded px-2.5 py-1 text-[13px] font-medium text-stone-600 transition-colors hover:bg-stone-100 hover:text-brand-950 focus-visible:outline-2 focus-visible:outline-brand-950"
            onClick={() => setShowPassword((v) => !v)}
            aria-label={showPassword ? "Hide password" : "Show password"}
            aria-controls={id}
          >
            {showPassword ? "Hide" : "Show"}
          </button>
        </div>
        <FieldMessage id={id} error={error} hint={hint} />
      </div>
    );
  },
);
PasswordInput.displayName = "PasswordInput";

// =============================================================================
// TEXTAREA
// =============================================================================

export interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  error?: string;
  hint?: string;
}

const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, label, error, hint, id, ...props }, ref) => {
    return (
      <div>
        {label && <FieldLabel htmlFor={id}>{label}</FieldLabel>}
        <textarea
          ref={ref}
          id={id}
          className={cn(fieldBase, "min-h-[96px] resize-y px-3.5 py-2.5 leading-relaxed", error ? fieldBad : fieldOk, className)}
          aria-invalid={error ? "true" : undefined}
          aria-describedby={describedBy(id, error, hint)}
          {...props}
        />
        <FieldMessage id={id} error={error} hint={hint} />
      </div>
    );
  },
);
Textarea.displayName = "Textarea";

// =============================================================================
// SELECT
// =============================================================================

export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  error?: string;
  hint?: string;
  options: SelectOption[];
  placeholder?: string;
}

const Select = forwardRef<HTMLSelectElement, SelectProps>(
  ({ className, label, error, hint, id, options, placeholder, ...props }, ref) => {
    return (
      <div>
        {label && <FieldLabel htmlFor={id}>{label}</FieldLabel>}
        <select
          ref={ref}
          id={id}
          className={cn(fieldBase, "field-select h-11 appearance-none pl-3.5 pr-10", error ? fieldBad : fieldOk, className)}
          aria-invalid={error ? "true" : undefined}
          aria-describedby={describedBy(id, error, hint)}
          {...props}
        >
          {placeholder && (
            <option value="" disabled>
              {placeholder}
            </option>
          )}
          {options.map((opt) => (
            <option key={opt.value} value={opt.value} disabled={opt.disabled}>
              {opt.label}
            </option>
          ))}
        </select>
        <FieldMessage id={id} error={error} hint={hint} />
      </div>
    );
  },
);
Select.displayName = "Select";

// =============================================================================
// CHECKBOX
// =============================================================================

export interface CheckboxProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "type"> {
  label: ReactNode;
  error?: string;
}

const Checkbox = forwardRef<HTMLInputElement, CheckboxProps>(
  ({ className, label, error, id, ...props }, ref) => {
    return (
      <div>
        <label htmlFor={id} className="flex cursor-pointer select-none items-start gap-2.5">
          <input
            ref={ref}
            id={id}
            type="checkbox"
            className={cn("field-check mt-[3px]", className)}
            {...props}
          />
          <span className="text-sm text-brand-900">{label}</span>
        </label>
        {error && (
          <p className="ml-[26px] mt-1 text-[13px] text-danger-700" role="alert">
            {error}
          </p>
        )}
      </div>
    );
  },
);
Checkbox.displayName = "Checkbox";

export { Input, PasswordInput, Textarea, Select, Checkbox };
