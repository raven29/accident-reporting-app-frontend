import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('../../src/components/AccidentForm', async () => {
  const { useState } = await import('react')
  return {
    default: ({
      onSubmit,
      submitLabel,
    }: {
      onSubmit: (values: unknown, photos: unknown[]) => Promise<void>
      submitLabel: string
    }) => {
      const [error, setError] = useState('')
      return (
        <div>
          <button
            onClick={() =>
              onSubmit({ firstName: 'Jane' }, (globalThis as any).__photos ?? []).catch((e: Error) =>
                setError(e.message),
              )
            }
          >
            {submitLabel}
          </button>
          {error && <p role="alert">{error}</p>}
        </div>
      )
    },
  }
})
vi.mock('../../src/store', () => ({ addAccident: vi.fn(), deleteAccident: vi.fn() }))
vi.mock('../../src/shared/photoStorage', () => ({ uploadAccidentPhotos: vi.fn() }))

import CreateAccident from '../../src/pages/CreateAccident'
import { addAccident, deleteAccident } from '../../src/store'
import { uploadAccidentPhotos } from '../../src/shared/photoStorage'

void useState

const addMock = vi.mocked(addAccident)
const deleteMock = vi.mocked(deleteAccident)
const uploadMock = vi.mocked(uploadAccidentPhotos)

const renderPage = () =>
  render(
    <MemoryRouter initialEntries={['/new']}>
      <Routes>
        <Route path="/" element={<p>home</p>} />
        <Route path="/new" element={<CreateAccident />} />
      </Routes>
    </MemoryRouter>,
  )

beforeEach(() => {
  addMock.mockReset().mockResolvedValue({ id: 'A1' } as never)
  deleteMock.mockReset().mockResolvedValue(undefined)
  uploadMock.mockReset().mockResolvedValue(undefined)
  ;(globalThis as any).__photos = []
})

describe('CreateAccident', () => {
  it('shows the pending accident id', () => {
    renderPage()
    expect(screen.getByText('Assigned on save')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Save' })).toBeInTheDocument()
  })

  it('creates the accident and returns to the list', async () => {
    const user = userEvent.setup()
    renderPage()
    await user.click(screen.getByRole('button', { name: 'Save' }))
    expect(await screen.findByText('home')).toBeInTheDocument()
    expect(addMock).toHaveBeenCalledWith({ firstName: 'Jane' })
    expect(uploadMock).not.toHaveBeenCalled()
  })

  it('uploads photos for the new accident', async () => {
    const photos = [{ id: 'p1' }]
    ;(globalThis as any).__photos = photos
    const user = userEvent.setup()
    renderPage()
    await user.click(screen.getByRole('button', { name: 'Save' }))
    await screen.findByText('home')
    expect(uploadMock).toHaveBeenCalledWith('A1', photos)
  })

  it('rolls back the accident when photo upload fails', async () => {
    ;(globalThis as any).__photos = [{ id: 'p1' }]
    uploadMock.mockRejectedValue(new Error('Upload failed'))
    const user = userEvent.setup()
    renderPage()
    await user.click(screen.getByRole('button', { name: 'Save' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Upload failed')
    expect(deleteMock).toHaveBeenCalledWith('A1')
    expect(screen.queryByText('home')).not.toBeInTheDocument()
  })

  it('still reports the upload error if rollback fails', async () => {
    ;(globalThis as any).__photos = [{ id: 'p1' }]
    uploadMock.mockRejectedValue(new Error('Upload failed'))
    deleteMock.mockRejectedValue(new Error('delete failed'))
    const user = userEvent.setup()
    renderPage()
    await user.click(screen.getByRole('button', { name: 'Save' }))
    await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent('Upload failed'))
  })

  it('surfaces creation errors', async () => {
    addMock.mockRejectedValue(new Error('Cannot create'))
    const user = userEvent.setup()
    renderPage()
    await user.click(screen.getByRole('button', { name: 'Save' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Cannot create')
  })
})
