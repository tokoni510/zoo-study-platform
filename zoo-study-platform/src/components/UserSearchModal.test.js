import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';

jest.mock('../firebase', () => ({
  auth: { currentUser: { uid: 'u1', displayName: 'Alice' } },
}));
jest.mock('../services/users', () => ({
  searchUsers: jest.fn(),
}));
jest.mock('../services/friends', () => ({
  sendFriendRequest: jest.fn(),
  areFriends: jest.fn(),
}));

import { searchUsers } from '../services/users';
import { sendFriendRequest, areFriends } from '../services/friends';
import UserSearchModal from './UserSearchModal';

const mockUsers = [
  { id: 'u2', displayName: 'Bob Smith', email: 'bob@test.com' },
  { id: 'u3', displayName: 'Carol Jones', email: 'carol@test.com' },
];

beforeEach(() => {
  jest.clearAllMocks();
  searchUsers.mockResolvedValue({ success: true, users: mockUsers });
  areFriends.mockResolvedValue(false);
  sendFriendRequest.mockResolvedValue({ success: true });
});

describe('UserSearchModal', () => {
  it('renders nothing when isOpen is false', () => {
    const { container } = render(
      <UserSearchModal isOpen={false} onClose={jest.fn()} />
    );
    expect(container).toBeEmptyDOMElement();
  });

  it('renders modal when isOpen is true', () => {
    render(<UserSearchModal isOpen={true} onClose={jest.fn()} />);
    expect(screen.getByText('Find Friends')).toBeInTheDocument();
  });

  it('renders search input', () => {
    render(<UserSearchModal isOpen={true} onClose={jest.fn()} />);
    expect(screen.getByPlaceholderText(/search by name/i)).toBeInTheDocument();
  });

  it('shows prompt to start typing when search is empty', () => {
    render(<UserSearchModal isOpen={true} onClose={jest.fn()} />);
    expect(screen.getByText(/start typing/i)).toBeInTheDocument();
  });

  it('calls onClose when close button is clicked', () => {
    const onClose = jest.fn();
    render(<UserSearchModal isOpen={true} onClose={onClose} />);
    fireEvent.click(screen.getByText('✕'));
    expect(onClose).toHaveBeenCalled();
  });

  it('calls onClose when overlay is clicked', () => {
    const onClose = jest.fn();
    render(<UserSearchModal isOpen={true} onClose={onClose} />);
    fireEvent.click(screen.getByText('Find Friends').closest('.modal-overlay'));
    expect(onClose).toHaveBeenCalled();
  });

  it('searches and displays results', async () => {
    render(<UserSearchModal isOpen={true} onClose={jest.fn()} />);
    fireEvent.change(screen.getByPlaceholderText(/search by name/i), {
      target: { value: 'Bob' },
    });

    await waitFor(() => {
      expect(screen.getByText('Bob Smith')).toBeInTheDocument();
    });
    expect(screen.getByText('Carol Jones')).toBeInTheDocument();
  });

  it('filters out current user from results', async () => {
    searchUsers.mockResolvedValue({
      success: true,
      users: [{ id: 'u1', displayName: 'Alice', email: 'alice@test.com' }, ...mockUsers],
    });

    render(<UserSearchModal isOpen={true} onClose={jest.fn()} />);
    fireEvent.change(screen.getByPlaceholderText(/search by name/i), {
      target: { value: 'Ali' },
    });

    await waitFor(() => screen.getByText('Bob Smith'));
    expect(screen.queryByText('Alice')).not.toBeInTheDocument();
  });

  it('shows "No users found" when search returns empty', async () => {
    searchUsers.mockResolvedValue({ success: true, users: [] });

    render(<UserSearchModal isOpen={true} onClose={jest.fn()} />);
    fireEvent.change(screen.getByPlaceholderText(/search by name/i), {
      target: { value: 'xyz' },
    });

    await waitFor(() => {
      expect(screen.getByText(/no users found/i)).toBeInTheDocument();
    });
  });

  it('shows error when search fails', async () => {
    searchUsers.mockResolvedValue({ success: false, error: 'Search failed' });

    render(<UserSearchModal isOpen={true} onClose={jest.fn()} />);
    fireEvent.change(screen.getByPlaceholderText(/search by name/i), {
      target: { value: 'test' },
    });

    await waitFor(() => {
      expect(screen.getByText('Search failed')).toBeInTheDocument();
    });
  });

  it('sends friend request when Add button clicked', async () => {
    render(<UserSearchModal isOpen={true} onClose={jest.fn()} />);
    fireEvent.change(screen.getByPlaceholderText(/search by name/i), {
      target: { value: 'Bob' },
    });

    await waitFor(() => screen.getByText('Bob Smith'));
    const addButtons = screen.getAllByRole('button', { name: /add/i });
    fireEvent.click(addButtons[0]);

    await waitFor(() => {
      expect(sendFriendRequest).toHaveBeenCalledWith('u1', 'u2');
    });
    await waitFor(() => {
      expect(screen.getByText(/Friend request sent/i)).toBeInTheDocument();
    });
  });

  it('shows Pending after sending request', async () => {
    render(<UserSearchModal isOpen={true} onClose={jest.fn()} />);
    fireEvent.change(screen.getByPlaceholderText(/search by name/i), {
      target: { value: 'Bob' },
    });

    await waitFor(() => screen.getByText('Bob Smith'));
    const addButtons = screen.getAllByRole('button', { name: /add/i });
    fireEvent.click(addButtons[0]);

    await waitFor(() => {
      expect(screen.getByText(/pending/i)).toBeInTheDocument();
    });
  });

  it('marks existing friends as Friends', async () => {
    areFriends.mockResolvedValue(true);

    render(<UserSearchModal isOpen={true} onClose={jest.fn()} />);
    fireEvent.change(screen.getByPlaceholderText(/search by name/i), {
      target: { value: 'Bob' },
    });

    await waitFor(() => {
      expect(screen.getAllByText(/friends/i).length).toBeGreaterThan(0);
    });
  });

  it('shows error when sendFriendRequest fails', async () => {
    sendFriendRequest.mockResolvedValue({ success: false, error: 'Already friends' });

    render(<UserSearchModal isOpen={true} onClose={jest.fn()} />);
    fireEvent.change(screen.getByPlaceholderText(/search by name/i), {
      target: { value: 'Bob' },
    });

    await waitFor(() => screen.getByText('Bob Smith'));
    fireEvent.click(screen.getAllByRole('button', { name: /add/i })[0]);

    await waitFor(() => {
      expect(screen.getByText('Already friends')).toBeInTheDocument();
    });
  });

  it('clears search results when input is cleared', async () => {
    render(<UserSearchModal isOpen={true} onClose={jest.fn()} />);
    const input = screen.getByPlaceholderText(/search by name/i);

    fireEvent.change(input, { target: { value: 'Bob' } });
    await waitFor(() => screen.getByText('Bob Smith'));

    fireEvent.change(input, { target: { value: '' } });
    await waitFor(() => {
      expect(screen.queryByText('Bob Smith')).not.toBeInTheDocument();
    });
  });
});
