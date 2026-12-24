import {
  useEffect,
  useState,
  type ChangeEvent,
  type Dispatch,
  type SetStateAction,
} from "react";
import imageCompression from "browser-image-compression";
import {
  createAccidentPhoto,
  isSupportedPhoto,
  MAX_ACCIDENT_PHOTOS,
  MAX_COMPRESSED_PHOTO_SIZE_BYTES,
  MAX_PHOTO_SIZE_BYTES,
  PHOTO_ACCEPT,
  type AccidentPhoto,
} from "../../shared/photoStorage";
import { lineCls, Section } from "./FormElements";

function PhotoThumbnail({ photo }: { photo: AccidentPhoto }) {
  const [previewUrl, setPreviewUrl] = useState("");
  const [previewFailed, setPreviewFailed] = useState(false);

  useEffect(() => {
    const url = URL.createObjectURL(photo.blob);
    setPreviewUrl(url);
    setPreviewFailed(false);
    return () => URL.revokeObjectURL(url);
  }, [photo]);

  return (
    <div className="h-20 w-20 shrink-0">
      <div className="h-full w-full overflow-hidden rounded-md border border-divider bg-field">
        {previewUrl && !previewFailed ? (
          <a
            href={previewUrl}
            target="_blank"
            rel="noopener noreferrer"
            title="Open full image in a new window"
          >
            <img
              src={previewUrl}
              alt={`Preview of ${photo.name}`}
              className="h-full w-full object-cover"
              onError={() => setPreviewFailed(true)}
            />
          </a>
        ) : (
          <div className="flex h-full items-center justify-center px-1 text-center text-[10px] text-muted-text">
            Preview unavailable
          </div>
        )}
      </div>
    </div>
  );
}

export function SupportingPhotoFields({
  photos,
  setPhotos,
  readOnly = false,
}: {
  photos: AccidentPhoto[];
  setPhotos: Dispatch<SetStateAction<AccidentPhoto[]>>;
  readOnly?: boolean;
}) {
  const [photoError, setPhotoError] = useState("");
  const [isCompressing, setIsCompressing] = useState(false);

  const handlePhotoChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.currentTarget.files ?? []);
    event.currentTarget.value = "";
    if (files.length === 0) return;

    const availableSlots = MAX_ACCIDENT_PHOTOS - photos.length;
    const unsupportedFiles = files.filter((file) => !isSupportedPhoto(file));
    const oversizedFiles = files.filter(
      (file) => file.size > MAX_PHOTO_SIZE_BYTES,
    );
    const validFiles = files.filter(
      (file) =>
        isSupportedPhoto(file) && file.size <= MAX_PHOTO_SIZE_BYTES,
    );
    const errors: string[] = [];

    if (unsupportedFiles.length > 0) {
      errors.push("Only image files are accepted.");
    }
    if (oversizedFiles.length > 0) {
      errors.push("Each photo must be 12 MB or smaller.");
    }
    if (validFiles.length > availableSlots) {
      errors.push(
        `You can attach up to ${availableSlots} more photo${availableSlots === 1 ? "" : "s"}.`,
      );
      setPhotoError(errors.join(" "));
      return;
    }

    setIsCompressing(true);
    try {
      const processedPhotos: AccidentPhoto[] = [];
      for (const file of validFiles) {
        try {
          let processedFile = file;
          if (file.size >= MAX_COMPRESSED_PHOTO_SIZE_BYTES) {
            const compressedFile = await imageCompression(file, {
              maxSizeMB: 1.9,
              maxWidthOrHeight: 1920,
              fileType: "image/jpeg",
              useWebWorker: false,
            });
            if (compressedFile.size >= MAX_COMPRESSED_PHOTO_SIZE_BYTES) {
              throw new Error("could not be compressed below 2 MB");
            }
            const baseName = file.name.replace(/\.[^.]+$/, "") || "photo";
            processedFile = new File([compressedFile], `${baseName}.jpg`, {
              type: "image/jpeg",
              lastModified: file.lastModified,
            });
          }
          processedPhotos.push(createAccidentPhoto(processedFile));
        } catch (error) {
          errors.push(
            `${file.name}: ${
              error instanceof Error
                ? error.message
                : "could not be compressed"
            }.`,
          );
        }
      }
      setPhotos((current) => [...current, ...processedPhotos]);
      setPhotoError(errors.join(" "));
    } finally {
      setIsCompressing(false);
    }
  };

  return (
    <>
      {readOnly ? (
        <p className="text-sm text-muted-text">
          Supporting photos currently attached to this accident report.
        </p>
      ) : (
        <p className="text-sm text-muted-text">
          Where safe and appropriate to do so, please upload any photographs
          showing the injury sustained and/or the location where the accident
          occurred. Photographs should only be provided where relevant to the
          accident and must not place anyone at further risk.
        </p>
      )}
      <p className="text-xs text-muted-text">
        Upload up to {MAX_ACCIDENT_PHOTOS} photos, with a maximum size of 12 MB
        each.
      </p>
      {!readOnly && (
        <input
          type="file"
          accept={PHOTO_ACCEPT}
          multiple
          disabled={isCompressing || photos.length >= MAX_ACCIDENT_PHOTOS}
          className={lineCls}
          onChange={handlePhotoChange}
        />
      )}
      {!readOnly && isCompressing && (
        <p role="status" className="text-xs text-muted-text">
          Compressing photos...
        </p>
      )}
      {!readOnly && (
        <p className="text-xs text-muted-text">
          {photos.length} of {MAX_ACCIDENT_PHOTOS} photos selected.
        </p>
      )}
      {photoError && (
        <p role="alert" className="text-xs text-red-700">
          {photoError}
        </p>
      )}
      {photos.length > 0 && (
        <ul className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
          {photos.map((photo) => (
            <li
              key={photo.id}
              className="relative flex min-w-0 items-center gap-3 rounded-lg border border-divider p-3 text-sm"
            >
              <PhotoThumbnail photo={photo} />
              {!readOnly && (
                <button
                  type="button"
                  aria-label={`Remove ${photo.name}`}
                  title="Remove photo"
                  className="absolute right-2 top-2 flex h-6 w-6 items-center justify-center rounded-full border border-divider bg-white text-red-700 shadow-sm hover:bg-red-50 focus:outline-none focus:ring-2 focus:ring-red-200"
                  onClick={() => {
                    setPhotos((current) =>
                      current.filter((item) => item.id !== photo.id),
                    );
                    setPhotoError("");
                  }}
                >
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 20 20"
                    fill="none"
                    className="h-3.5 w-3.5"
                  >
                    <path
                      d="m5 5 10 10M15 5 5 15"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                    />
                  </svg>
                </button>
              )}
              <div className="min-w-0 flex-1 pr-7">
                <p className="truncate font-medium text-heading-text">
                  {photo.name}
                </p>
                <p className="text-xs text-muted-text">
                  {(photo.size / 1024 / 1024).toFixed(2)} MB
                </p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

export default function SupportingPhotosSection({
  photos,
  setPhotos,
  readOnly = false,
}: {
  photos: AccidentPhoto[];
  setPhotos: Dispatch<SetStateAction<AccidentPhoto[]>>;
  readOnly?: boolean;
}) {
  return (
    <Section n={4} title="Supporting Photographs (Optional)">
      <SupportingPhotoFields
        photos={photos}
        setPhotos={setPhotos}
        readOnly={readOnly}
      />
    </Section>
  );
}
