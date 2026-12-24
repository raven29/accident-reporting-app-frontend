import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('../../src/store', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../src/store')>()),
  getAccidents: vi.fn(),
}))

import AccidentList from '../../src/pages/AccidentList'
import { getAccidents, type Accident } from '../../src/store'

const getAccidentsMock = vi.mocked(getAccidents)

const makeAccident = (n: number, overrides: Partial<Accident> = {}): Accident =>
  ({
    id: `id-${n}`,
    recordNumber: n,
    date: '2026-01-15',
    time: '10:00',
    firstName: `First${n}`,
    surname: `Sur${n}`,
    accidentPersonRole: 'Visitor',
    fillerFirstName: 'Rep',
    fillerSurname: 'Orter',
    location: `Place${n}`,
    ...overrides,
  }) as Accident

const renderList = () =>
  render(
    <MemoryRouter>
      <AccidentList />
    </MemoryRouter>,
  )

beforeEach(() => {
  getAccidentsMock.mockReset()
})

describe('AccidentList', () => {
  it('shows a loading state, then the rows', async () => {
    getAccidentsMock.mockResolvedValue([makeAccident(1)])
    renderList()
    expect(screen.getByText(/loading accidents/i)).toBeInTheDocument()
    expect(await screen.findByText('ACC-001')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Edit' })).toHaveAttribute(
      'href',
      '/edit/id-1',
    )
    expect(screen.getByRole('link', { name: /log an accident/i })).toHaveAttribute(
      'href',
      '/new',
    )
  })

  it('shows an empty state', async () => {
    getAccidentsMock.mockResolvedValue([])
    renderList()
    expect(await screen.findByText(/no accidents recorded/i)).toBeInTheDocument()
  })

  it('shows an error when loading fails', async () => {
    getAccidentsMock.mockRejectedValue(new Error('Boom'))
    renderList()
    expect(await screen.findByRole('alert')).toHaveTextContent('Boom')
  })

  it('filters by search text', async () => {
    getAccidentsMock.mockResolvedValue([makeAccident(1), makeAccident(2)])
    const user = userEvent.setup()
    renderList()
    await screen.findByText('ACC-001')

    await user.type(screen.getByLabelText(/search accidents/i), 'place2')

    expect(screen.queryByText('ACC-001')).not.toBeInTheDocument()
    expect(screen.getByText('ACC-002')).toBeInTheDocument()
  })

  it('shows a no-match message', async () => {
    getAccidentsMock.mockResolvedValue([makeAccident(1)])
    const user = userEvent.setup()
    renderList()
    await screen.findByText('ACC-001')

    await user.type(screen.getByLabelText(/search accidents/i), 'zzz')

    expect(screen.getByText(/no accidents match/i)).toBeInTheDocument()
  })

  it('filters by date range', async () => {
    getAccidentsMock.mockResolvedValue([
      makeAccident(1, { date: '2026-01-01' }),
      makeAccident(2, { date: '2026-02-01' }),
    ])
    const user = userEvent.setup()
    renderList()
    await screen.findByText('ACC-001')

    await user.type(screen.getByLabelText(/from date/i), '2026-01-15')

    expect(screen.queryByText('ACC-001')).not.toBeInTheDocument()
    expect(screen.getByText('ACC-002')).toBeInTheDocument()
  })

  it('warns when the from date is after the to date', async () => {
    getAccidentsMock.mockResolvedValue([makeAccident(1)])
    const user = userEvent.setup()
    renderList()
    await screen.findByText('ACC-001')

    await user.type(screen.getByLabelText(/from date/i), '2026-03-01')
    await user.type(screen.getByLabelText(/to date/i), '2026-02-01')

    expect(screen.getByRole('alert')).toHaveTextContent(/on or before/i)
    expect(screen.queryByText('ACC-001')).not.toBeInTheDocument()
  })

  describe('pagination', () => {
    beforeEach(() => {
      getAccidentsMock.mockResolvedValue(
        Array.from({ length: 25 }, (_, i) => makeAccident(i + 1)),
      )
    })

    it('shows 10 rows per page and navigates', async () => {
      const user = userEvent.setup()
      renderList()
      await screen.findByText('ACC-001')

      expect(screen.getAllByRole('link', { name: 'Edit' })).toHaveLength(10)
      expect(screen.getByText(/showing 1–10 of 25/i)).toBeInTheDocument()
      expect(screen.getByRole('button', { name: 'Previous' })).toBeDisabled()

      await user.click(screen.getByRole('button', { name: 'Next' }))
      expect(screen.getByText('ACC-011')).toBeInTheDocument()
      expect(screen.getByText(/showing 11–20 of 25/i)).toBeInTheDocument()

      const nav = screen.getByRole('navigation', { name: /pagination/i })
      await user.click(within(nav).getByRole('button', { name: '3' }))
      expect(screen.getAllByRole('link', { name: 'Edit' })).toHaveLength(5)
      expect(screen.getByRole('button', { name: 'Next' })).toBeDisabled()
      expect(within(nav).getByRole('button', { name: '3' })).toHaveAttribute(
        'aria-current',
        'page',
      )
    })

    it('resets to the first page when searching', async () => {
      const user = userEvent.setup()
      renderList()
      await screen.findByText('ACC-001')
      await user.click(screen.getByRole('button', { name: 'Next' }))

      await user.type(screen.getByLabelText(/search accidents/i), 'First')

      expect(screen.getByText(/showing 1–10 of 25/i)).toBeInTheDocument()
    })
  })
})
