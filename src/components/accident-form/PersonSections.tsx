import { Field, Section } from "./FormElements";
import {
  all,
  localDateString,
  postcode,
  required,
} from "../../shared/helpers";
import type { AccidentFormApi } from "./formTypes";

export default function PersonSections({ form }: { form: AccidentFormApi }) {
  return (
    <>
      <Section n={1} title="About the person that had the accident">
        <form.Field
          name="accidentPersonRole"
          validators={{ onChange: required, onBlur: required }}
        >
          {(field) => {
            const err =
              field.state.meta.isTouched &&
              field.state.meta.errors.length > 0;
            return (
              <fieldset>
                <legend className="mb-2 text-sm font-semibold text-heading-text">
                  Who has had the accident?
                  <span
                    className="ml-1"
                    style={{ color: "var(--color-brand)" }}
                    aria-label="required"
                  >
                    *
                  </span>
                </legend>
                <div className="flex flex-col gap-2 sm:flex-row sm:gap-6">
                  {["Employee of Apexon", "Visitor"].map((option) => (
                    <label
                      key={option}
                      className="inline-flex cursor-pointer items-center gap-2 text-sm text-heading-text"
                    >
                      <input
                        type="radio"
                        name={field.name}
                        value={option}
                        checked={field.state.value === option}
                        onChange={() => {
                          if (field.state.value !== option) {
                            form.setFieldValue("visitPurpose", "");
                            form.setFieldValue("personSignature", "");
                            form.setFieldValue("personDate", localDateString());
                            form.setFieldValue("privacyAccepted", false);
                          }
                          field.handleChange(option);
                        }}
                        onBlur={field.handleBlur}
                        className="h-4 w-4 accent-brand"
                      />
                      {option}
                    </label>
                  ))}
                </div>
                <div className="min-h-4 text-red-700 text-xs mt-1">
                  {err
                    ? [...new Set(field.state.meta.errors)].join(", ")
                    : null}
                </div>
              </fieldset>
            );
          }}
        </form.Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field
            form={form}
            name="firstName"
            label="First name"
            required
            validate={required}
          />
          <Field
            form={form}
            name="surname"
            label="Surname"
            required
            validate={required}
          />
        </div>
        <Field
          form={form}
          name="address"
          label="Address"
          required
          validate={required}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <Field
            form={form}
            name="postcode"
            label="Postcode"
            required
            validate={all(required, postcode)}
          />
          <Field
            form={form}
            name="contactNumber"
            label="Contact Number"
            type="tel"
            required
            validate={required}
          />
        </div>
      </Section>

      <Section n={2} title="About you, the person logging this accident">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field
            form={form}
            name="fillerFirstName"
            label="First name"
            required
            validate={required}
          />
          <Field
            form={form}
            name="fillerSurname"
            label="Surname"
            required
            validate={required}
          />
        </div>
        <Field
          form={form}
          name="fillerAddress"
          label="Address"
          required
          validate={required}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <Field
            form={form}
            name="fillerPostcode"
            label="Postcode"
            required
            validate={all(required, postcode)}
          />
          <Field
            form={form}
            name="fillerContactNumber"
            label="Contact Number"
            type="tel"
            required
            validate={required}
          />
        </div>
      </Section>
    </>
  );
}
