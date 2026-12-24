import { request, requestBlob } from "./api";

export interface AccidentPhoto {
  id: string;
  name: string;
  type: string;
  size: number;
  blob: Blob;
}

export interface AdditionalAccidentPhotoGroup {
  entryId: string;
  photos: AccidentPhoto[];
}

interface PhotoMetadata {
  id: string;
  accidentId: string;
  entryId: string | null;
  name: string;
  type: string;
  size: number;
}

export const MAX_ACCIDENT_PHOTOS = 3;
export const MAX_PHOTO_SIZE_BYTES = 12 * 1024 * 1024;
export const MAX_COMPRESSED_PHOTO_SIZE_BYTES = 2 * 1024 * 1024;
export const PHOTO_ACCEPT =
  "image/*,.jpg,.jpeg,.png,.gif,.webp,.avif,.heic,.heif,.tif,.tiff,.bmp,.dng";

export function isSupportedPhoto(file: File): boolean {
  const supportedExtensions =
    /\.(jpe?g|png|gif|webp|avif|heic|heif|tif|tiff|bmp|dng)$/i;
  return (
    (file.type.startsWith("image/") && file.type !== "image/svg+xml") ||
    supportedExtensions.test(file.name)
  );
}

export function createAccidentPhoto(file: File): AccidentPhoto {
  return {
    id: crypto.randomUUID(),
    name: file.name,
    type: file.type,
    size: file.size,
    blob: file,
  };
}

async function loadPhotos(
  accidentId: string,
  metadata: PhotoMetadata[],
): Promise<AccidentPhoto[]> {
  return Promise.all(
    metadata.map(async (photo) => ({
      id: photo.id,
      name: photo.name,
      type: photo.type,
      size: photo.size,
      blob: await requestBlob(`/accidents/${accidentId}/photos/${photo.id}`),
    })),
  );
}

/** Loads blobs for photo metadata embedded in additional-information entries. */
export async function loadEntryPhotos(
  accidentId: string,
  metadata: Omit<PhotoMetadata, "accidentId" | "entryId">[],
): Promise<AccidentPhoto[]> {
  return loadPhotos(accidentId, metadata as PhotoMetadata[]);
}

/** Loads all photos of an accident: main photos and per-entry photos. */
export async function getAllAccidentPhotos(accidentId: string): Promise<{
  original: AccidentPhoto[];
  additional: AdditionalAccidentPhotoGroup[];
}> {
  const metadata = await request<PhotoMetadata[]>(
    `/accidents/${accidentId}/photos`,
  );
  const photos = await loadPhotos(accidentId, metadata);
  const original: AccidentPhoto[] = [];
  const groups = new Map<string, AccidentPhoto[]>();
  metadata.forEach((meta, index) => {
    if (!meta.entryId) {
      original.push(photos[index]);
    } else {
      const list = groups.get(meta.entryId) ?? [];
      list.push(photos[index]);
      groups.set(meta.entryId, list);
    }
  });
  return {
    original,
    additional: [...groups].map(([entryId, entryPhotos]) => ({
      entryId,
      photos: entryPhotos,
    })),
  };
}

export async function uploadAccidentPhotos(
  accidentId: string,
  photos: AccidentPhoto[],
): Promise<void> {
  for (const photo of photos) {
    const form = new FormData();
    form.append("id", photo.id);
    form.append("file", photo.blob, photo.name);
    await request<void>(`/accidents/${accidentId}/photos`, {
      method: "POST",
      body: form,
    });
  }
}

export function deleteAccidentPhoto(
  accidentId: string,
  photoId: string,
): Promise<void> {
  return request<void>(`/accidents/${accidentId}/photos/${photoId}`, {
    method: "DELETE",
  });
}
