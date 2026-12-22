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
  additionalSupportingInformation: AdditionalSupportingInformation[]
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
}

export interface Accident extends AccidentData {
  id: string
  recordNumber: number
}

const KEY = 'accidents'
type StoredAccident = Omit<
  AccidentData,
  | 'firstName'
  | 'surname'
  | 'contactNumber'
  | 'accidentPersonRole'
  | 'fillerFirstName'
  | 'fillerSurname'
  | 'fillerContactNumber'
  | 'treatmentType'
  | 'visitPurpose'
  | 'personSignature'
  | 'personDate'
  | 'additionalSupportingInformation'
  | 'additionalSupportingInformationSignature'
  | 'additionalSupportingInformationDate'
> & {
  id: string
  recordNumber?: number
  firstName?: string
  surname?: string
  contactNumber?: string
  accidentPersonRole?: string
  accidentPersonType?: string
  fillerFirstName?: string
  fillerSurname?: string
  fillerContactNumber?: string
  treatmentType?: string
  visitPurpose?: string
  personSignature?: string
  personDate?: string
  employeeSignature?: string
  employeeDate?: string
  additionalSupportingInformation?: AdditionalSupportingInformation[] | string
  additionalSupportingInformationSignature?: string
  additionalSupportingInformationDate?: string
  name?: string
  fillerName?: string
}

export function getAccidents(): Accident[] {
  let stored: StoredAccident[]
  try {
    stored = JSON.parse(localStorage.getItem(KEY) ?? 'null') || []
  } catch {
    return []
  }

  let nextRecordNumber = stored.reduce(
    (max, accident) =>
      Number.isInteger(accident.recordNumber)
        ? Math.max(max, accident.recordNumber ?? 0)
        : max,
    0,
  )
  let migrated = false
  const accidents = stored.map((accident) => {
    const hasRecordNumber =
      Number.isInteger(accident.recordNumber) && (accident.recordNumber ?? 0) > 0
    const hasNewFields =
      typeof accident.firstName === 'string' &&
      typeof accident.surname === 'string' &&
      typeof accident.contactNumber === 'string' &&
      typeof accident.accidentPersonRole === 'string' &&
      typeof accident.fillerFirstName === 'string' &&
      typeof accident.fillerSurname === 'string' &&
      typeof accident.fillerContactNumber === 'string' &&
      typeof accident.treatmentType === 'string' &&
      typeof accident.visitPurpose === 'string' &&
      typeof accident.personSignature === 'string' &&
      typeof accident.personDate === 'string' &&
      Array.isArray(accident.additionalSupportingInformation)
    if (
      !hasRecordNumber ||
      !hasNewFields ||
      accident.name !== undefined ||
      accident.accidentPersonType !== undefined
    ) {
      migrated = true
    }

    if (!hasRecordNumber) nextRecordNumber += 1
    const {
      name: legacyName,
      fillerName: legacyFillerName,
      accidentPersonType: legacyPersonType,
      employeeSignature: legacyEmployeeSignature,
      employeeDate: legacyEmployeeDate,
      additionalSupportingInformation: storedAdditionalInformation,
      additionalSupportingInformationSignature: legacyAdditionalSignature,
      additionalSupportingInformationDate: legacyAdditionalDate,
      ...currentFields
    } = accident
    const additionalSupportingInformation = Array.isArray(
      storedAdditionalInformation,
    )
      ? storedAdditionalInformation
      : typeof storedAdditionalInformation === 'string' &&
          (storedAdditionalInformation.trim() ||
            legacyAdditionalSignature ||
            legacyAdditionalDate)
        ? [
            {
              id: 'legacy-additional',
              information: storedAdditionalInformation,
              signature: legacyAdditionalSignature ?? '',
              date: legacyAdditionalDate ?? '',
            },
          ]
        : []
    return {
      ...currentFields,
      firstName: accident.firstName ?? legacyName ?? '',
      surname: accident.surname ?? '',
      contactNumber: accident.contactNumber ?? '',
      accidentPersonRole: accident.accidentPersonRole ?? legacyPersonType ?? '',
      fillerFirstName: accident.fillerFirstName ?? legacyFillerName ?? '',
      fillerSurname: accident.fillerSurname ?? '',
      fillerContactNumber: accident.fillerContactNumber ?? '',
      treatmentType: accident.treatmentType ?? '',
      visitPurpose: accident.visitPurpose ?? '',
      personSignature: accident.personSignature ?? legacyEmployeeSignature ?? '',
      personDate: accident.personDate ?? legacyEmployeeDate ?? '',
      additionalSupportingInformation,
      recordNumber: hasRecordNumber ? accident.recordNumber! : nextRecordNumber,
    }
  })

  if (migrated) save(accidents)
  return accidents
}

function save(list: Accident[]) {
  localStorage.setItem(KEY, JSON.stringify(list))
}

export function getAccident(id: string): Accident | undefined {
  return getAccidents().find((a) => a.id === id)
}

export function getNextRecordNumber(): number {
  return getAccidents().reduce((max, accident) => Math.max(max, accident.recordNumber), 0) + 1
}

export function formatAccidentId(recordNumber: number): string {
  return `ACC-${String(recordNumber).padStart(3, '0')}`
}

export function addAccident(data: AccidentData): Accident {
  const list = getAccidents()
  const recordNumber = list.reduce((max, accident) => Math.max(max, accident.recordNumber), 0) + 1
  const accident = { ...data, id: crypto.randomUUID(), recordNumber }
  list.unshift(accident)
  save(list)
  return accident
}

export function updateAccident(id: string, data: AccidentData) {
  save(getAccidents().map((a) => (a.id === id ? { ...a, ...data, id } : a)))
}

export function deleteAccident(id: string) {
  save(getAccidents().filter((a) => a.id !== id))
}
