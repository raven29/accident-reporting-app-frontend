import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { Field, Note, Section } from '../../../src/components/accident-form/FormElements'
import { required } from '../../../src/shared/helpers'
import { FormHarness } from '../../utils/formHarness'

describe('Field', () => {
  it('renders a labelled text input bound to the form value', async () => {
    const user = userEvent.setup()
    render(
      <FormHarness values={{ firstName: 'Ann' }}>
        {(form) => <Field form={form} name="firstName" label="First name" />}
      </FormHarness>,
    )
    const input = screen.getByLabelText('First name')
    expect(input).toHaveValue('Ann')
    await user.clear(input)
    await user.type(input, 'Bob')
    expect(input).toHaveValue('Bob')
  })

  it('marks required fields', () => {
    render(
      <FormHarness>
        {(form) => <Field form={form} name="firstName" label="First name" required />}
      </FormHarness>,
    )
    expect(screen.getByLabelText('required')).toBeInTheDocument()
  })

  it('shows a validation error after the field is blurred', async () => {
    const user = userEvent.setup()
    render(
      <FormHarness>
        {(form) => (
          <Field form={form} name="firstName" label="First name" validate={required} />
        )}
      </FormHarness>,
    )
    expect(screen.queryByText('Required')).not.toBeInTheDocument()
    await user.click(screen.getByLabelText('First name'))
    await user.tab()
    expect(await screen.findByText('Required')).toBeInTheDocument()
  })

  it('clears the error once the value becomes valid', async () => {
    const user = userEvent.setup()
    render(
      <FormHarness>
        {(form) => (
          <Field form={form} name="firstName" label="First name" validate={required} />
        )}
      </FormHarness>,
    )
    await user.click(screen.getByLabelText('First name'))
    await user.tab()
    await screen.findByText('Required')
    await user.type(screen.getByLabelText('First name'), 'A')
    // The onBlur error is only re-evaluated on the next blur.
    await user.tab()
    await waitFor(() =>
      expect(screen.queryByText('Required')).not.toBeInTheDocument(),
    )
  })

  it('renders a textarea when rows are given', () => {
    render(
      <FormHarness>
        {(form) => <Field form={form} name="description" label="Description" rows={4} />}
      </FormHarness>,
    )
    expect(screen.getByLabelText('Description').tagName).toBe('TEXTAREA')
  })

  it('renders a time select with quarter-hour options', async () => {
    const user = userEvent.setup()
    render(
      <FormHarness>
        {(form) => <Field form={form} name="time" label="Time" type="time" />}
      </FormHarness>,
    )
    const select = screen.getByLabelText('Time')
    expect(screen.getAllByRole('option')).toHaveLength(97)
    await user.selectOptions(select, '13:45')
    expect(select).toHaveValue('13:45')
  })

  it('keeps a non-standard existing time selectable', () => {
    render(
      <FormHarness values={{ time: '10:07' }}>
        {(form) => <Field form={form} name="time" label="Time" type="time" />}
      </FormHarness>,
    )
    expect(screen.getByLabelText('Time')).toHaveValue('10:07')
  })

  it('limits date inputs to today', () => {
    render(
      <FormHarness>
        {(form) => <Field form={form} name="date" label="Date" type="date" />}
      </FormHarness>,
    )
    expect(screen.getByLabelText('Date')).toHaveAttribute('max')
  })
})

describe('Section', () => {
  it('renders number, heading and children', () => {
    render(
      <Section n={3} title="About the accident">
        <p>child</p>
      </Section>,
    )
    expect(
      screen.getByRole('heading', { name: /3\s*About the accident/ }),
    ).toBeInTheDocument()
    expect(screen.getByText('child')).toBeInTheDocument()
  })
})

describe('Note', () => {
  it('renders its text', () => {
    render(<Note>Helpful hint</Note>)
    expect(screen.getByText('Helpful hint')).toBeInTheDocument()
  })
})
