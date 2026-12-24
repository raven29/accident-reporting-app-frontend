import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('../src/shared/api', () => ({ request: vi.fn() }))

import { request } from '../src/shared/api'
import {
  addAccident,
  addAdditionalInformation,
  deleteAccident,
  formatAccidentId,
  getAccident,
  getAccidents,
  getAdditionalInformation,
  updateAccident,
  type AccidentData,
} from '../src/store'

const requestMock = vi.mocked(request)

beforeEach(() => {
  requestMock.mockReset()
})

describe('formatAccidentId', () => {
  it.each([
    [1, 'ACC-001'],
    [42, 'ACC-042'],
    [1234, 'ACC-1234'],
  ])('formats %i as %s', (n, expected) => {
    expect(formatAccidentId(n)).toBe(expected)
  })
})

describe('accident API wrappers', () => {
  it('getAccidents requests the list', async () => {
    requestMock.mockResolvedValue([])
    await expect(getAccidents()).resolves.toEqual([])
    expect(requestMock).toHaveBeenCalledWith('/accidents')
  })

  it('getAccident returns the accident', async () => {
    requestMock.mockResolvedValue({ id: '1' })
    await expect(getAccident('1')).resolves.toEqual({ id: '1' })
  })

  it('getAccident returns undefined on 404', async () => {
    requestMock.mockRejectedValue({ status: 404 })
    await expect(getAccident('1')).resolves.toBeUndefined()
  })

  it('getAccident rethrows other errors', async () => {
    const error = { status: 500 }
    requestMock.mockRejectedValue(error)
    await expect(getAccident('1')).rejects.toBe(error)
  })

  it('addAccident POSTs JSON', async () => {
    const data = { firstName: 'A' } as AccidentData
    requestMock.mockResolvedValue({ id: '1' })
    await addAccident(data)
    expect(requestMock).toHaveBeenCalledWith('/accidents', {
      method: 'POST',
      body: JSON.stringify(data),
    })
  })

  it('updateAccident PUTs JSON', async () => {
    const data = { firstName: 'A' } as AccidentData
    await updateAccident('7', data)
    expect(requestMock).toHaveBeenCalledWith('/accidents/7', {
      method: 'PUT',
      body: JSON.stringify(data),
    })
  })

  it('deleteAccident sends DELETE', async () => {
    await deleteAccident('7')
    expect(requestMock).toHaveBeenCalledWith('/accidents/7', {
      method: 'DELETE',
    })
  })
})

describe('additional information', () => {
  it('returns an empty list when the response is empty', async () => {
    requestMock.mockResolvedValue(null)
    await expect(getAdditionalInformation('1')).resolves.toEqual([])
  })

  it('returns the list from the API', async () => {
    requestMock.mockResolvedValue([{ id: 'e' }])
    await expect(getAdditionalInformation('1')).resolves.toEqual([{ id: 'e' }])
    expect(requestMock).toHaveBeenCalledWith('/accidents/1/additional-information')
  })

  it('addAdditionalInformation posts multipart form data', async () => {
    const photo = { name: 'p.png', blob: new Blob(['x']) }
    await addAdditionalInformation(
      '1',
      { id: 'e1', information: 'info', signature: 'sig', date: '2026-01-01' },
      [photo],
    )
    const [path, init] = requestMock.mock.calls[0]
    expect(path).toBe('/accidents/1/additional-information')
    expect(init?.method).toBe('POST')
    const form = init?.body as FormData
    expect(form.get('id')).toBe('e1')
    expect(form.get('information')).toBe('info')
    expect(form.get('signature')).toBe('sig')
    expect(form.get('date')).toBe('2026-01-01')
    expect((form.get('photos') as File).name).toBe('p.png')
  })
})
