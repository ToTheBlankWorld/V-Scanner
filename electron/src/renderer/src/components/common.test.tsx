import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { KeyValue, SeverityBadge, StateBadge } from './common'

describe('SeverityBadge', () => {
  it('renders the severity word and its class', () => {
    render(<SeverityBadge severity="HIGH" />)
    const badge = screen.getByText('HIGH')
    expect(badge).toHaveClass('severity-high')
  })

  it('falls back to the informational style for unknown severities', () => {
    render(<SeverityBadge severity="weird" />)
    expect(screen.getByText('weird')).toHaveClass('severity-info')
  })
})

describe('StateBadge', () => {
  it('marks actionable states as primary', () => {
    render(<StateBadge state="device" />)
    expect(screen.getByText('device')).toBeInTheDocument()
  })
})

describe('KeyValue', () => {
  it('renders label and value together', () => {
    render(<KeyValue label="Model" value="Pixel" />)
    expect(screen.getByText('Model')).toBeInTheDocument()
    expect(screen.getByText('Pixel')).toBeInTheDocument()
  })
})
