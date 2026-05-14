import { render, screen } from '@testing-library/react'
import { RecipeCard, type RecipeWithDetails } from '../RecipeCard'

// Mock Recipe type structure
const mockRecipe = {
  id: 'r1',
  title: 'Delicious Cake',
  description: 'A very tasty cake',
  ingredients: '[]',
  instructions: '[]',
  photos: JSON.stringify(['https://example.com/cake.jpg']),
  prepTime: 45,
  cookTime: 30,
  servings: 8,
  tags: '[]',
  story: '',
  sourceUrl: null,
  createdAt: new Date(),
  updatedAt: new Date(),
  authorId: 'u1',
  importCode: 'TESTCODE',
  difficulty: 'Easy' as const,
  faqs: null,
  parentRecipeId: null,
  author: { id: 'u1', name: 'Baker Bob', image: 'https://example.com/bob.jpg' },
  _count: { likes: 10, favorites: 5, comments: 3 },
  avgRating: '4.5'
} as unknown as RecipeWithDetails;

describe('RecipeCard Component', () => {
  it('renders recipe details correctly', () => {
    render(<RecipeCard recipe={mockRecipe} />)
    
    expect(screen.getByText('Delicious Cake')).toBeInTheDocument()
    expect(screen.getByText('A very tasty cake')).toBeInTheDocument()
    expect(screen.getByText('4.5')).toBeInTheDocument() // Rating
    expect(screen.getByText('75m')).toBeInTheDocument() // Total time (prep 45m + cook 30m)
    expect(screen.getByText('Baker Bob')).toBeInTheDocument()
  })

  it('renders stats correctly', () => {
    render(<RecipeCard recipe={mockRecipe} />)
    
    expect(screen.getByText('10')).toBeInTheDocument() // Likes
    expect(screen.getByText('5')).toBeInTheDocument() // Favorites
    expect(screen.getByText('3')).toBeInTheDocument() // Comments
  })

  it('renders placeholder image if no photos', () => {
    const noPhotoRecipe = { ...mockRecipe, photos: null }
    // We can check if the img tag is absent or check for the placeholder div class
    const { container } = render(<RecipeCard recipe={noPhotoRecipe} />)
    
    const img = container.querySelector('img[alt="Delicious Cake"]')
    expect(img).not.toBeInTheDocument()
    
    // Placeholder div
    const placeholder = container.querySelector('.bg-gradient-to-br')
    expect(placeholder).toBeInTheDocument()
  })
})
