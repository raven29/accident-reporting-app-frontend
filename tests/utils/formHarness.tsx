import type { ReactNode } from 'react'
import { useAccidentForm, type AccidentFormApi } from '../../src/components/accident-form/formTypes'
import type { AccidentFormValues } from '../../src/components/accident-form/formTypes'

export const emptyValues: AccidentFormValues = {
  date: '',
  time: '',
  firstName: '',
  surname: '',
  contactNumber: '',
  accidentPersonRole: 'Employee of Apexon',
  visitPurpose: '',
  location: '',
  injury: '',
  treatmentType: '',
  description: '',
  actionTaken: '',
  reportedBy: '',
  address: '',
  postcode: '',
  fillerFirstName: '',
  fillerSurname: '',
  fillerContactNumber: '',
  fillerAddress: '',
  fillerPostcode: '',
  signature: '',
  signDate: '',
  consent: false,
  personSignature: '',
  personDate: '',
  employerSignature: '',
  employerDate: '',
  privacyAccepted: false,
}

interface HarnessProps {
  values?: Partial<AccidentFormValues>
  onSubmit?: (values: AccidentFormValues) => void
  children: (form: AccidentFormApi) => ReactNode
}

/** Hosts a real TanStack form so form sections can be tested in isolation. */
export function FormHarness({ values, onSubmit = () => {}, children }: HarnessProps) {
  const form = useAccidentForm({
    defaultValues: { ...emptyValues, ...values },
    onSubmit,
  })
  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault()
        void form.handleSubmit()
      }}
    >
      {children(form)}
      <button type="submit">Submit</button>
    </form>
  )
}

export const validValues: Partial<AccidentFormValues> = {
  date: '2020-01-01',
  time: '10:00',
  firstName: 'Jane',
  surname: 'Doe',
  address: '1 High Street',
  postcode: 'SW1A 1AA',
  contactNumber: '0123456789',
  fillerFirstName: 'John',
  fillerSurname: 'Smith',
  fillerAddress: '2 Low Road',
  fillerPostcode: 'M1 1AE',
  fillerContactNumber: '0987654321',
  location: 'Reception',
  description: 'Slipped on a wet floor',
  treatmentType: 'No treatment required',
  signature: 'Jane Doe',
  signDate: '2020-01-01',
  personSignature: 'Jane Doe',
}

export function makeFile(name: string, type: string, size = 1024): File {
  const file = new File(['x'], name, { type })
  Object.defineProperty(file, 'size', { value: size })
  return file
}
