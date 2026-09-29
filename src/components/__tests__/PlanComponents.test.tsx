import { render, screen, fireEvent, waitFor, within } from '@testing-library/react'
import { MealPlanner } from '../MealPlanner'
import { ShoppingList } from '../ShoppingList'

interface MockResponse {
  ok: boolean
  status?: number
  json: () => Promise<unknown>
}

const reply = (body: unknown, ok = true, status = 200): MockResponse => ({ ok, status, json: async () => body })

describe('MealPlanner', () => {
  const fetchMock = jest.fn()

  beforeEach(() => {
    jest.clearAllMocks()
    global.fetch = fetchMock as unknown as typeof fetch
  })

  it('shows a saved entry on its own day and asks for the right week', async () => {
    fetchMock.mockResolvedValueOnce(
      reply([
        {
          id: 'e1',
          date: '2026-09-30',
          mealType: 'dinner',
          recipe: { id: 'r1', title: "Nan's Lamb Shanks", slug: 'nans-lamb-shanks', servings: 4 },
        },
      ])
    )
    render(<MealPlanner week="2026-09-28" today="2026-09-30" />)

    const link = await screen.findByRole('link', { name: "Nan's Lamb Shanks" })
    expect(link).toHaveAttribute('href', '/recipes/nans-lamb-shanks')
    expect(fetchMock).toHaveBeenCalledWith('/api/meal-plans?start=2026-09-28&end=2026-10-04')

    const wednesday = link.closest('li') as HTMLElement
    expect(within(wednesday).getByRole('heading', { level: 3 })).toHaveTextContent(/Wed,? 30 Sept?/)
    expect(within(wednesday).getByText('Today')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Remove Nan's Lamb Shanks from Wed,? 30 Sept? dinner/ })).toBeInTheDocument()
  })

  it('adds a recipe through the search dialog and shows a taken slot error', async () => {
    fetchMock
      .mockResolvedValueOnce(reply([]))
      .mockResolvedValueOnce(reply([{ id: 'r2', title: 'Buttermilk Pancakes', slug: 'buttermilk-pancakes' }]))
      .mockResolvedValueOnce(reply({ error: 'That meal already has a recipe. Remove it first.' }, false, 409))
    render(<MealPlanner week="2026-09-28" today="2026-09-30" />)

    await waitFor(() => expect(screen.getAllByRole('button', { name: /^Add a recipe for/ })[0]).toBeEnabled())
    fireEvent.click(screen.getByRole('button', { name: /Add a recipe for Mon,? 28 Sept? breakfast/ }))
    expect(screen.getByRole('dialog')).toBeInTheDocument()

    fireEvent.click(await screen.findByRole('button', { name: 'Buttermilk Pancakes' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('That meal already has a recipe')
    expect(fetchMock).toHaveBeenLastCalledWith(
      '/api/meal-plans',
      expect.objectContaining({ body: JSON.stringify({ date: '2026-09-28', mealType: 'breakfast', recipeId: 'r2' }) })
    )
  })
})

describe('ShoppingList', () => {
  const fetchMock = jest.fn()

  beforeEach(() => {
    jest.clearAllMocks()
    global.fetch = fetchMock as unknown as typeof fetch
  })

  it('groups items by aisle with labelled checkboxes', async () => {
    fetchMock.mockResolvedValueOnce(
      reply({
        items: [
          { id: '1', ingredientName: 'milk', quantity: '1 l', isChecked: false, aisle: 'Dairy and eggs' },
          { id: '2', ingredientName: 'carrot', quantity: '3', isChecked: true, aisle: 'Fruit and veg' },
        ],
      })
    )
    render(<ShoppingList week="2026-09-28" />)

    expect(await screen.findByRole('checkbox', { name: /milk/ })).not.toBeChecked()
    expect(screen.getByRole('checkbox', { name: /carrot/ })).toBeChecked()
    const headings = screen.getAllByRole('heading', { level: 3 }).map((heading) => heading.textContent)
    expect(headings).toEqual(['Fruit and veg', 'Dairy and eggs'])
    expect(screen.getByText('1 of 2 still to buy')).toBeInTheDocument()
  })

  it("adds this week's ingredients and says how many", async () => {
    fetchMock.mockResolvedValueOnce(reply({ items: [] })).mockResolvedValueOnce(
      reply({
        plannedMeals: 3,
        added: 2,
        items: [
          { id: '1', ingredientName: 'carrot', quantity: '3', isChecked: false, aisle: 'Fruit and veg' },
          { id: '2', ingredientName: 'lamb shanks', quantity: '4', isChecked: false, aisle: 'Meat and seafood' },
        ],
      })
    )
    render(<ShoppingList week="2026-09-28" />)
    await screen.findByText(/Your list is empty/)

    fireEvent.click(screen.getByRole('button', { name: "Add this week's ingredients" }))

    expect(await screen.findByText('Added 2 items from 3 planned meals.')).toBeInTheDocument()
    expect(screen.getByRole('checkbox', { name: /lamb shanks/ })).toBeInTheDocument()
    expect(fetchMock).toHaveBeenLastCalledWith(
      '/api/shopping-list/from-plan',
      expect.objectContaining({ body: JSON.stringify({ start: '2026-09-28', end: '2026-10-04' }) })
    )
  })
})
