import { Link } from "react-router-dom";
import privacyPolicyUrl from "../../assets/PrivacyPolicy.pdf?url";
import { optionalDate, required } from "../../shared/helpers";
import { Field, Section } from "./FormElements";
import type { AccidentFormApi } from "./formTypes";
import DigitalSignature from "../DigitalSignature";

function privacyAccepted({ value }: { value: boolean }) {
  return value ? undefined : "You must accept the privacy policy";
}

export default function ReviewSections({
  form,
}: {
  form: AccidentFormApi;
}) {
  return (
    <>
      <form.Subscribe selector={(state) => state.values.accidentPersonRole}>
        {(role) =>
          role ? (
            <Section
              n={5}
              title={
                role === "Visitor"
                  ? "For the person involved in this accident"
                  : "For the Employee involved in this accident"
              }
            >
              <div className="grid items-end gap-4 sm:grid-cols-6">
                <div className="sm:col-span-4">
                  <form.Field
                    name="personSignature"
                    validators={{
                      onChange: required,
                      onBlur: required,
                      onSubmit: required,
                    }}
                  >
                    {(field) => (
                      <DigitalSignature
                        label="Digital signature"
                        value={field.state.value}
                        onChange={field.handleChange}
                        onBlur={field.handleBlur}
                        required
                        error={
                          field.state.meta.isTouched
                            ? [...new Set(field.state.meta.errors)].join(", ")
                            : undefined
                        }
                      />
                    )}
                  </form.Field>
                </div>
                <Field
                  form={form}
                  name="personDate"
                  label="Date"
                  type="date"
                  validate={optionalDate}
                  className="sm:col-span-2"
                />
              </div>
              <p className="text-xs text-muted-text">
                By signing this form, I agree that my personal information and
                accident details may be shared with authorised safety
                representatives where necessary for them to fulfil their legal
                health and safety responsibilities.
              </p>
            </Section>
          ) : null
        }
      </form.Subscribe>

      <Section n={6} title="For the Employer">
        <p className="text-xs">
          Is this accident reportable under the Reporting of Injuries, Diseases
          and Dangerous Occurrences Regulations (RIDDOR). To report it visit{" "}
          <a
            href="https://www.hse.gov.uk/riddor/report.htm"
            target="_blank"
            rel="noopener noreferrer"
            className="font-bold underline"
          >
            https://www.hse.gov.uk/riddor/report.htm
          </a>
        </p>
        <div className="grid gap-4 sm:grid-cols-3">
          <Field
            form={form}
            name="employerSignature"
            label={
              <>
                <b className="block">Please sign the record and date it.</b>
                <span className="mt-1 inline-block font-normal">Signature</span>
              </>
            }
            className="sm:col-span-1"
          />
          <Field
            form={form}
            name="employerDate"
            label="Date"
            type="date"
            validate={optionalDate}
            className="sm:col-span-1"
          />
        </div>
      </Section>

      <form.Subscribe selector={(state) => state.values.accidentPersonRole}>
        {(role) =>
          role === "Visitor" ? (
            <form.Field
              name="privacyAccepted"
              validators={{
                onChange: privacyAccepted,
                onBlur: privacyAccepted,
                onSubmit: privacyAccepted,
              }}
            >
              {(field) => (
                <div className="mb-4">
                  <label className="flex gap-3 items-start text-sm cursor-pointer">
                    <input
                      type="checkbox"
                      className="check"
                      checked={field.state.value}
                      onChange={(e) => field.handleChange(e.target.checked)}
                      onBlur={field.handleBlur}
                    />
                    <span>
                      I have read and accept the{" "}
                      <a
                        href={privacyPolicyUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="underline text-brand"
                      >
                        privacy policy
                      </a>
                      .
                      <span
                        className="ml-1"
                        style={{ color: "var(--color-brand)" }}
                        aria-label="required"
                      >
                        *
                      </span>
                    </span>
                  </label>
                  {field.state.meta.errors.length > 0 && (
                    <div className="text-red-700 text-xs mt-0.5">
                      {[...new Set(field.state.meta.errors)].join(", ")}
                    </div>
                  )}
                </div>
              )}
            </form.Field>
          ) : null
        }
      </form.Subscribe>
    </>
  );
}
