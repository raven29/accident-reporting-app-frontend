import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('../../src/components/DigitalSignature', () => ({
  default: ({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) => (
    <label>
      {label}
      <input value={value} onChange={(e) => onChange(e.target.value)} />
    </label>
  ),
}))

import AccidentForm from '../../src/components/AccidentForm'
import { validValues } from '../utils/formHarness'

const renderForm = (props: Partial<React.ComponentProps<typeof AccidentForm>> = {}) => {
  const onSubmit = props.onSubmit ?? vi.fn()
  render(
    <MemoryRouter>
      <AccidentForm submitLabel="Save" onSubmit={onSubmit} {...props} />
    </MemoryRouter>,
  )
  return onSubmit as ReturnType<typeof vi.fn>
}

beforeEach(() => {
  vi.stubGlobal('URL', Object.assign(URL, {
    createObjectURL: vi.fn(() => 'blob:x'),
    revokeObjectURL: vi.fn(),
  }))
})

describe('AccidentForm (create mode)', () => {
  it('renders the submit button and a cancel link', () => {
    renderForm({ submitLabel: 'Save report' })
    expect(screen.getByRole('button', { name: 'Save report' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Cancel' })).toHaveAttribute('href', '/')
  })

  it('defaults to the employee role and a pre-filled time', () => {
    renderForm()
    expect(screen.getByRole('radio', { name: 'Employee of Apexon' })).toBeChecked()
    expect(screen.getByLabelText(/approx time/i)).not.toHaveValue('')
  })

  it('does not submit an invalid form and shows errors', async () => {
    const user = userEvent.setup()
    const onSubmit = renderForm()
    await user.click(screen.getByRole('button', { name: 'Save' }))
    expect((await screen.findAllByText('Required')).length).toBeGreaterThan(0)
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('submits valid data without the privacy flag', async () => {
    const user = userEvent.setup()
    const onSubmit = renderForm({ initialValues: validValues })
    await user.click(screen.getByRole('button', { name: 'Save' }))
    await waitFor(() => expect(onSubmit).toHaveBeenCalledOnce())
    const [data, photos, entry, entryPhotos] = onSubmit.mock.calls[0]
    expect(data).toMatchObject({ firstName: 'Jane', surname: 'Doe' })
    expect(data).not.toHaveProperty('privacyAccepted')
    expect(photos).toEqual([])
    expect(entry).toBeUndefined()
    expect(entryPhotos).toEqual([])
  })

  it('requires privacy acceptance from visitors', async () => {
    const user = userEvent.setup()
    const onSubmit = renderForm({
      initialValues: { ...validValues, accidentPersonRole: 'Visitor', visitPurpose: 'Meeting' },
    })
    await user.click(screen.getByRole('button', { name: 'Save' }))
    expect(await screen.findByText('You must accept the privacy policy')).toBeInTheDocument()
    expect(onSubmit).not.toHaveBeenCalled()

    await user.click(screen.getByRole('checkbox'))
    await user.click(screen.getByRole('button', { name: 'Save' }))
    await waitFor(() => expect(onSubmit).toHaveBeenCalledOnce())
  })

  it('shows the error when saving fails', async () => {
    const user = userEvent.setup()
    renderForm({
      initialValues: validValues,
      onSubmit: vi.fn().mockRejectedValue(new Error('Server down')),
    })
    await user.click(screen.getByRole('button', { name: 'Save' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Server down')
  })

  it('shows a generic message for non-Error failures', async () => {
    const user = userEvent.setup()
    renderForm({ initialValues: validValues, onSubmit: vi.fn().mockRejectedValue('nope') })
    await user.click(screen.getByRole('button', { name: 'Save' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Unable to save the accident.')
  })

  it('does not show the additional information section', () => {
    renderForm()
    expect(screen.queryByText('Additional Supporting Information')).not.toBeInTheDocument()
  })
})

describe('AccidentForm (read-only mode)', () => {
  const entry = {
    id: 'e1',
    information: 'Earlier note',
    signature: 'Sam',
    date: '2020-02-02',
  }

  it('disables the existing details', () => {
    renderForm({ readOnly: true, initialValues: validValues })
    // Both the person and the reporter first-name inputs are in the disabled fieldset.
    const inputs = screen.getAllByLabelText(/first name/i)
    expect(inputs).toHaveLength(2)
    inputs.forEach((input) => expect(input).toBeDisabled())
  })

  it('lists previous additional information', () => {
    renderForm({
      readOnly: true,
      initialValues: validValues,
      initialAdditionalInformation: [entry],
    })
    expect(screen.getByText('Previous Additional Information 1')).toBeInTheDocument()
    expect(screen.getByDisplayValue('Earlier note')).toBeDisabled()
  })

  it('shows a message when there is none', () => {
    renderForm({ readOnly: true, initialValues: validValues })
    expect(screen.getByText('No additional information has been submitted.')).toBeInTheDocument()
  })

  it('requires a signature', async () => {
    const user = userEvent.setup()
    const onSubmit = renderForm({ readOnly: true, initialValues: validValues })
    await user.click(screen.getByRole('button', { name: 'Save' }))
    expect((await screen.findAllByText(/signature is required/i)).length).toBeGreaterThan(0)
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('requires information or a photo', async () => {
    const user = userEvent.setup()
    const onSubmit = renderForm({ readOnly: true, initialValues: validValues })
    await user.type(screen.getByLabelText('Signature *'), 'Sam')
    await user.click(screen.getByRole('button', { name: 'Save' }))
    expect(await screen.findByRole('alert')).toHaveTextContent(/add additional information or a supporting photo/i)
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('rejects a future date', async () => {
    const user = userEvent.setup()
    const onSubmit = renderForm({ readOnly: true, initialValues: validValues })
    await user.type(screen.getByLabelText('Signature *'), 'Sam')
    await user.type(screen.getByLabelText('Additional Information'), 'More')
    fireEvent.change(screen.getByLabelText('Date *'), { target: { value: '2999-01-01' } })
    await user.click(screen.getByRole('button', { name: 'Save' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Date cannot be in the future')
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('submits a new entry', async () => {
    const user = userEvent.setup()
    const onSubmit = renderForm({ readOnly: true, initialValues: validValues })
    await user.type(screen.getByLabelText('Signature *'), 'Sam')
    await user.type(screen.getByLabelText('Additional Information'), 'More detail')
    await user.click(screen.getByRole('button', { name: 'Save' }))
    await waitFor(() => expect(onSubmit).toHaveBeenCalledOnce())
    const [, , newEntry, newPhotos] = onSubmit.mock.calls[0]
    expect(newEntry).toMatchObject({
      information: 'More detail',
      signature: 'Sam',
    })
    expect(newEntry.id).toBeTruthy()
    expect(newPhotos).toEqual([])
  })
})
