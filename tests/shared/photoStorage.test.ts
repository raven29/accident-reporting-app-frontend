import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('../../src/shared/api', () => ({
  request: vi.fn(),
  requestBlob: vi.fn(),
}))

import { request, requestBlob } from '../../src/shared/api'
import {
  createAccidentPhoto,
  deleteAccidentPhoto,
  getAllAccidentPhotos,
  isSupportedPhoto,
  loadEntryPhotos,
  uploadAccidentPhotos,
} from '../../src/shared/photoStorage'

const requestMock = vi.mocked(request)
const blobMock = vi.mocked(requestBlob)

beforeEach(() => {
  requestMock.mockReset()
  blobMock.mockReset()
})

describe('isSupportedPhoto', () => {
  it.each([
    ['a.jpg', 'image/jpeg', true],
    ['a.png', 'image/png', true],
    ['a.HEIC', '', true],
    ['a.dng', 'application/octet-stream', true],
    ['a.svg', 'image/svg+xml', false],
    ['a.pdf', 'application/pdf', false],
    ['a.txt', 'text/plain', false],
  ])('%s (%s) -> %s', (name, type, expected) => {
    expect(isSupportedPhoto(new File(['x'], name, { type }))).toBe(expected)
  })
})

describe('createAccidentPhoto', () => {
  it('wraps a file with a generated id', () => {
    const file = new File(['abc'], 'p.png', { type: 'image/png' })
    const photo = createAccidentPhoto(file)
    expect(photo).toMatchObject({
      name: 'p.png',
      type: 'image/png',
      size: 3,
      blob: file,
    })
    expect(photo.id).toBeTruthy()
    expect(createAccidentPhoto(file).id).not.toBe(photo.id)
  })
})

describe('loadEntryPhotos', () => {
  it('fetches the blob of each photo', async () => {
    const blob = new Blob(['x'])
    blobMock.mockResolvedValue(blob)
    const result = await loadEntryPhotos('A1', [
      { id: 'p1', name: 'n', type: 't', size: 1 },
    ])
    expect(blobMock).toHaveBeenCalledWith('/accidents/A1/photos/p1')
    expect(result).toEqual([{ id: 'p1', name: 'n', type: 't', size: 1, blob }])
  })
})

describe('getAllAccidentPhotos', () => {
  it('splits main photos from per-entry groups', async () => {
    requestMock.mockResolvedValue([
      { id: '1', accidentId: 'A', entryId: null, name: 'a', type: 't', size: 1 },
      { id: '2', accidentId: 'A', entryId: 'e1', name: 'b', type: 't', size: 1 },
      { id: '3', accidentId: 'A', entryId: 'e1', name: 'c', type: 't', size: 1 },
      { id: '4', accidentId: 'A', entryId: 'e2', name: 'd', type: 't', size: 1 },
    ])
    blobMock.mockResolvedValue(new Blob(['x']))

    const { original, additional } = await getAllAccidentPhotos('A')

    expect(requestMock).toHaveBeenCalledWith('/accidents/A/photos')
    expect(original.map((p) => p.id)).toEqual(['1'])
    expect(additional.map((g) => [g.entryId, g.photos.map((p) => p.id)])).toEqual([
      ['e1', ['2', '3']],
      ['e2', ['4']],
    ])
  })

  it('handles no photos', async () => {
    requestMock.mockResolvedValue([])
    await expect(getAllAccidentPhotos('A')).resolves.toEqual({
      original: [],
      additional: [],
    })
  })
})

describe('uploadAccidentPhotos', () => {
  it('uploads each photo sequentially as multipart', async () => {
    const photos = ['1', '2'].map((id) => ({
      id,
      name: `${id}.png`,
      type: 'image/png',
      size: 1,
      blob: new Blob(['x']),
    }))
    await uploadAccidentPhotos('A', photos)
    expect(requestMock).toHaveBeenCalledTimes(2)
    const [path, init] = requestMock.mock.calls[1]
    expect(path).toBe('/accidents/A/photos')
    expect(init?.method).toBe('POST')
    const form = init?.body as FormData
    expect(form.get('id')).toBe('2')
    expect((form.get('file') as File).name).toBe('2.png')
  })
})

describe('deleteAccidentPhoto', () => {
  it('sends DELETE', async () => {
    await deleteAccidentPhoto('A', 'P')
    expect(requestMock).toHaveBeenCalledWith('/accidents/A/photos/P', {
      method: 'DELETE',
    })
  })
})
