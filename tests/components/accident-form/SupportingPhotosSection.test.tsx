import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('browser-image-compression', () => ({ default: vi.fn() }))

import imageCompression from 'browser-image-compression'
import SupportingPhotosSection, {
  SupportingPhotoFields,
} from '../../../src/components/accident-form/SupportingPhotosSection'
import type { AccidentPhoto } from '../../../src/shared/photoStorage'
import { makeFile } from '../../utils/formHarness'

const compressMock = vi.mocked(imageCompression)
const MB = 1024 * 1024

const photo = (id: string, name = `${id}.png`): AccidentPhoto => ({
  id,
  name,
  type: 'image/png',
  size: MB,
  blob: new Blob(['x'], { type: 'image/png' }),
})

function Stateful({
  initial = [],
  readOnly,
  onChange,
}: {
  initial?: AccidentPhoto[]
  readOnly?: boolean
  onChange?: (photos: AccidentPhoto[]) => void
}) {
  const [photos, setPhotos] = useState(initial)
  onChange?.(photos)
  return <SupportingPhotosSection photos={photos} setPhotos={setPhotos} readOnly={readOnly} />
}

const fileInput = () => document.querySelector<HTMLInputElement>('input[type="file"]')!
const setup = () => userEvent.setup({ applyAccept: false })

beforeEach(() => {
  compressMock.mockReset()
  vi.stubGlobal('URL', Object.assign(URL, {
    createObjectURL: vi.fn(() => 'blob:preview'),
    revokeObjectURL: vi.fn(),
  }))
})

describe('SupportingPhotosSection', () => {
  it('renders the section title and counter', () => {
    render(<Stateful />)
    expect(screen.getByText('Supporting Photographs (Optional)')).toBeInTheDocument()
    expect(screen.getByText('0 of 3 photos selected.')).toBeInTheDocument()
  })

  it('adds a valid image', async () => {
    const user = setup()
    render(<Stateful />)
    await user.upload(fileInput(), makeFile('a.png', 'image/png', MB))
    expect(await screen.findByText('a.png')).toBeInTheDocument()
    expect(screen.getByText('1 of 3 photos selected.')).toBeInTheDocument()
    expect(screen.getByAltText('Preview of a.png')).toBeInTheDocument()
    expect(compressMock).not.toHaveBeenCalled()
  })

  it('rejects non-image files', async () => {
    const user = setup()
    render(<Stateful />)
    await user.upload(fileInput(), makeFile('doc.pdf', 'application/pdf'))
    expect(await screen.findByRole('alert')).toHaveTextContent('Only image files are accepted.')
    expect(screen.getByText('0 of 3 photos selected.')).toBeInTheDocument()
  })

  it('rejects photos over 12 MB', async () => {
    const user = setup()
    render(<Stateful />)
    await user.upload(fileInput(), makeFile('big.png', 'image/png', 13 * MB))
    expect(await screen.findByRole('alert')).toHaveTextContent('12 MB or smaller')
  })

  it('rejects more photos than the remaining slots', async () => {
    const user = setup()
    render(<Stateful initial={[photo('1'), photo('2')]} />)
    await user.upload(fileInput(), [
      makeFile('a.png', 'image/png'),
      makeFile('b.png', 'image/png'),
    ])
    expect(await screen.findByRole('alert')).toHaveTextContent('up to 1 more photo.')
  })

  it('disables the input when the limit is reached', () => {
    render(<Stateful initial={[photo('1'), photo('2'), photo('3')]} />)
    expect(fileInput()).toBeDisabled()
  })

  it('compresses large photos to JPEG', async () => {
    const user = setup()
    compressMock.mockResolvedValue(new File(['x'], 'tmp.jpg', { type: 'image/jpeg' }))
    render(<Stateful />)
    await user.upload(fileInput(), makeFile('large.png', 'image/png', 5 * MB))
    expect(await screen.findByText('large.jpg')).toBeInTheDocument()
    expect(compressMock).toHaveBeenCalledOnce()
  })

  it('reports photos that stay too large after compression', async () => {
    const user = setup()
    compressMock.mockResolvedValue(makeFile('x.jpg', 'image/jpeg', 3 * MB))
    render(<Stateful />)
    await user.upload(fileInput(), makeFile('large.png', 'image/png', 5 * MB))
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'large.png: could not be compressed below 2 MB.',
    )
    expect(screen.getByText('0 of 3 photos selected.')).toBeInTheDocument()
  })

  it('reports compression failures', async () => {
    const user = setup()
    compressMock.mockRejectedValue(new Error('boom'))
    render(<Stateful />)
    await user.upload(fileInput(), makeFile('large.png', 'image/png', 5 * MB))
    expect(await screen.findByRole('alert')).toHaveTextContent('large.png: boom.')
  })

  it('removes a photo', async () => {
    const user = setup()
    render(<Stateful initial={[photo('1', 'one.png'), photo('2', 'two.png')]} />)
    await user.click(screen.getByRole('button', { name: 'Remove one.png' }))
    await waitFor(() => expect(screen.queryByText('one.png')).not.toBeInTheDocument())
    expect(screen.getByText('two.png')).toBeInTheDocument()
  })

  it('is view-only in read-only mode', () => {
    render(<Stateful initial={[photo('1', 'one.png')]} readOnly />)
    expect(fileInput()).toBeNull()
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
    expect(screen.getByText('one.png')).toBeInTheDocument()
  })

  it('falls back when the preview image fails', () => {
    render(<SupportingPhotoFields photos={[photo('1', 'one.png')]} setPhotos={() => {}} />)
    screen.getByAltText('Preview of one.png').dispatchEvent(new Event('error'))
    return waitFor(() => expect(screen.getByText('Preview unavailable')).toBeInTheDocument())
  })
})
