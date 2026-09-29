import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { AccountDataSection } from '../AccountDataSection'

const mockReplace = jest.fn()
const mockRefresh = jest.fn()

jest.mock('next/navigation', () => ({
  useRouter: () => ({ replace: mockReplace, refresh: mockRefresh, push: jest.fn() }),
}))

describe('AccountDataSection', () => {
  const fetchMock = jest.fn()

  beforeEach(() => {
    jest.clearAllMocks()
    global.fetch = fetchMock as unknown as typeof fetch
  })

  it('links to the data download', () => {
    render(<AccountDataSection />)
    expect(screen.getByRole('link', { name: /download my data/i })).toHaveAttribute('href', '/api/account/export')
  })

  it('asks for the password and deletes the account', async () => {
    fetchMock.mockResolvedValue({ ok: true, json: async () => ({ deleted: true }) })
    render(<AccountDataSection />)

    fireEvent.click(screen.getByRole('button', { name: 'Delete my account' }))
    const dialog = screen.getByRole('dialog', { name: 'Delete your account?' })
    expect(dialog).toBeInTheDocument()

    const submit = screen.getAllByRole('button', { name: 'Delete my account' }).at(-1) as HTMLButtonElement
    expect(submit).toBeDisabled()

    fireEvent.change(screen.getByLabelText('Your password'), { target: { value: 'kitchen' } })
    fireEvent.click(submit)

    await waitFor(() => expect(mockReplace).toHaveBeenCalledWith('/account-deleted'))
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/account/delete',
      expect.objectContaining({ method: 'POST', body: JSON.stringify({ password: 'kitchen' }) })
    )
    expect(mockRefresh).toHaveBeenCalled()
  })

  it('shows the server error and stays put when the password is wrong', async () => {
    fetchMock.mockResolvedValue({ ok: false, json: async () => ({ error: "That password isn't right." }) })
    render(<AccountDataSection />)

    fireEvent.click(screen.getByRole('button', { name: 'Delete my account' }))
    fireEvent.change(screen.getByLabelText('Your password'), { target: { value: 'wrong' } })
    fireEvent.click(screen.getAllByRole('button', { name: 'Delete my account' }).at(-1) as HTMLButtonElement)

    expect(await screen.findByRole('alert')).toHaveTextContent("That password isn't right.")
    expect(mockReplace).not.toHaveBeenCalled()
  })
})
