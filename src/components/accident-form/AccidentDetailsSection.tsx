import { Field, Section, lineCls } from "./FormElements";
import type { AccidentFormApi } from "./formTypes";
import {
  all,
  minLen,
  notFuture,
  required,
} from "../../shared/helpers";

const treatmentOptions = [
  "No treatment required",
  "First aid provided at the workplace",
  "Medical advice sought (e.g. GP or NHS 111)",
  "Attended hospital or A&E",
  "Emergency services contacted",
  "Other (please specify)",
];

export default function AccidentDetailsSection({
  form,
}: {
  form: AccidentFormApi;
}) {
  return (
    <Section n={3} title="About the accident">
      <div className="grid items-end gap-4 sm:grid-cols-3">
        <Field
          form={form}
          name="date"
          label={
            <>
              <b>When it happened.</b> Date
            </>
          }
          type="date"
          required
          validate={notFuture}
          className="sm:col-span-1"
        />
        <Field
          form={form}
          name="time"
          label="Approx Time"
          type="time"
          required
          validate={required}
          className="sm:col-span-1"
        />
      </div>
      <Field
        form={form}
        name="location"
        label={
          <>
            <b>Where did it happen.</b> location &amp; address
          </>
        }
        required
        validate={required}
      />
      <form.Subscribe selector={(state) => state.values.accidentPersonRole}>
        {(role) =>
          role === "Visitor" ? (
            <Field
              form={form}
              name="visitPurpose"
              label="Why were you visiting Apexon?"
              required
              validate={required}
              validateOnSubmit
            />
          ) : null
        }
      </form.Subscribe>
      <Field
        form={form}
        name="description"
        label={
          <>
            <b>How the accident happened.</b> Give the cause if you can
          </>
        }
        rows={4}
        required
        validate={all(required, minLen(10))}
      />
      <Field
        form={form}
        name="injury"
        label="If the person who had the accident suffered an injury, say what it was"
      />
      <form.Field
        name="treatmentType"
        validators={{ onChange: required, onBlur: required }}
      >
        {(field) => {
          const err =
            field.state.meta.isTouched && field.state.meta.errors.length > 0;
          return (
            <div>
              <div className="sm:w-1/2">
                <label className="flex flex-col gap-1.5 text-sm font-medium text-heading-text">
                  <span className="font-semibold">
                    Was any first aid or medical attention required following
                    the accident?
                    <span
                      className="ml-1"
                      style={{ color: "var(--color-brand)" }}
                      aria-label="required"
                    >
                      *
                    </span>
                  </span>
                  <select
                    className={`${lineCls} cursor-pointer`}
                    value={field.state.value}
                    onChange={(e) => {
                      field.handleChange(e.target.value);
                      if (e.target.value !== "Other (please specify)") {
                        form.setFieldValue("actionTaken", "");
                      }
                    }}
                    onBlur={field.handleBlur}
                  >
                    <option value="" disabled>
                      Select an option
                    </option>
                    {treatmentOptions.map((option) => (
                      <option key={option} value={option}>
                        {option}
                      </option>
                    ))}
                  </select>
                </label>
                <div className="min-h-4 text-red-700 text-xs mt-0.5">
                  {err
                    ? [...new Set(field.state.meta.errors)].join(", ")
                    : null}
                </div>
              </div>
              {field.state.value === "Other (please specify)" && (
                <Field
                  form={form}
                  name="actionTaken"
                  label="Please provide details of any treatment received or other action taken following the accident"
                  rows={3}
                  required
                  validate={required}
                />
              )}
            </div>
          );
        }}
      </form.Field>
      <div className="grid items-end gap-4 pt-2 sm:grid-cols-3">
        <Field
          form={form}
          name="signature"
          label={
            <>
              <b className="block">Please sign the record and date it.</b>
              <span className="mt-1 inline-block font-normal">Signature</span>
            </>
          }
          required
          validate={required}
          className="sm:col-span-1"
        />
        <Field
          form={form}
          name="signDate"
          label="Date"
          type="date"
          required
          validate={notFuture}
          className="sm:col-span-1"
        />
      </div>
    </Section>
  );
}
