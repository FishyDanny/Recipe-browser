import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { ProfileHeader } from '../ProfileHeader'
import type { ProfileHeaderUser } from '@/lib/server/profile'

const mockPush = jest.fn()

jest.mock('next/navigation', () => ({
  useRouter: () => ({ push: mockPush, refresh: jest.fn() }),
  usePathname: () => '/user/pearl',
}))

jest.mock('../EditProfileModal', () => ({
  EditProfileModal: () => null,
}))

const pearl: ProfileHeaderUser = {
  id: 'pearl',
  name: 'Nan Pearl',
  image: null,
  bio: null,
  isPublicSaved: true,
  xp: 0,
  _count: { recipes: 4, followers: 2, following: 1 },
}

describe('ProfileHeader follow button', () => {
  const fetchMock = jest.fn()

  beforeEach(() => {
    jest.clearAllMocks()
    global.fetch = fetchMock as unknown as typeof fetch
  })

  it('sends the wanted state and shows the follower count from the server', async () => {
    fetchMock.mockResolvedValue({ ok: true, json: async () => ({ following: true, followers: 3 }) })
    render(<ProfileHeader user={pearl} isCurrentUser={false} isFollowing={false} />)

    fireEvent.click(screen.getByRole('button', { name: 'Follow' }))

    await waitFor(() => expect(screen.getByRole('button', { name: 'Unfollow' })).toBeInTheDocument())
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/user/pearl/follow',
      expect.objectContaining({ method: 'POST', body: JSON.stringify({ following: true }) })
    )
    expect(screen.getByText('3')).toBeInTheDocument()
  })

  it('asks to unfollow when already following, and shows an error if it fails', async () => {
    fetchMock.mockResolvedValue({ ok: false, status: 500, json: async () => ({}) })
    render(<ProfileHeader user={pearl} isCurrentUser={false} isFollowing />)

    fireEvent.click(screen.getByRole('button', { name: 'Unfollow' }))

    expect(await screen.findByRole('alert')).toHaveTextContent("Couldn't unfollow")
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/user/pearl/follow',
      expect.objectContaining({ body: JSON.stringify({ following: false }) })
    )
    expect(screen.getByRole('button', { name: 'Unfollow' })).toBeInTheDocument()
  })

  it('sends an anonymous visitor to log in', () => {
    render(<ProfileHeader user={pearl} isCurrentUser={false} isAuthenticated={false} />)
    fireEvent.click(screen.getByRole('button', { name: 'Follow' }))
    expect(mockPush).toHaveBeenCalledWith('/login?callbackUrl=%2Fuser%2Fpearl')
    expect(fetchMock).not.toHaveBeenCalled()
  })
})
