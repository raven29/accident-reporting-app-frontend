import type { ReactNode } from "react";
import {
  localDateString,
  timeOptions,
  type Validator,
} from "../../shared/helpers";
import type { AccidentFormApi, StringFieldName } from "./formTypes";

export const lineCls =
  "block w-full rounded-lg border border-field-border bg-field p-2.5 text-sm text-heading-text shadow-sm outline-none transition placeholder:text-placeholder hover:border-[#c5cbd4] focus:border-brand focus:ring-2 focus:ring-brand/20";

interface FieldProps {
  form: AccidentFormApi;
  name: StringFieldName;
  label: ReactNode;
  required?: boolean;
  bold?: boolean;
  type?: string;
  rows?: number;
  validate?: Validator;
  validateOnSubmit?: boolean;
  className?: string;
}

export function Field({
  form,
  name,
  label,
  required: isRequired,
  bold,
  type = "text",
  rows,
  validate,
  validateOnSubmit,
  className = "",
}: FieldProps) {
  return (
    <form.Field
      name={name}
      validators={
        validate
          ? {
              onChange: validate,
              onBlur: validate,
              ...(validateOnSubmit ? { onSubmit: validate } : {}),
            }
          : undefined
      }
    >
      {(field) => {
        const err =
          field.state.meta.isTouched && field.state.meta.errors.length > 0;
        return (
          <div className={`h-full flex flex-col justify-end ${className}`}>
            <label className="flex flex-col gap-1.5 text-sm font-medium text-heading-text">
              <span
                className={`shrink-0 ${bold ? "font-bold" : "font-semibold"} text-heading-text`}
              >
                {label}
                {isRequired && (
                  <span
                    className="ml-1"
                    style={{ color: "var(--color-brand)" }}
                    aria-label="required"
                  >
                    *
                  </span>
                )}
              </span>
              {type === "time" ? (
                <select
                  className={`${lineCls} cursor-pointer`}
                  value={field.state.value}
                  onChange={(e) => field.handleChange(e.target.value)}
                  onBlur={field.handleBlur}
                >
                  <option value="" disabled>
                    Select approximate time
                  </option>
                  {field.state.value &&
                    !timeOptions.includes(field.state.value) && (
                      <option value={field.state.value}>
                        {field.state.value}
                      </option>
                    )}
                  {timeOptions.map((time) => (
                    <option key={time} value={time}>
                      {time}
                    </option>
                  ))}
                </select>
              ) : rows ? (
                <textarea
                  rows={rows}
                  className={`${lineCls} resize-y`}
                  value={field.state.value}
                  onChange={(e) => field.handleChange(e.target.value)}
                  onBlur={field.handleBlur}
                />
              ) : (
                <input
                  type={type}
                  max={type === "date" ? localDateString() : undefined}
                  className={lineCls}
                  value={field.state.value}
                  onChange={(e) => field.handleChange(e.target.value)}
                  onBlur={field.handleBlur}
                />
              )}
            </label>
            <div className="min-h-4 text-red-700 text-xs mt-0.5">
              {err ? [...new Set(field.state.meta.errors)].join(", ") : null}
            </div>
          </div>
        );
      }}
    </form.Field>
  );
}

export function Section({
  n,
  title,
  children,
}: {
  n: number;
  title: string;
  children: ReactNode;
}) {
  return (
    <section className="mb-5 rounded-xl border border-divider bg-white p-4 sm:p-5">
      <h2 className="flex items-center gap-3 mb-5 border-b border-divider pb-4">
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand text-sm text-white">
          {n}
        </span>
        <span className="text-heading-text">{title}</span>
      </h2>
      <div className="space-y-2">{children}</div>
    </section>
  );
}

export function Note({ children }: { children: ReactNode }) {
  return (
    <p className="flex items-center gap-2 text-xs text-muted-text">
      <span className="inline-flex w-5 h-5 shrink-0 rounded-full border border-brand text-brand not-italic font-bold items-center justify-center">
        i
      </span>
      {children}
    </p>
  );
}
