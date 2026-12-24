import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('../../src/components/AccidentForm', () => ({
  default: (props: {
    initialValues: { firstName: string }
    initialPhotos: unknown[]
    initialAdditionalPhotoGroups: { entryId: string; photos: unknown[] }[]
    initialAdditionalInformation: unknown[]
    readOnly: boolean
    onSubmit: (v: unknown, p: unknown[], info: unknown, infoPhotos: unknown[]) => Promise<void>
  }) => (
    <div>
      <p>name:{props.initialValues.firstName}</p>
      <p>photos:{props.initialPhotos.length}</p>
      <p>info:{props.initialAdditionalInformation.length}</p>
      <p>groups:{props.initialAdditionalPhotoGroups.map((g) => `${g.entryId}=${g.photos.length}`).join(',')}</p>
      <p>readonly:{String(props.readOnly)}</p>
      <button onClick={() => void props.onSubmit({}, [], { id: 'n1' }, [{ name: 'p' }])}>with entry</button>
      <button onClick={() => void props.onSubmit({}, [], undefined, [])}>without entry</button>
    </div>
  ),
}))
vi.mock('../../src/store', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../src/store')>()),
  getAccident: vi.fn(),
  getAdditionalInformation: vi.fn(),
  addAdditionalInformation: vi.fn(),
}))
vi.mock('../../src/shared/photoStorage', () => ({
  getAllAccidentPhotos: vi.fn(),
  loadEntryPhotos: vi.fn(),
}))

import EditAccident from '../../src/pages/EditAccident'
import { addAdditionalInformation, getAccident, getAdditionalInformation } from '../../src/store'
import { getAllAccidentPhotos, loadEntryPhotos } from '../../src/shared/photoStorage'

const getAccidentMock = vi.mocked(getAccident)
const getInfoMock = vi.mocked(getAdditionalInformation)
const addInfoMock = vi.mocked(addAdditionalInformation)
const getPhotosMock = vi.mocked(getAllAccidentPhotos)
const loadEntryMock = vi.mocked(loadEntryPhotos)

const accident = { id: 'A1', recordNumber: 7, firstName: 'Jane' } as never

const renderPage = () =>
  render(
    <MemoryRouter initialEntries={['/edit/A1']}>
      <Routes>
        <Route path="/" element={<p>home</p>} />
        <Route path="/edit/:id" element={<EditAccident />} />
      </Routes>
    </MemoryRouter>,
  )

beforeEach(() => {
  getAccidentMock.mockReset().mockResolvedValue(accident)
  getInfoMock.mockReset().mockResolvedValue([])
  getPhotosMock.mockReset().mockResolvedValue({ original: [], additional: [] })
  loadEntryMock.mockReset().mockResolvedValue([])
  addInfoMock.mockReset().mockResolvedValue({} as never)
})

describe('EditAccident', () => {
  it('shows a loading state', () => {
    getAccidentMock.mockReturnValue(new Promise(() => {}))
    renderPage()
    expect(screen.getByText(/loading accident/i)).toBeInTheDocument()
  })

  it('renders the accident in read-only mode with its formatted id', async () => {
    getPhotosMock.mockResolvedValue({ original: [{ id: 'p1' } as never], additional: [] })
    renderPage()
    expect(await screen.findByText('ACC-007')).toBeInTheDocument()
    expect(screen.getByText('name:Jane')).toBeInTheDocument()
    expect(screen.getByText('photos:1')).toBeInTheDocument()
    expect(screen.getByText('readonly:true')).toBeInTheDocument()
  })

  it('shows not found with a link back', async () => {
    getAccidentMock.mockResolvedValue(undefined)
    renderPage()
    expect(await screen.findByText('Accident not found.')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Back to list' })).toHaveAttribute('href', '/')
    expect(getPhotosMock).not.toHaveBeenCalled()
  })

  it('shows load errors', async () => {
    getAccidentMock.mockRejectedValue(new Error('Network down'))
    renderPage()
    expect(await screen.findByRole('alert')).toHaveTextContent('Network down')
    expect(screen.getByRole('link', { name: 'Back to list' })).toBeInTheDocument()
  })

  it('shows a generic load error for non-Error rejections', async () => {
    getAccidentMock.mockRejectedValue('x')
    renderPage()
    expect(await screen.findByRole('alert')).toHaveTextContent('Unable to load accident.')
  })

  it('loads photos of additional entries that were not already loaded', async () => {
    getInfoMock.mockResolvedValue([
      { id: 'e1', photos: [{ id: 'x1', name: 'n', type: 't', size: 1 }] },
      { id: 'e2', photos: [{ id: 'y1', name: 'n', type: 't', size: 1 }] },
    ] as never)
    getPhotosMock.mockResolvedValue({
      original: [],
      additional: [{ entryId: 'e2', photos: [{ id: 'y1' } as never] }],
    })
    loadEntryMock.mockResolvedValue([{ id: 'x1' } as never])

    renderPage()

    expect(await screen.findByText('groups:e2=1,e1=1')).toBeInTheDocument()
    expect(loadEntryMock).toHaveBeenCalledTimes(1)
    expect(loadEntryMock).toHaveBeenCalledWith('A1', [{ id: 'x1', name: 'n', type: 't', size: 1 }])
  })

  it('merges newly loaded photos into an existing group', async () => {
    getInfoMock.mockResolvedValue([
      {
        id: 'e1',
        photos: [
          { id: 'a', name: 'n', type: 't', size: 1 },
          { id: 'b', name: 'n', type: 't', size: 1 },
        ],
      },
    ] as never)
    getPhotosMock.mockResolvedValue({
      original: [],
      additional: [{ entryId: 'e1', photos: [{ id: 'a' } as never] }],
    })
    loadEntryMock.mockResolvedValue([{ id: 'b' } as never])

    renderPage()

    expect(await screen.findByText('groups:e1=2')).toBeInTheDocument()
  })

  it('saves a new entry and returns to the list', async () => {
    const user = userEvent.setup()
    renderPage()
    await user.click(await screen.findByRole('button', { name: 'with entry' }))
    expect(await screen.findByText('home')).toBeInTheDocument()
    expect(addInfoMock).toHaveBeenCalledWith('A1', { id: 'n1' }, [{ name: 'p' }])
  })

  it('returns to the list without saving when there is no new entry', async () => {
    const user = userEvent.setup()
    renderPage()
    await user.click(await screen.findByRole('button', { name: 'without entry' }))
    expect(await screen.findByText('home')).toBeInTheDocument()
    expect(addInfoMock).not.toHaveBeenCalled()
  })
})
