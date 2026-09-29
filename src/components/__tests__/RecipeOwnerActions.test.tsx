import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { RecipeOwnerActions } from '../RecipeOwnerActions'

const mockPush = jest.fn()
const mockRefresh = jest.fn()

jest.mock('next/navigation', () => ({
  useRouter: () => ({ push: mockPush, refresh: mockRefresh }),
}))

jest.mock('qrcode.react', () => ({
  QRCodeCanvas: () => <canvas data-testid="qr" />,
}))

describe('RecipeOwnerActions', () => {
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

  it('opens a labelled share dialog with the code and QR, and closes on Escape', () => {
    render(<RecipeOwnerActions {...defaultProps} />)
    fireEvent.click(screen.getByRole('button', { name: 'Share' }))

    expect(screen.getByRole('dialog', { name: 'Share this recipe' })).toBeInTheDocument()
    expect(screen.getByTestId('import-code')).toHaveTextContent('CODE1234')
    expect(screen.getByTestId('qr')).toBeInTheDocument()

    fireEvent.keyDown(document, { key: 'Escape' })
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('copies the recipe link', async () => {
    render(<RecipeOwnerActions {...defaultProps} />)
    fireEvent.click(screen.getByRole('button', { name: 'Share' }))
    fireEvent.click(screen.getByRole('button', { name: /copy link/i }))

    await waitFor(() => {
      expect(navigator.clipboard.writeText).toHaveBeenCalledWith(expect.stringContaining('/recipes/test-recipe'))
    })
    await waitFor(() => expect(screen.getByRole('button', { name: /link copied/i })).toBeInTheDocument())
  })

  it('lets anyone share but only the author edit or delete', () => {
    render(<RecipeOwnerActions {...defaultProps} isOwner={false} />)
    expect(screen.getByRole('button', { name: 'Share' })).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Edit' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Delete' })).not.toBeInTheDocument()
  })

  it('deletes after confirming and returns to the recipe list', async () => {
    ;(global.fetch as jest.Mock).mockResolvedValueOnce({ ok: true })
    render(<RecipeOwnerActions {...defaultProps} />)

    fireEvent.click(screen.getByRole('button', { name: 'Delete' }))
    expect(screen.getByRole('dialog', { name: 'Delete this recipe?' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Delete recipe' }))

    expect(global.fetch).toHaveBeenCalledWith('/api/recipes/123', { method: 'DELETE' })
    await waitFor(() => {
      expect(mockPush).toHaveBeenCalledWith('/recipes')
      expect(mockRefresh).toHaveBeenCalled()
    })
  })

  it('shows an error instead of an alert when delete fails', async () => {
    ;(global.fetch as jest.Mock).mockResolvedValueOnce({ ok: false })
    render(<RecipeOwnerActions {...defaultProps} />)
    fireEvent.click(screen.getByRole('button', { name: 'Delete' }))
    fireEvent.click(screen.getByRole('button', { name: 'Delete recipe' }))
    expect(await screen.findByRole('alert')).toHaveTextContent("Couldn't delete the recipe")
  })

  it('regenerates the share code for the author', async () => {
    ;(global.fetch as jest.Mock).mockResolvedValueOnce({
      ok: true,
      json: async () => ({ importCode: 'NEWCODE8' }),
    })
    render(<RecipeOwnerActions {...defaultProps} />)
    fireEvent.click(screen.getByRole('button', { name: 'Share' }))
    fireEvent.click(screen.getByRole('button', { name: /new code/i }))

    expect(global.fetch).toHaveBeenCalledWith('/api/recipes/123/regenerate-code', { method: 'POST' })
    await waitFor(() => expect(screen.getByTestId('import-code')).toHaveTextContent('NEWCODE8'))
  })
})
