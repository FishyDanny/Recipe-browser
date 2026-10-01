import { render, screen } from '@testing-library/react'
import EarlyAccessPage, { metadata } from '../page'
import { MealPlanCard } from '@/components/MealPlanCard'
import { Footer } from '@/components/Footer'

/** Wording that would read as a price, a plan to buy or a way to pay. */
const PAYMENT_WORDING = [
  /A\$/,
  /\$\d/,
  /checkout/i,
  /upgrade/i,
  /subscribe/i,
  /\bpro\b/i,
  /planned pricing/i,
  /family plan/i,
  /register interest/i,
  /a month|a year|per month|per year/i,
  /\bGST\b/,
]

function expectNoPaymentWording(text: string) {
  for (const pattern of PAYMENT_WORDING) {
    expect(text).not.toMatch(pattern)
  }
}

describe('early access page', () => {
  it('says plainly that RecipeBrowser is a free early access build', () => {
    render(<EarlyAccessPage />)
    expect(screen.getByRole('heading', { level: 1, name: 'RecipeBrowser is a free early access build.' })).toBeInTheDocument()
    expect(screen.getByText(/no billing set up, so there's nothing to pay and no card to enter/)).toBeInTheDocument()
    expect(screen.getByText(/Every feature is included/)).toBeInTheDocument()
    expect(screen.getByText(/things may change/)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Send feedback by email/ })).toHaveAttribute(
      'href',
      expect.stringMatching(/^mailto:hello\.campsitestudio@gmail\.com/)
    )
  })

  it('has no price, plan tier, checkout or upgrade wording', () => {
    const { container } = render(<EarlyAccessPage />)
    expectNoPaymentWording(container.textContent ?? '')
    expect(container.querySelector('table')).toBeNull()
    expectNoPaymentWording(`${String(metadata.title)} ${String(metadata.description)}`)
  })

  it('lists the meal plan and shopping list as included, and keeps the honest limits', () => {
    render(<EarlyAccessPage />)
    expect(screen.getByText('Weekly meal plan.')).toBeInTheDocument()
    expect(screen.getByText('One shopping list for the week.')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Still being built' })).toBeInTheDocument()
    expect(screen.getByText(/every recipe is public/)).toBeInTheDocument()
    expect(screen.getByText(/conversions are kitchen estimates/)).toBeInTheDocument()
  })
})

describe('profile meal plan card', () => {
  it('offers the meal plan to a free cook with no plan limit or upgrade prompt', () => {
    const { container } = render(<MealPlanCard plan="free" />)
    expect(screen.getByRole('link', { name: 'Plan this week' })).toHaveAttribute('href', '/plan')
    expectNoPaymentWording(container.textContent ?? '')
    expect(container.textContent).not.toMatch(/\d+ of \d+/)
  })
})

describe('footer', () => {
  it('links to the early access page instead of pricing', () => {
    render(<Footer />)
    expect(screen.getByRole('link', { name: 'Early access' })).toHaveAttribute('href', '/pricing')
    expect(screen.queryByRole('link', { name: /pricing/i })).toBeNull()
  })
})
