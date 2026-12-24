import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import AccidentDetailsSection from '../../../src/components/accident-form/AccidentDetailsSection'
import { FormHarness } from '../../utils/formHarness'

const renderSection = (values = {}) =>
  render(
    <FormHarness values={values}>
      {(form) => <AccidentDetailsSection form={form} />}
    </FormHarness>,
  )

describe('AccidentDetailsSection', () => {
  it('renders the core accident fields', () => {
    renderSection()
    expect(screen.getByLabelText(/when it happened/i)).toBeInTheDocument()
    expect(screen.getByLabelText(/approx time/i)).toBeInTheDocument()
    expect(screen.getByLabelText(/where did it happen/i)).toBeInTheDocument()
    expect(screen.getByLabelText(/how the accident happened/i)).toBeInTheDocument()
    expect(screen.getByLabelText(/first aid or medical attention/i)).toBeInTheDocument()
  })

  it('hides the visit purpose for employees', () => {
    renderSection({ accidentPersonRole: 'Employee of Apexon' })
    expect(screen.queryByLabelText(/why were you visiting/i)).not.toBeInTheDocument()
  })

  it('shows the visit purpose for visitors', () => {
    renderSection({ accidentPersonRole: 'Visitor' })
    expect(screen.getByLabelText(/why were you visiting/i)).toBeInTheDocument()
  })

  it('rejects a future date', async () => {
    const user = userEvent.setup()
    renderSection()
    const date = screen.getByLabelText(/when it happened/i)
    await user.click(date)
    // jsdom date inputs accept typed ISO values via paste
    await user.paste('2999-01-01')
    await user.tab()
    expect(await screen.findAllByText('Date cannot be in the future')).not.toHaveLength(0)
  })

  it('requires a description of at least 10 characters', async () => {
    const user = userEvent.setup()
    renderSection()
    await user.type(screen.getByLabelText(/how the accident happened/i), 'short')
    await user.tab()
    expect(await screen.findByText('Enter at least 10 characters')).toBeInTheDocument()
  })

  it('shows action details only when treatment is "Other"', async () => {
    const user = userEvent.setup()
    renderSection()
    const select = screen.getByLabelText(/first aid or medical attention/i)
    expect(screen.queryByLabelText(/treatment received or other action/i)).not.toBeInTheDocument()

    await user.selectOptions(select, 'Other (please specify)')
    expect(screen.getByLabelText(/treatment received or other action/i)).toBeInTheDocument()

    await user.selectOptions(select, 'No treatment required')
    expect(screen.queryByLabelText(/treatment received or other action/i)).not.toBeInTheDocument()
  })

  it('clears action details when switching away from "Other"', async () => {
    const user = userEvent.setup()
    renderSection({ treatmentType: 'Other (please specify)', actionTaken: 'Plaster' })
    const select = screen.getByLabelText(/first aid or medical attention/i)
    await user.selectOptions(select, 'Attended hospital or A&E')
    await user.selectOptions(select, 'Other (please specify)')
    expect(screen.getByLabelText(/treatment received or other action/i)).toHaveValue('')
  })

  it('requires a treatment option once blurred', async () => {
    const user = userEvent.setup()
    renderSection()
    await user.click(screen.getByLabelText(/first aid or medical attention/i))
    await user.tab()
    expect(await screen.findByText('Required')).toBeInTheDocument()
  })
})
