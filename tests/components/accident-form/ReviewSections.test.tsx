import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'

vi.mock('../../../src/components/DigitalSignature', () => ({
  default: ({
    label,
    value,
    onChange,
    onBlur,
    error,
  }: {
    label: string
    value: string
    onChange: (v: string) => void
    onBlur?: () => void
    error?: string
  }) => (
    <div>
      <label>
        {label}
        <input value={value} onChange={(e) => onChange(e.target.value)} onBlur={onBlur} />
      </label>
      <span>{error}</span>
    </div>
  ),
}))

import ReviewSections from '../../../src/components/accident-form/ReviewSections'
import { FormHarness } from '../../utils/formHarness'

const renderSections = (values = {}, onSubmit = vi.fn()) => {
  render(
    <FormHarness values={values} onSubmit={onSubmit}>
      {(form) => <ReviewSections form={form} />}
    </FormHarness>,
  )
  return onSubmit
}

describe('ReviewSections', () => {
  it('always renders the employer section with a RIDDOR link', () => {
    renderSections()
    expect(screen.getByText('For the Employer')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /hse\.gov\.uk/ })).toHaveAttribute(
      'href',
      'https://www.hse.gov.uk/riddor/report.htm',
    )
  })

  it('titles the person section for employees', () => {
    renderSections({ accidentPersonRole: 'Employee of Apexon' })
    expect(screen.getByText('For the Employee involved in this accident')).toBeInTheDocument()
  })

  it('titles the person section for visitors', () => {
    renderSections({ accidentPersonRole: 'Visitor' })
    expect(screen.getByText('For the person involved in this accident')).toBeInTheDocument()
  })

  it('omits the person section without a role', () => {
    renderSections({ accidentPersonRole: '' })
    expect(screen.queryByText(/involved in this accident/)).not.toBeInTheDocument()
  })

  it('shows the privacy checkbox only for visitors', () => {
    const { unmount } = render(
      <FormHarness values={{ accidentPersonRole: 'Employee of Apexon' }}>
        {(form) => <ReviewSections form={form} />}
      </FormHarness>,
    )
    expect(screen.queryByRole('checkbox')).not.toBeInTheDocument()
    unmount()
    renderSections({ accidentPersonRole: 'Visitor' })
    expect(screen.getByRole('checkbox')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'privacy policy' })).toHaveAttribute('target', '_blank')
  })

  it('requires the privacy policy to be accepted', async () => {
    const user = userEvent.setup()
    renderSections({ accidentPersonRole: 'Visitor' })
    const checkbox = screen.getByRole('checkbox')
    await user.click(checkbox)
    await user.click(checkbox)
    expect(await screen.findByText('You must accept the privacy policy')).toBeInTheDocument()
    await user.click(checkbox)
    expect(screen.queryByText('You must accept the privacy policy')).not.toBeInTheDocument()
  })

  it('requires the person signature once blurred', async () => {
    const user = userEvent.setup()
    renderSections()
    await user.click(screen.getByLabelText('Digital signature'))
    await user.tab()
    expect(await screen.findByText('Required')).toBeInTheDocument()
  })

  it('rejects a future person date', async () => {
    const user = userEvent.setup()
    renderSections()
    const dates = screen.getAllByLabelText('Date')
    await user.click(dates[0])
    await user.paste('2999-01-01')
    await user.tab()
    expect(await screen.findAllByText('Date cannot be in the future')).not.toHaveLength(0)
  })
})
