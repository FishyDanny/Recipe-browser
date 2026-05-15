import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { RecipeOwnerActions } from '../RecipeOwnerActions'

// Mock dependencies
const mockPush = jest.fn()
const mockRefresh = jest.fn()

jest.mock('next/navigation', () => ({
  useRouter: () => ({
    push: mockPush,
    refresh: mockRefresh,
  }),
}))

describe('RecipeOwnerActions Component', () => {
  const defaultProps = {
    recipeId: '123',
    recipeSlug: 'test-recipe',
    recipeTitle: 'Test Recipe',
    isOwner: true,
    initialImportCode: 'CODE1234',
  }

  beforeEach(() => {
    jest.clearAllMocks()
  })

  it('opens the menu when the button is clicked', () => {
    render(<RecipeOwnerActions {...defaultProps} />)
    
    // Menu should be hidden initially
    expect(screen.queryByText('Share Link')).not.toBeInTheDocument()
    
    // Click the trigger button (MoreVertical icon)
    const trigger = screen.getByRole('button')
    fireEvent.click(trigger)
    
    // Assert menu items are visible
    expect(screen.getByText('Share Link')).toBeInTheDocument()
    expect(screen.getByText('Share Code')).toBeInTheDocument()
  })

  it('copies link to clipboard when "Share Link" is clicked', async () => {
    render(<RecipeOwnerActions {...defaultProps} />)
    
    // Open menu
    fireEvent.click(screen.getByRole('button'))
    
    // Click Share Link which opens modal
    fireEvent.click(screen.getByText('Share Link'))
    
    // Wait for modal and click "Copy"
    const copyBtn = screen.getByText('Copy')
    fireEvent.click(copyBtn)
    
    // Assert clipboard write
    await waitFor(() => {
      expect(navigator.clipboard.writeText).toHaveBeenCalled()
    })
    
    // Assert success message (wait for state update)
    await waitFor(() => {
        expect(screen.getByText('Copied!')).toBeInTheDocument()
    })
  })

  it('displays the import code when "Share Code" is clicked', () => {
    render(<RecipeOwnerActions {...defaultProps} />)
    
    // Open menu
    fireEvent.click(screen.getByRole('button'))
    
    // Click Share Code
    fireEvent.click(screen.getByText('Share Code'))
    
    // Assert code is displayed
    expect(screen.getByText('CODE1234')).toBeInTheDocument()
  })

  it('calls delete API and redirects when confirmed', async () => {
    // Mock successful fetch
    (global.fetch as jest.Mock).mockResolvedValueOnce({ ok: true })
    
    render(<RecipeOwnerActions {...defaultProps} />)
    
    // Open menu
    fireEvent.click(screen.getByRole('button'))
    
    // Click Delete
    fireEvent.click(screen.getByText('Delete Recipe'))
    
    // Confirm delete in modal
    const deleteBtn = screen.getByText('Delete', { selector: 'button.bg-red-600' }) // Specific button
    fireEvent.click(deleteBtn)
    
    // Assert API call
    expect(global.fetch).toHaveBeenCalledWith('/api/recipes/123', { method: 'DELETE' })
    
    // Assert redirection
    await waitFor(() => {
      expect(mockPush).toHaveBeenCalledWith('/recipes')
      expect(mockRefresh).toHaveBeenCalled()
    })
  })

  it('regenerates code when requested', async () => {
    // Mock regeneration response
    (global.fetch as jest.Mock).mockResolvedValueOnce({
      ok: true,
      json: async () => ({ importCode: 'NEWCODE8' }),
    })

    render(<RecipeOwnerActions {...defaultProps} />)
    
    // Open menu -> Share Code Modal
    fireEvent.click(screen.getByRole('button'))
    fireEvent.click(screen.getByText('Share Code'))
    
    // Click Generate New Code
    const generateBtn = screen.getByText('Generate New Code')
    fireEvent.click(generateBtn)
    
    // Assert API call
    expect(global.fetch).toHaveBeenCalledWith('/api/recipes/123/regenerate-code', { method: 'POST' })
    
    // Assert UI update
    await waitFor(() => {
      expect(screen.getByText('NEWCODE8')).toBeInTheDocument()
    })
  })
})
