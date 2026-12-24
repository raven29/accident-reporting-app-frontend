import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'

vi.mock('../src/pages/AccidentList', () => ({ default: () => <div>list page</div> }))
vi.mock('../src/pages/CreateAccident', () => ({ default: () => <div>create page</div> }))
vi.mock('../src/pages/EditAccident', () => ({ default: () => <div>edit page</div> }))
vi.mock('../src/assets/ApexonLogoColour.png', () => ({ default: 'logo.png' }))

import App from '../src/App'

const renderAt = (path: string) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  )

describe('App routing', () => {
  it.each([
    ['/', 'list page'],
    ['/new', 'create page'],
    ['/edit/5', 'edit page'],
  ])('renders the right page for %s', (path, text) => {
    renderAt(path)
    expect(screen.getByText(text)).toBeInTheDocument()
    expect(screen.getByAltText('Apexon logo')).toBeInTheDocument()
  })
})
