import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { CommentsSection } from '../CommentsSection';
import { useRouter } from 'next/navigation';
import { useSession } from '@/lib/auth-client';

// Mock mocks
const mockPush = jest.fn();
const mockRefresh = jest.fn();

jest.mock('next/navigation', () => ({
  useRouter: () => ({
    push: mockPush,
    refresh: mockRefresh,
  }),
}));

// We need to type the mock to change its implementation
const mockUseSession = useSession as jest.Mock;

describe('CommentsSection Component', () => {
  const defaultProps = {
    recipeId: '123',
    initialComments: [
      {
        id: 'c1',
        content: 'Great recipe!',
        createdAt: new Date().toISOString(),
        authorId: 'u1',
        author: { name: 'User 1', image: null, ratings: [] },
      },
    ],
    isAuthenticated: true,
    currentUserRating: null,
    currentUserId: 'u1',
  };

  beforeEach(() => {
    jest.clearAllMocks();
    // Default to authenticated
    mockUseSession.mockReturnValue({
      data: { user: { id: 'u1', name: 'User 1' } },
      isPending: false,
    });
  });

  it('renders comments correctly', () => {
    render(<CommentsSection {...defaultProps} />);

    expect(screen.getByText('Great recipe!')).toBeInTheDocument();
    expect(screen.getByText('User 1')).toBeInTheDocument();
  });

  it('submits a new comment when authenticated', async () => {
    // Mock fetch for comment creation
    (global.fetch as jest.Mock).mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        id: 'c2',
        content: 'New comment',
        createdAt: new Date().toISOString(),
        authorId: 'u1',
        author: { name: 'User 1', image: null, ratings: [] },
      }),
    });

    const { container } = render(<CommentsSection {...defaultProps} />);

    // Type in textarea
    const textarea = screen.getByPlaceholderText(
      'Share your thoughts... (Paste images supported)'
    );
    fireEvent.change(textarea, { target: { value: 'New comment' } });

    // Click submit - target by type="submit"
    const submitBtn = container.querySelector('button[type="submit"]');
    if (!submitBtn) throw new Error('Submit button not found');
    fireEvent.click(submitBtn);

    // Assert API call
    expect(global.fetch).toHaveBeenCalledWith(
      '/api/recipes/123/comments',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({
          content: 'New comment',
          rating: null,
          photos: [],
        }),
      })
    );

    // Assert UI update (optimistic or via returned data)
    await waitFor(() => {
      expect(screen.getByText('New comment')).toBeInTheDocument();
    });
  });

  it('redirects to login if unauthenticated user tries to comment', () => {
    render(<CommentsSection {...defaultProps} isAuthenticated={false} />);

    // The placeholder should change
    expect(
      screen.getByPlaceholderText('Log in to comment')
    ).toBeInTheDocument();

    // Try to submit anyway (though UI usually disables/hides)
    const form = screen.getByRole('textbox').closest('form');
    fireEvent.submit(form!);

    expect(mockPush).toHaveBeenCalledWith('/login');
  });

  it('handles optimistic rating updates', async () => {
    // Mock fetch
    (global.fetch as jest.Mock).mockResolvedValueOnce({ ok: true });

    render(<CommentsSection {...defaultProps} />);

    // Click 5 stars
    const starBtn = screen.getByText('5');
    fireEvent.click(starBtn);

    // Assert immediate UI change (optimistic)
    expect(starBtn).toHaveClass('bg-amber-400');

    // Assert API call
    expect(global.fetch).toHaveBeenCalledWith(
      '/api/recipes/123/rating',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({ rating: 5 }),
      })
    );
  });
});
