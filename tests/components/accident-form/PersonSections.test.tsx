import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import PersonSections from '../../../src/components/accident-form/PersonSections'
import { FormHarness } from '../../utils/formHarness'

const renderSections = (values = {}) =>
  render(<FormHarness values={values}>{(form) => <PersonSections form={form} />}</FormHarness>)

describe('PersonSections', () => {
  it('renders both sections with their fields', () => {
    renderSections()
    expect(screen.getByText('About the person that had the accident')).toBeInTheDocument()
    expect(screen.getByText('About you, the person logging this accident')).toBeInTheDocument()
    expect(screen.getAllByLabelText(/first name/i)).toHaveLength(2)
    expect(screen.getAllByLabelText(/postcode/i)).toHaveLength(2)
    expect(screen.getAllByLabelText(/contact number/i)).toHaveLength(2)
  })

  it('selects the role from the form value', () => {
    renderSections({ accidentPersonRole: 'Visitor' })
    expect(screen.getByRole('radio', { name: 'Visitor' })).toBeChecked()
    expect(screen.getByRole('radio', { name: 'Employee of Apexon' })).not.toBeChecked()
  })

  it('switches the role', async () => {
    const user = userEvent.setup()
    renderSections()
    await user.click(screen.getByRole('radio', { name: 'Visitor' }))
    expect(screen.getByRole('radio', { name: 'Visitor' })).toBeChecked()
  })

  it('requires a first name once blurred', async () => {
    const user = userEvent.setup()
    renderSections()
    const [first] = screen.getAllByLabelText(/first name/i)
    await user.click(first)
    await user.tab()
    expect(await screen.findByText('Required')).toBeInTheDocument()
  })

  it('rejects an invalid postcode', async () => {
    const user = userEvent.setup()
    renderSections()
    const [postcode] = screen.getAllByLabelText(/postcode/i)
    await user.type(postcode, 'nope')
    await user.tab()
    expect(await screen.findByText('Invalid postcode')).toBeInTheDocument()
  })

  it('accepts a valid postcode', async () => {
    const user = userEvent.setup()
    renderSections()
    const [postcode] = screen.getAllByLabelText(/postcode/i)
    await user.type(postcode, 'SW1A 1AA')
    await user.tab()
    expect(screen.queryByText('Invalid postcode')).not.toBeInTheDocument()
  })
})
