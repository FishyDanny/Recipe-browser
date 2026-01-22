import { render, screen, fireEvent } from '@testing-library/react'
import { RecipeIngredients } from '../RecipeIngredients'

describe('RecipeIngredients Component', () => {
  const defaultProps = {
    initialIngredients: [
      { name: 'Flour', quantity: '500', unit: 'g' },
      { name: 'Water', quantity: '250', unit: 'ml' },
      { name: 'Eggs', quantity: '2', unit: 'piece' }
    ],
    baseServings: 4
  }

  it('renders initial ingredients correctly', () => {
    render(<RecipeIngredients {...defaultProps} />)
    expect(screen.getByText('500')).toBeInTheDocument()
    expect(screen.getByText('Flour')).toBeInTheDocument()
    expect(screen.getByText('g')).toBeInTheDocument()
  })

  it('scales quantities when servings change', () => {
    render(<RecipeIngredients {...defaultProps} />)
    
    const input = screen.getByRole('spinbutton') // Number input
    fireEvent.change(input, { target: { value: '8' } }) // Double servings
    
    expect(screen.getByText('1000')).toBeInTheDocument() // 500 * 2
    expect(screen.getByText('500')).toBeInTheDocument() // 250 * 2
    expect(screen.getByText('4')).toBeInTheDocument() // 2 * 2
  })

  it('converts units when switching to Imperial', () => {
    render(<RecipeIngredients {...defaultProps} />)
    
    const toggleBtn = screen.getByText('Metric')
    fireEvent.click(toggleBtn)
    
    // Expect "Imperial" text on button
    expect(screen.getByText('Imperial')).toBeInTheDocument()
    
    // 500g approx 17.64 oz -> 17 2/3 (0.64 is close to 0.66)
    // The component logic for fractions might round to 2/3
    expect(screen.getByText(/17 2\/3/)).toBeInTheDocument()
    expect(screen.getByText('oz')).toBeInTheDocument()
    
    // 250ml approx 8.45 fl-oz -> 8 1/2 (0.45 close to 0.5)
    expect(screen.getByText(/8 1\/2/)).toBeInTheDocument()
    expect(screen.getByText('fl-oz')).toBeInTheDocument()
    
    // "Eggs" unit 'piece' should not change
    expect(screen.getByText('2')).toBeInTheDocument()
  })

  it('handles fraction parsing', () => {
    const fractionProps = {
      initialIngredients: [{ name: 'Sugar', quantity: '1/2', unit: 'cup' }],
      baseServings: 4
    }
    render(<RecipeIngredients {...fractionProps} />)
    
    // Initial 1/2 (0.5 converted to fraction)
    expect(screen.getByText('1/2')).toBeInTheDocument()
    
    // Scale to 8 servings (double -> 1)
    const input = screen.getByRole('spinbutton')
    fireEvent.change(input, { target: { value: '8' } })
    
    expect(screen.getByText('1')).toBeInTheDocument()
  })
})
