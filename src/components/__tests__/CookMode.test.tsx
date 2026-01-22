import { render, screen, fireEvent, act } from '@testing-library/react'
import { CookMode } from '../CookMode'

// Mock wakeLock API
const requestMock = jest.fn().mockResolvedValue({
  release: jest.fn().mockResolvedValue(undefined)
})

Object.defineProperty(navigator, 'wakeLock', {
  value: {
    request: requestMock
  },
  writable: true
})

describe('CookMode Component', () => {
  const mockRecipe = {
    title: 'Test Recipe',
    ingredients: [{ name: 'Flour', quantity: '100', unit: 'g' }],
    instructions: ['Mix it', 'Bake it']
  }

  beforeEach(() => {
    jest.clearAllMocks()
    // Clear localStorage
    localStorage.clear()
  })

  it('renders "Cook Mode" button initially', () => {
    render(<CookMode recipe={mockRecipe} />)
    expect(screen.getByText('Cook Mode')).toBeInTheDocument()
  })

  it('opens full screen and requests wake lock when clicked', async () => {
    render(<CookMode recipe={mockRecipe} />)
    
    await act(async () => {
      fireEvent.click(screen.getByText('Cook Mode'))
    })

    expect(screen.getByText('Ingredients')).toBeInTheDocument()
    expect(requestMock).toHaveBeenCalledWith('screen')
  })

  it('persists progress to localStorage', async () => {
    render(<CookMode recipe={mockRecipe} />)
    
    await act(async () => {
      fireEvent.click(screen.getByText('Cook Mode'))
    })

    const ingredientBtn = screen.getByText(/100 g Flour/)
    fireEvent.click(ingredientBtn)

    expect(localStorage.getItem('cook-progress-Test Recipe')).toContain('"ingredients":[0]')
  })
})
