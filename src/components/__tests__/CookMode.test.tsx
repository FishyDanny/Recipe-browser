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

  describe('timers', () => {
    const timed = {
      title: 'Timed Recipe',
      ingredients: [{ name: 'Rice', quantity: '1', unit: 'cup' }],
      instructions: ['Simmer for 2 minutes, then rest 1-2 mins.', 'Fluff with a fork.'],
      measureSystem: 'metric' as const,
    }

    beforeEach(() => {
      jest.useFakeTimers()
    })

    afterEach(() => {
      jest.useRealTimers()
    })

    it('offers a timer for each time in the step, and none when there is no time', async () => {
      render(<CookMode recipe={timed} />)
      await open()
      expect(screen.getAllByRole('button', { name: /^Start a .* timer$/ }).map((button) => button.textContent)).toEqual([
        'Start a 2 min timer',
      ])
      fireEvent.click(screen.getByRole('button', { name: /Next step/ }))
      expect(screen.queryByRole('button', { name: /^Start a/ })).not.toBeInTheDocument()
    })

    it('counts down across steps, pauses, resumes and announces when it finishes', async () => {
      render(<CookMode recipe={timed} />)
      await open()

      fireEvent.click(screen.getByRole('button', { name: 'Start a 2 min timer' }))
      expect(screen.getByRole('button', { name: '2 min timer running' })).toBeDisabled()
      expect(screen.getByLabelText('2 min timer for step 1: 2:00 left')).toBeInTheDocument()

      // Moving to the next step keeps the timer.
      fireEvent.click(screen.getByRole('button', { name: /Next step/ }))
      act(() => {
        jest.advanceTimersByTime(30_000)
      })
      expect(screen.getByLabelText('2 min timer for step 1: 1:30 left')).toBeInTheDocument()

      fireEvent.click(screen.getByRole('button', { name: 'Pause the 2 min timer for step 1' }))
      act(() => {
        jest.advanceTimersByTime(60_000)
      })
      expect(screen.getByLabelText('2 min timer for step 1: 1:30 left')).toBeInTheDocument()
      expect(screen.getByText('Paused')).toBeInTheDocument()

      fireEvent.click(screen.getByRole('button', { name: 'Resume the 2 min timer for step 1' }))
      act(() => {
        jest.advanceTimersByTime(91_000)
      })
      expect(screen.getByText("Time's up")).toBeInTheDocument()
      expect(screen.getByText(/Time's up: the 2 min timer for step 1 has finished\./)).toBeInTheDocument()

      fireEvent.click(screen.getByRole('button', { name: 'Clear the 2 min timer for step 1' }))
      expect(screen.queryByText("Time's up")).not.toBeInTheDocument()
    })
  })
})
