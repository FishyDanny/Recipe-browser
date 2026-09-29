import { render, screen, fireEvent, act } from '@testing-library/react'
import { CookMode } from '../CookMode'

const requestMock = jest.fn().mockResolvedValue({
  release: jest.fn().mockResolvedValue(undefined),
  addEventListener: jest.fn(),
})

Object.defineProperty(navigator, 'wakeLock', {
  value: { request: requestMock },
  writable: true,
})

describe('CookMode', () => {
  const recipe = {
    title: 'Test Recipe',
    ingredients: [{ name: 'Flour', quantity: '100', unit: 'g' }],
    instructions: ['Mix it', 'Bake it at 350°F'],
    measureSystem: 'us' as const,
  }

  beforeEach(() => {
    jest.clearAllMocks()
    localStorage.clear()
  })

  async function open() {
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Cook Mode' }))
    })
  }

  it('opens as a labelled dialog and keeps the screen on', async () => {
    render(<CookMode recipe={recipe} />)
    await open()
    expect(screen.getByRole('dialog', { name: /Cook Mode: Test Recipe/ })).toBeInTheDocument()
    expect(requestMock).toHaveBeenCalledWith('screen')
    expect(await screen.findByText('Your screen will stay on while Cook Mode is open.')).toBeInTheDocument()
  })

  it('closes with Escape', async () => {
    render(<CookMode recipe={recipe} />)
    await open()
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('shows one step at a time and remembers progress', async () => {
    render(<CookMode recipe={recipe} />)
    await open()
    expect(screen.getByText('Step 1 of 2')).toBeInTheDocument()
    expect(screen.getByText('Mix it')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('checkbox', { name: '100 g Flour' }))
    fireEvent.click(screen.getByRole('button', { name: /Next step/ }))
    expect(screen.getByText('Step 2 of 2')).toBeInTheDocument()

    const saved = JSON.parse(localStorage.getItem('cook-progress-Test Recipe') ?? '{}')
    expect(saved).toEqual({ ingredients: [0], step: 1 })
  })

  it('converts the method the Aussie way when chosen', async () => {
    render(<CookMode recipe={recipe} />)
    await open()
    fireEvent.click(screen.getByRole('button', { name: 'Cook it the Aussie way' }))
    fireEvent.click(screen.getByRole('button', { name: 'Go to step 2' }))
    expect(screen.getByText('Bake it at 180°C (160°C fan-forced)')).toBeInTheDocument()
  })
})
