import { render, screen } from '@testing-library/react'
import { RecipeCard, type RecipeWithDetails } from '../RecipeCard'

const baseRecipe: RecipeWithDetails = {
  id: 'r1',
  slug: 'delicious-cake',
  title: 'Delicious Cake',
  description: 'A very tasty cake',
  photos: JSON.stringify(['https://example.com/cake.jpg']),
  prepTime: 45,
  cookTime: 30,
  servings: 8,
  difficulty: 'Easy',
  measureSystem: 'metric',
  parentRecipeId: null,
  author: { id: 'u1', name: 'Baker Bob', image: null },
  _count: { likes: 10, favorites: 5, comments: 3 },
  avgRating: '4.5',
}

describe('RecipeCard', () => {
  it('renders the title as a link to the recipe with its details', () => {
    render(<RecipeCard recipe={baseRecipe} />)

    expect(screen.getByRole('link', { name: 'Delicious Cake' })).toHaveAttribute('href', '/recipes/delicious-cake')
    expect(screen.getByText('A very tasty cake')).toBeInTheDocument()
    expect(screen.getByText('4.5')).toBeInTheDocument()
    expect(screen.getByText('1 h 15 min')).toBeInTheDocument()
    expect(screen.getByText('Baker Bob')).toBeInTheDocument()
    expect(screen.getByText('BB')).toBeInTheDocument() // initials avatar, not a photo
  })

  it('shows likes and comments with screen reader labels', () => {
    render(<RecipeCard recipe={baseRecipe} />)
    expect(screen.getByText('10')).toBeInTheDocument()
    expect(screen.getByText('3')).toBeInTheDocument()
    expect(screen.getByText('Likes', { exact: false })).toHaveClass('sr-only')
  })

  it('draws a typographic card instead of a stock photo when there is no photo', () => {
    const { container } = render(<RecipeCard recipe={{ ...baseRecipe, photos: null }} />)
    expect(container.querySelector('img')).not.toBeInTheDocument()
    expect(screen.getByText('Serves 8 · 1 h 15 min')).toBeInTheDocument()
  })

  it('never puts an uploaded data URL into the page, using the cover route instead', () => {
    const dataUrl = 'data:image/jpeg;base64,' + 'A'.repeat(5000)
    const { container } = render(<RecipeCard recipe={{ ...baseRecipe, photos: JSON.stringify([dataUrl]) }} />)
    const img = container.querySelector('img')
    expect(img?.getAttribute('src')).toBe('/api/recipes/r1/cover')
    expect(container.innerHTML).not.toContain('base64')
  })

  it('labels US recipes and remixes', () => {
    render(<RecipeCard recipe={{ ...baseRecipe, measureSystem: 'us', parentRecipeId: 'r0' }} />)
    expect(screen.getByText('US cups')).toBeInTheDocument()
    expect(screen.getByText('Remix')).toBeInTheDocument()
  })

  it('shows the average as read-only stars with one accessible name, and no buttons', () => {
    render(<RecipeCard recipe={baseRecipe} />)
    expect(screen.getByRole('img', { name: 'Rated 4.5 out of 5' })).toBeInTheDocument()
    // The redesign's floating heart had no handler; the card has no controls besides its link.
    expect(screen.queryAllByRole('button')).toHaveLength(0)
  })

  it('leaves out the rating row when nobody has rated the recipe', () => {
    render(<RecipeCard recipe={{ ...baseRecipe, avgRating: null }} />)
    expect(screen.queryByRole('img', { name: /Rated/ })).not.toBeInTheDocument()
  })
})
