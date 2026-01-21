import { render, screen, fireEvent, act } from '@testing-library/react'
import { CookMode } from '../CookMode'

// Mock Wake Lock API
Object.assign(navigator, {
  wakeLock: {
    request: jest.fn().mockResolvedValue({
      release: jest.fn(),
    }),
  },
})

describe('CookMode Component', () => {
  const defaultRecipe = {
    title: 'Test Pasta',
    ingredients: [
      { name: 'Pasta', quantity: '500', unit: 'g' },
      { name: 'Tomato Sauce', quantity: '200', unit: 'ml' }
    ],
    instructions: [
      'Boil water',
      'Cook pasta',
      'Drain and serve'
    ]
  }

  beforeEach(() => {
    jest.clearAllMocks()
    localStorage.clear()
  })

  it('renders trigger button initially', () => {
    render(<CookMode recipe={defaultRecipe} />)
    expect(screen.getByText('Cook Mode')).toBeInTheDocument()
    expect(screen.queryByText('Bon Appétit!')).not.toBeInTheDocument()
  })

  it('opens full screen mode on click', () => {
    render(<CookMode recipe={defaultRecipe} />)
    fireEvent.click(screen.getByText('Cook Mode'))
    
    // Check if ingredients and instructions are visible
    expect(screen.getByText('Test Pasta')).toBeInTheDocument()
    expect(screen.getByText(/500 g Pasta/)).toBeInTheDocument()
    expect(screen.getByText('Boil water')).toBeInTheDocument()
  })

  it('toggles ingredient state', () => {
    render(<CookMode recipe={defaultRecipe} />)
    fireEvent.click(screen.getByText('Cook Mode'))
    
    const ingredientBtn = screen.getByText(/500 g Pasta/).closest('button')!
    
    // Initially unchecked (white background check)
    expect(ingredientBtn).toHaveClass('bg-white')
    
    // Click to check
    fireEvent.click(ingredientBtn)
    expect(ingredientBtn).toHaveClass('bg-stone-50') // Checked style
    
    // Persistence check
    expect(localStorage.getItem('cook-progress-Test Pasta')).toContain('"ingredients":[0]')
  })

  it('toggles step state and shows completion message', () => {
    render(<CookMode recipe={defaultRecipe} />)
    fireEvent.click(screen.getByText('Cook Mode'))
    
    // Click all steps
    const steps = screen.getAllByText(/Boil water|Cook pasta|Drain and serve/).map(el => el.closest('button')!)
    steps.forEach(step => fireEvent.click(step))
    
    // Expect completion message
    expect(screen.getByText('Bon Appétit! 👨‍🍳')).toBeInTheDocument()
    expect(screen.getByText("You've completed this recipe.")).toBeInTheDocument()
  })

  it('requests wake lock when opened', async () => {
    render(<CookMode recipe={defaultRecipe} />)
    
    await act(async () => {
      fireEvent.click(screen.getByText('Cook Mode'))
    })
    
    expect(navigator.wakeLock.request).toHaveBeenCalledWith('screen')
  })
})
