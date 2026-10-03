import { fireEvent, render, screen } from '@testing-library/react'
import { StarRating } from '../StarRating'

describe('StarRating', () => {
  it('read-only mode is one labelled image with no buttons', () => {
    render(<StarRating rating={3.6} readOnly size={14} />)
    expect(screen.getByRole('img', { name: 'Rated 3.6 out of 5' })).toBeInTheDocument()
    expect(screen.queryAllByRole('button')).toHaveLength(0)
  })

  it('read-only mode fills stars to the nearest whole star', () => {
    const { container } = render(<StarRating rating={3.6} readOnly />)
    expect(container.querySelectorAll('svg.fill-amber-500')).toHaveLength(4)
  })

  it('interactive mode still sets and clears a rating', () => {
    const onChange = jest.fn()
    const { rerender } = render(<StarRating rating={null} onChange={onChange} />)
    fireEvent.click(screen.getByRole('button', { name: '4 out of 5' }))
    expect(onChange).toHaveBeenLastCalledWith(4)

    rerender(<StarRating rating={4} onChange={onChange} />)
    const selected = screen.getByRole('button', { name: /4 out of 5, selected/ })
    expect(selected).toHaveAttribute('aria-pressed', 'true')
    fireEvent.click(selected)
    expect(onChange).toHaveBeenLastCalledWith(null)
  })
})
