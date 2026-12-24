import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { describe, expect, it, vi } from 'vitest'

vi.mock('opentype.js', () => {
  const font = {
    getPath: () => ({
      getBoundingBox: () => ({ x1: 0, y1: 0, x2: 10, y2: 10 }),
      toPathData: () => 'M0 0L10 10',
    }),
    getAdvanceWidth: () => 100,
  }
  return { load: (_url: string, cb: (e: null, f: typeof font) => void) => cb(null, font) }
})

import DigitalSignature from '../../src/components/DigitalSignature'

function Controlled({ initial = '', ...rest }: { initial?: string } & Partial<Parameters<typeof DigitalSignature>[0]>) {
  const [value, setValue] = useState(initial)
  return <DigitalSignature label="Signature" value={value} onChange={setValue} {...rest} />
}

describe('DigitalSignature', () => {
  it('renders a labelled input and placeholder preview', () => {
    render(<Controlled />)
    expect(screen.getByLabelText('Signature')).toHaveValue('')
    expect(screen.getByText('Signature preview')).toBeInTheDocument()
  })

  it('marks required', () => {
    render(<Controlled required />)
    expect(screen.getByLabelText('required')).toBeInTheDocument()
  })

  it('renders an SVG preview for typed text', async () => {
    const user = userEvent.setup()
    render(<Controlled />)
    await user.type(screen.getByLabelText('Signature'), 'Jane')
    expect(await screen.findByRole('img', { name: /signature preview for Jane/i })).toBeInTheDocument()
  })

  it('does not preview whitespace-only text', async () => {
    const user = userEvent.setup()
    render(<Controlled />)
    await user.type(screen.getByLabelText('Signature'), '   ')
    expect(screen.queryByRole('img')).not.toBeInTheDocument()
  })

  it('calls onChange and onBlur', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    const onBlur = vi.fn()
    render(<DigitalSignature label="Signature" value="" onChange={onChange} onBlur={onBlur} />)
    await user.type(screen.getByLabelText('Signature'), 'A')
    await user.tab()
    expect(onChange).toHaveBeenCalledWith('A')
    expect(onBlur).toHaveBeenCalled()
  })

  it('disables the input in read-only mode', () => {
    render(<Controlled readOnly />)
    expect(screen.getByLabelText('Signature')).toBeDisabled()
  })

  it('displays an error message', () => {
    render(<Controlled error="Required" />)
    expect(screen.getByText('Required')).toBeInTheDocument()
  })
})
