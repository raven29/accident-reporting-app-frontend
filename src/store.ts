import { request } from './shared/api'

export interface AccidentData {
  date: string
  time: string
  firstName: string
  surname: string
  contactNumber: string
  accidentPersonRole: string
  visitPurpose: string
  location: string
  injury: string
  treatmentType: string
  description: string
  actionTaken: string
  reportedBy: string
  address: string
  postcode: string
  fillerFirstName: string
  fillerSurname: string
  fillerContactNumber: string
  fillerAddress: string
  fillerPostcode: string
  signature: string
  signDate: string
  consent: boolean
  personSignature: string
  personDate: string
  employerSignature: string
  employerDate: string
}

export interface AdditionalSupportingInformation {
  id: string
  information: string
  signature: string
  date: string
  photos?: {
    id: string
    accidentId?: string
    entryId?: string | null
    name: string
    type: string
    size: number
  }[]
}

export interface Accident extends AccidentData {
  id: string
  recordNumber: number
}

export function formatAccidentId(recordNumber: number): string {
  return `ACC-${String(recordNumber).padStart(3, '0')}`
}

export function getAccidents(): Promise<Accident[]> {
  return request<Accident[]>('/accidents')
}

export async function getAdditionalInformation(
  accidentId: string,
): Promise<AdditionalSupportingInformation[]> {
  const list = await request<AdditionalSupportingInformation[]>(
    `/accidents/${accidentId}/additional-information`,
  )
  return list ?? []
}

export async function getAccident(id: string): Promise<Accident | undefined> {
  try {
    return await request<Accident>(`/accidents/${id}`)
  } catch (error) {
    if ((error as { status?: number }).status === 404) return undefined
    throw error
  }
}

export function addAccident(data: AccidentData): Promise<Accident> {
  return request<Accident>('/accidents', {
    method: 'POST',
    body: JSON.stringify(data),
  })
}

export function updateAccident(
  id: string,
  data: AccidentData,
): Promise<Accident> {
  return request<Accident>(`/accidents/${id}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  })
}

export function deleteAccident(id: string): Promise<void> {
  return request<void>(`/accidents/${id}`, { method: 'DELETE' })
}

export function addAdditionalInformation(
  accidentId: string,
  entry: AdditionalSupportingInformation,
  photos: { name: string; blob: Blob }[],
): Promise<AdditionalSupportingInformation> {
  const form = new FormData()
  form.append('id', entry.id)
  form.append('information', entry.information)
  form.append('signature', entry.signature)
  form.append('date', entry.date)
  photos.forEach((photo) => form.append('photos', photo.blob, photo.name))
  return request<AdditionalSupportingInformation>(
    `/accidents/${accidentId}/additional-information`,
    { method: 'POST', body: form },
  )
}
