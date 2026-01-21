import { render, screen, fireEvent } from '@testing-library/react'
import { SearchBar } from '../SearchBar'
import { useRouter } from 'next/navigation'

// We mock useRouter in jest.setup.ts, but we need to spy on it here to assert calls
const mockPush = jest.fn()
jest.mock('next/navigation', () => ({
  useRouter: () => ({
    push: mockPush,
  }),
}))

describe('SearchBar Component', () => {
  beforeEach(() => {
    mockPush.mockClear()
  })

  it('updates input value when typing', () => {
    // Render the component
    render(<SearchBar />)
    
    // Find the input element
    const input = screen.getByPlaceholderText(/search recipes/i) as HTMLInputElement
    
    // Simulate typing
    fireEvent.change(input, { target: { value: 'Pasta' } })
    
    // Assert the value updated
    expect(input.value).toBe('Pasta')
  })

  it('redirects to search page with query on submission', () => {
    render(<SearchBar />)
    
    const input = screen.getByPlaceholderText(/search recipes/i)
    
    // Type a query
    fireEvent.change(input, { target: { value: 'Spicy Tacos' } })
    
    // Submit the form
    fireEvent.submit(input)
    
    // Assert that router.push was called with the correct URL encoded query
    expect(mockPush).toHaveBeenCalledWith('/recipes?search=Spicy%20Tacos')
  })

  it('does not redirect if query is empty', () => {
    render(<SearchBar />)
    
    const input = screen.getByPlaceholderText(/search recipes/i)
    
    // Submit without typing
    fireEvent.submit(input)
    
    // Assert that router.push was NOT called
    expect(mockPush).not.toHaveBeenCalled()
  })
})
