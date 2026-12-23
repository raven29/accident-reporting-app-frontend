import { useState } from "react";
import { Link } from "react-router-dom";
import type {
  AccidentData,
  AdditionalSupportingInformation,
} from "../store";
import {
  getCurrentApproxTime,
  localDateString,
  notFuture,
} from "../shared/helpers";
import type {
  AccidentPhoto,
  AdditionalAccidentPhotoGroup,
} from "../shared/photoStorage";
import { Field, lineCls, Section } from "./accident-form/FormElements";
import AccidentDetailsSection from "./accident-form/AccidentDetailsSection";
import PersonSections from "./accident-form/PersonSections";
import ReviewSections from "./accident-form/ReviewSections";
import SupportingPhotosSection, {
  SupportingPhotoFields,
} from "./accident-form/SupportingPhotosSection";
import { useAccidentForm } from "./accident-form/formTypes";

const empty: AccidentData = {
  date: "",
  time: "",
  firstName: "",
  surname: "",
  contactNumber: "",
  accidentPersonRole: "",
  visitPurpose: "",
  location: "",
  injury: "",
  treatmentType: "",
  description: "",
  actionTaken: "",
  reportedBy: "",
  address: "",
  postcode: "",
  fillerFirstName: "",
  fillerSurname: "",
  fillerContactNumber: "",
  fillerAddress: "",
  fillerPostcode: "",
  signature: "",
  signDate: "",
  consent: false,
  personSignature: "",
  personDate: "",
  employerSignature: "",
  employerDate: "",
};

interface AccidentFormProps {
  initialValues?: Partial<AccidentData>;
  initialPhotos?: AccidentPhoto[];
  initialAdditionalPhotoGroups?: AdditionalAccidentPhotoGroup[];
  initialAdditionalInformation?: AdditionalSupportingInformation[];
  readOnly?: boolean;
  onSubmit: (
    value: AccidentData,
    photos: AccidentPhoto[],
    newInformation: AdditionalSupportingInformation | undefined,
    newInformationPhotos: AccidentPhoto[],
  ) => void | Promise<void>;
  submitLabel: string;
}

