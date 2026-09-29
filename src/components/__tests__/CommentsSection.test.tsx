import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { CommentsSection } from '../CommentsSection';

const mockPush = jest.fn();
const mockRefresh = jest.fn();

jest.mock('next/navigation', () => ({
  useRouter: () => ({ push: mockPush, refresh: mockRefresh }),
  usePathname: () => '/recipes/test-recipe',
}));

describe('CommentsSection', () => {
  const defaultProps = {
    recipeId: '123',
    initialComments: [
      {
        id: 'c1',
        content: 'Great recipe!',
        createdAt: '2026-09-20T10:00:00.000Z',
        authorId: 'u1',
        author: { name: 'Kate Mercer', image: null, ratings: [{ value: 5 }] },
      },
    ],
    isAuthenticated: true,
    currentUserRating: null,
    currentUserId: 'u1',
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders comments with initials instead of a photo, and the rating badge', () => {
    const { container } = render(<CommentsSection {...defaultProps} />);
    expect(screen.getByText('Great recipe!')).toBeInTheDocument();
    expect(screen.getByText('Kate Mercer')).toBeInTheDocument();
    expect(screen.getByText('KM')).toBeInTheDocument();
    expect(screen.getByText('5/5')).toBeInTheDocument();
    expect(container.querySelector('img')).not.toBeInTheDocument();
  });

  it('submits a new comment from the labelled field', async () => {
    (global.fetch as jest.Mock).mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        id: 'c2',
        content: 'New comment',
        createdAt: '2026-09-21T10:00:00.000Z',
        authorId: 'u1',
        author: { name: 'Kate Mercer', image: null, ratings: [] },
      }),
    });

    render(<CommentsSection {...defaultProps} />);
    fireEvent.change(screen.getByLabelText('Add a comment'), { target: { value: 'New comment' } });
    fireEvent.click(screen.getByRole('button', { name: 'Post comment' }));

    expect(global.fetch).toHaveBeenCalledWith(
      '/api/recipes/123/comments',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({ content: 'New comment', rating: null, photos: [] }),
      })
    );
    await waitFor(() => expect(screen.getByText('New comment')).toBeInTheDocument());
  });

  it('shows the server error when a comment is rejected', async () => {
    (global.fetch as jest.Mock).mockResolvedValueOnce({
      ok: false,
      json: async () => ({ error: 'Please reword your comment.' }),
    });
    render(<CommentsSection {...defaultProps} />);
    fireEvent.change(screen.getByLabelText('Add a comment'), { target: { value: 'Something rude' } });
    fireEvent.click(screen.getByRole('button', { name: 'Post comment' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Please reword your comment.');
  });

  it('asks signed-out visitors to log in and sends them back afterwards', () => {
    render(<CommentsSection {...defaultProps} isAuthenticated={false} />);
    expect(screen.queryByLabelText('Add a comment')).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Log in' })).toHaveAttribute(
      'href',
      '/login?callbackUrl=%2Frecipes%2Ftest-recipe'
    );

    fireEvent.click(screen.getByRole('button', { name: '4 out of 5' }));
    expect(mockPush).toHaveBeenCalledWith('/login?callbackUrl=%2Frecipes%2Ftest-recipe');
  });

  it('saves a rating optimistically and confirms it', async () => {
    (global.fetch as jest.Mock).mockResolvedValueOnce({ ok: true, json: async () => ({ success: true }) });
    render(<CommentsSection {...defaultProps} />);

    const fifthStar = screen.getByRole('button', { name: '5 out of 5' });
    fireEvent.click(fifthStar);

    expect(screen.getByRole('button', { name: /5 out of 5, selected/ })).toHaveAttribute('aria-pressed', 'true');
    expect(global.fetch).toHaveBeenCalledWith(
      '/api/recipes/123/rating',
      expect.objectContaining({ method: 'POST', body: JSON.stringify({ rating: 5 }) })
    );
    expect(await screen.findByText('Saved: 5 out of 5')).toBeInTheDocument();
  });
});
