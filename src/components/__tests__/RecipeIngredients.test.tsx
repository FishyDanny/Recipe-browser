import { render, screen, fireEvent, within } from '@testing-library/react'
import { RecipeIngredients } from '../RecipeIngredients'

function listText() {
  return within(screen.getByTestId('ingredient-list'))
    .getAllByRole('listitem')
    .map((item) => item.textContent?.replace(/\s+/g, ' ').trim())
}

describe('RecipeIngredients', () => {
  beforeEach(() => localStorage.clear())

  const metricProps = {
    initialIngredients: [
      { name: 'plain flour', quantity: '500', unit: 'g' },
      { name: 'milk', quantity: '250', unit: 'ml' },
      { name: 'eggs', quantity: '2', unit: 'piece' },
    ],
    baseServings: 4,
  }

  it('lists the ingredients as written', () => {
    render(<RecipeIngredients {...metricProps} />)
    expect(listText()).toEqual(['500 g plain flour', '250 ml milk', '2 eggs'])
  })

  it('scales quantities with the servings stepper and the labelled input', () => {
    render(<RecipeIngredients {...metricProps} />)
    fireEvent.change(screen.getByLabelText('Servings'), { target: { value: '8' } })
    expect(listText()).toEqual(['1000 g plain flour', '500 ml milk', '4 eggs'])

    fireEvent.click(screen.getByRole('button', { name: 'Fewer servings' }))
    expect(screen.getByLabelText('Servings')).toHaveValue(7)
  })

  it('shows an Australian recipe in US cups and ounces on request', () => {
    render(<RecipeIngredients {...metricProps} />)
    fireEvent.click(screen.getByRole('button', { name: 'US cups and ounces' }))
    const text = listText()
    expect(text[0]).toMatch(/^1 lb 2 oz plain flour/)
    expect(text[1]).toMatch(/^1 cup milk/)
    expect(text[1]).toMatch(/was 250 ml milk/)
  })

  it('cooks a US recipe the Aussie way and keeps the original visible', () => {
    render(
      <RecipeIngredients
        initialIngredients={[
          { name: 'all-purpose flour', quantity: '2', unit: 'cup' },
          { name: 'heavy cream', quantity: '1', unit: 'cup' },
        ]}
        baseServings={4}
        source="us"
      />
    )
    expect(listText()[0]).toBe('2 cups all-purpose flour')

    const aussie = screen.getByRole('button', { name: 'Cook it the Aussie way' })
    fireEvent.click(aussie)
    expect(aussie).toHaveAttribute('aria-pressed', 'true')
    const text = listText()
    expect(text[0]).toMatch(/^250 g plain flour/)
    expect(text[0]).toMatch(/was 2 cups all-purpose flour/)
    expect(text[1]).toMatch(/^235 ml thickened cream/)
  })

  it('handles fractions', () => {
    render(<RecipeIngredients initialIngredients={[{ name: 'sugar', quantity: '1/2', unit: 'cup' }]} baseServings={4} />)
    expect(listText()[0]).toBe('1/2 cup sugar')
    fireEvent.change(screen.getByLabelText('Servings'), { target: { value: '8' } })
    expect(listText()[0]).toBe('1 cup sugar')
  })
})