export default function AccidentForm({
  initialValues,
  initialPhotos = [],
  initialAdditionalPhotoGroups = [],
  initialAdditionalInformation = [],
  readOnly = false,
  onSubmit,
  submitLabel,
}: AccidentFormProps) {
  const [photos, setPhotos] = useState(initialPhotos);
  const [newInformationPhotos, setNewInformationPhotos] = useState<
    AccidentPhoto[]
  >([]);
  const [newInformation, setNewInformation] = useState("");
  const [newInformationSignature, setNewInformationSignature] = useState("");
  const [newInformationDate, setNewInformationDate] =
    useState(localDateString);
  const [submitError, setSubmitError] = useState("");
  const saveValues = async (value: {
    privacyAccepted: boolean;
  } & AccidentData) => {
    let newEntry: AdditionalSupportingInformation | undefined;
    if (readOnly) {
      if (!newInformationSignature.trim()) {
        setSubmitError("A signature is required to save additional information.");
        return;
      }
      const dateError = notFuture({ value: newInformationDate });
      if (dateError) {
        setSubmitError(dateError);
        return;
      }
      if (!newInformation.trim() && newInformationPhotos.length === 0) {
        setSubmitError(
          "Add additional information or a supporting photo before saving.",
        );
        return;
      }
      newEntry = {
        id: crypto.randomUUID(),
        information: newInformation,
        signature: newInformationSignature,
        date: newInformationDate,
      };
    }

    const { privacyAccepted, ...data } = value;
    setSubmitError("");
    try {
      await onSubmit(data, photos, newEntry, newInformationPhotos);
    } catch (error) {
      setSubmitError(
        error instanceof Error ? error.message : "Unable to save the accident.",
      );
    }
  };
  const form = useAccidentForm({
    defaultValues: {
      ...empty,
      ...initialValues,
      accidentPersonRole:
        initialValues?.accidentPersonRole || "Employee of Apexon",
      time: initialValues?.time ?? getCurrentApproxTime(),
      personDate: initialValues?.personDate ?? localDateString(),
      employerDate: initialValues?.employerDate ?? localDateString(),
      privacyAccepted: readOnly,
    },
    onSubmit: saveValues,
  });

  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        event.stopPropagation();
        if (readOnly) {
          void saveValues(form.state.values);
        } else {
          form.handleSubmit();
        }
      }}
    >
      <fieldset
        disabled={readOnly}
        className="m-0 min-w-0 border-0 p-0"
      >
        <legend className="sr-only">Existing accident details</legend>
        <PersonSections form={form} />
        <AccidentDetailsSection form={form} />
      </fieldset>
      <SupportingPhotosSection
        photos={photos}
        setPhotos={setPhotos}
        readOnly={readOnly}
      />
      <fieldset
        disabled={readOnly}
        className="m-0 min-w-0 border-0 p-0"
      >
        <legend className="sr-only">Existing sign-off and employer details</legend>
        <ReviewSections form={form} />
      </fieldset>
      {readOnly && (
        <Section n={7} title="Additional Supporting Information">
          <div className="space-y-4">
            {initialAdditionalInformation.length ? (
              initialAdditionalInformation.map(
                (entry, index) => {
                  const entryPhotos =
                    initialAdditionalPhotoGroups.find(
                      (group) => group.entryId === entry.id,
                    )?.photos ?? [];
                  return (
                    <article
                      key={entry.id}
                      className="space-y-3 border-b border-divider pb-4 last:border-b-0"
                    >
                      <h3 className="font-semibold text-heading-text">
                        Previous Additional Information {index + 1}
                      </h3>
                      <fieldset
                        disabled
                        className="m-0 min-w-0 space-y-3 border-0 p-0"
                      >
                        <label className="flex flex-col gap-1.5 text-sm font-medium text-heading-text">
                          <span>Additional Information</span>
                          <textarea
                            rows={5}
                            className={`${lineCls} resize-y`}
                            value={entry.information}
                            readOnly
                          />
                        </label>
                        <div className="grid items-end gap-4 sm:grid-cols-3">
                          <label className="flex flex-col gap-1.5 text-sm font-medium text-heading-text sm:col-span-1">
                            <span>Signature</span>
                            <input
                              className={lineCls}
                              value={entry.signature}
                              readOnly
                            />
                          </label>
                          <label className="flex flex-col gap-1.5 text-sm font-medium text-heading-text sm:col-span-1">
                            <span>Date</span>
                            <input
                              type="date"
                              className={lineCls}
                              value={entry.date}
                              readOnly
                            />
                          </label>
                        </div>
                      </fieldset>
                      {entryPhotos.length > 0 && (
                        <div className="pt-2">
                          <h4 className="mb-2 text-sm font-semibold text-heading-text">
                            Supporting Photos
                          </h4>
                          <SupportingPhotoFields
                            photos={entryPhotos}
                            setPhotos={() => {}}
                            readOnly
                          />
                        </div>
                      )}
                    </article>
                  );
                },
              )
            ) : (
              <p className="text-sm text-muted-text">
                No additional information has been submitted.
              </p>
            )}
          </div>
          <div className="space-y-3 border-t border-divider pt-4">
            <h3 className="font-semibold text-heading-text">
              New Additional Information
            </h3>
            <label className="flex flex-col gap-1.5 text-sm font-medium text-heading-text">
              <span>Additional Information</span>
              <textarea
                rows={5}
                className={`${lineCls} resize-y`}
                value={newInformation}
                onChange={(event) => setNewInformation(event.target.value)}
              />
            </label>
            <div className="pt-2">
              <h4 className="mb-2 text-sm font-semibold text-heading-text">
                Supporting Photos
              </h4>
              <SupportingPhotoFields
                photos={newInformationPhotos}
                setPhotos={setNewInformationPhotos}
              />
            </div>
            <div className="grid items-end gap-4 pt-1 sm:grid-cols-3">
              <label className="flex flex-col gap-1.5 text-sm font-medium text-heading-text sm:col-span-1">
                <span>Signature *</span>
                <input
                  className={lineCls}
                  value={newInformationSignature}
                  onChange={(event) =>
                    setNewInformationSignature(event.target.value)
                  }
                />
                <span className="min-h-4 text-xs text-red-700">
                  {submitError.includes("signature") ? submitError : null}
                </span>
              </label>
              <label className="flex flex-col gap-1.5 text-sm font-medium text-heading-text sm:col-span-1">
                <span>Date *</span>
                <input
                  type="date"
                  max={localDateString()}
                  className={lineCls}
                  value={newInformationDate}
                  onChange={(event) =>
                    setNewInformationDate(event.target.value)
                  }
                />
              </label>
            </div>
          </div>
        </Section>
      )}

      <div className="flex gap-3 pt-2">
        <button
          type="submit"
          className="rounded-lg bg-brand px-6 py-3 font-bold text-white shadow-sm transition hover:bg-brand-hover focus:outline-none focus:ring-2 focus:ring-brand/30"
        >
          {submitLabel}
        </button>
        <Link
          to="/"
          className="rounded-lg border border-field-border px-6 py-3 font-semibold text-heading-text transition hover:bg-field-hover"
        >
          Cancel
        </Link>
      </div>
      {submitError && (
        <p role="alert" className="mt-3 text-sm text-red-700">
          {submitError}
        </p>
      )}
    </form>
  );
}
