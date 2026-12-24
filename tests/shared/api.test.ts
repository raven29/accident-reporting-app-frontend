import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiError, request, requestBlob } from '../../src/shared/api'

const fetchMock = vi.fn()

beforeEach(() => {
  fetchMock.mockReset()
  vi.stubGlobal('fetch', fetchMock)
})

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status })

describe('request', () => {
  it('returns parsed JSON and prefixes the base URL', async () => {
    fetchMock.mockResolvedValue(json({ a: 1 }))
    await expect(request('/x')).resolves.toEqual({ a: 1 })
    expect(fetchMock.mock.calls[0][0]).toMatch(/\/x$/)
  })

  it('sets JSON content type for string bodies', async () => {
    fetchMock.mockResolvedValue(json({}))
    await request('/x', { method: 'POST', body: '{}' })
    const headers = fetchMock.mock.calls[0][1].headers as Headers
    expect(headers.get('Content-Type')).toBe('application/json')
  })

  it('does not override an explicit content type', async () => {
    fetchMock.mockResolvedValue(json({}))
    await request('/x', {
      method: 'POST',
      body: '{}',
      headers: { 'Content-Type': 'text/plain' },
    })
    const headers = fetchMock.mock.calls[0][1].headers as Headers
    expect(headers.get('Content-Type')).toBe('text/plain')
  })

  it('does not set content type for FormData', async () => {
    fetchMock.mockResolvedValue(json({}))
    await request('/x', { method: 'POST', body: new FormData() })
    const headers = fetchMock.mock.calls[0][1].headers as Headers
    expect(headers.has('Content-Type')).toBe(false)
  })

  it('returns undefined for 204', async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 204 }))
    await expect(request('/x')).resolves.toBeUndefined()
  })

  it('throws ApiError using the body message', async () => {
    fetchMock.mockResolvedValue(json({ message: 'Bad' }, 400))
    await expect(request('/x')).rejects.toMatchObject({
      name: 'Error',
      message: 'Bad',
      status: 400,
    })
  })

  it('falls back to the error field, then a generic message', async () => {
    fetchMock.mockResolvedValueOnce(json({ error: 'Oops' }, 500))
    await expect(request('/x')).rejects.toThrow('Oops')
    fetchMock.mockResolvedValueOnce(new Response('not json', { status: 502 }))
    const error = (await request('/x').catch((e) => e)) as ApiError
    expect(error).toBeInstanceOf(ApiError)
    expect(error.message).toBe('Request failed (502)')
    expect(error.status).toBe(502)
  })
})

describe('requestBlob', () => {
  it('returns the response blob', async () => {
    fetchMock.mockResolvedValue(new Response('abc'))
    const blob = await requestBlob('/b')
    expect(await blob.text()).toBe('abc')
  })

  it('throws ApiError on failure', async () => {
    fetchMock.mockResolvedValue(json({ message: 'Missing' }, 404))
    await expect(requestBlob('/b')).rejects.toMatchObject({
      message: 'Missing',
      status: 404,
    })
  })
})
