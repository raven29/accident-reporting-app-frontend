import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

vi.mock('opentype.js', () => ({
  load: (_url: string, cb: (e: Error) => void) => cb(new Error('font failed')),
}))

import DigitalSignature from '../../src/components/DigitalSignature'

describe('DigitalSignature font loading failure', () => {
  it('shows the failure in the preview box', async () => {
    render(<DigitalSignature label="Signature" value="Jane" onChange={() => {}} />)
    expect(await screen.findByText('font failed')).toBeInTheDocument()
    expect(screen.queryByRole('img')).not.toBeInTheDocument()
  })
})
