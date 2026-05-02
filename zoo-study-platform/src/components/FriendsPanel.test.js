import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';

jest.mock('../firebase', () => ({
  auth: { currentUser: { uid: 'u1', displayName: 'Alice' } },
}));
jest.mock('../services/friends', () => ({
  subscribeToPendingRequests: jest.fn(),
  subscribeToFriends: jest.fn(),
  acceptFriendRequest: jest.fn(),
  declineFriendRequest: jest.fn(),
  removeFriend: jest.fn(),
}));
jest.mock('../services/users', () => ({
  getUserProfile: jest.fn(),
}));
jest.mock('./UserSearchModal', () => () => null);

import {
  subscribeToPendingRequests,
  subscribeToFriends,
  acceptFriendRequest,
  declineFriendRequest,
  removeFriend,
} from '../services/friends';
import { getUserProfile } from '../services/users';
import FriendsPanel from './FriendsPanel';

const mockFriend = { id: 'fr1', friendId: 'u2', fromUserId: 'u1', toUserId: 'u2', status: 'accepted' };
const mockRequest = { id: 'fr2', fromUserId: 'u3', toUserId: 'u1', status: 'pending' };
const bobProfile = { id: 'u2', displayName: 'Bob Smith', email: 'bob@test.com' };
const carolProfile = { id: 'u3', displayName: 'Carol Jones', email: 'carol@test.com' };

beforeEach(() => {
  jest.clearAllMocks();

  subscribeToFriends.mockImplementation((uid, cb) => {
    cb([mockFriend]);
    return jest.fn();
  });
  subscribeToPendingRequests.mockImplementation((uid, cb) => {
    cb([mockRequest]);
    return jest.fn();
  });
  getUserProfile.mockImplementation(async (uid) => {
    if (uid === 'u2') return { success: true, user: bobProfile };
    if (uid === 'u3') return { success: true, user: carolProfile };
    return { success: false, error: 'Not found' };
  });
  acceptFriendRequest.mockResolvedValue({ success: true });
  declineFriendRequest.mockResolvedValue({ success: true });
  removeFriend.mockResolvedValue({ success: true });
});

describe('FriendsPanel', () => {
  it('renders the Friends heading', async () => {
    render(<FriendsPanel />);
    expect(screen.getByText('Friends')).toBeInTheDocument();
  });

  it('renders Add Friend button', () => {
    render(<FriendsPanel />);
    expect(screen.getByText(/Add Friend/i)).toBeInTheDocument();
  });

  it('renders Friends and Requests tabs', () => {
    render(<FriendsPanel />);
    expect(screen.getByText(/Friends \(/i)).toBeInTheDocument();
    expect(screen.getByText(/Requests \(/i)).toBeInTheDocument();
  });

  it('shows friends count in tab', async () => {
    render(<FriendsPanel />);
    await waitFor(() => {
      expect(screen.getByText('👥 Friends (1)')).toBeInTheDocument();
    });
  });

  it('shows requests count in tab', async () => {
    render(<FriendsPanel />);
    await waitFor(() => {
      expect(screen.getByText('📬 Requests (1)')).toBeInTheDocument();
    });
  });

  it('displays friend name after loading', async () => {
    render(<FriendsPanel />);
    await waitFor(() => {
      expect(screen.getByText('Bob Smith')).toBeInTheDocument();
    });
  });

  it('shows remove button for each friend', async () => {
    render(<FriendsPanel />);
    await waitFor(() => screen.getByText('Bob Smith'));
    expect(screen.getAllByText('✕').length).toBeGreaterThan(0);
  });

  it('first remove click shows confirmation message', async () => {
    render(<FriendsPanel />);
    await waitFor(() => screen.getByText('Bob Smith'));

    const removeBtn = screen.getAllByText('✕')[0];
    fireEvent.click(removeBtn);

    await waitFor(() => {
      expect(screen.getByText(/Click remove again/i)).toBeInTheDocument();
    });
  });

  it('second remove click actually removes the friend', async () => {
    render(<FriendsPanel />);
    await waitFor(() => screen.getByText('Bob Smith'));

    const removeBtn = screen.getAllByText('✕')[0];
    fireEvent.click(removeBtn);
    fireEvent.click(removeBtn);

    await waitFor(() => {
      expect(removeFriend).toHaveBeenCalledWith('u1', 'u2');
    });
  });

  it('switches to Requests tab when clicked', async () => {
    render(<FriendsPanel />);
    await waitFor(() => screen.getByText('📬 Requests (1)'));

    fireEvent.click(screen.getByText('📬 Requests (1)'));

    await waitFor(() => {
      expect(screen.getByText('Carol Jones')).toBeInTheDocument();
    });
  });

  it('accepts friend request', async () => {
    render(<FriendsPanel />);
    await waitFor(() => screen.getByText('📬 Requests (1)'));
    fireEvent.click(screen.getByText('📬 Requests (1)'));

    await waitFor(() => screen.getByText('Carol Jones'));
    fireEvent.click(screen.getByText('✓'));

    await waitFor(() => {
      expect(acceptFriendRequest).toHaveBeenCalledWith('fr2');
    });
    await waitFor(() => {
      expect(screen.getByText(/accepted/i)).toBeInTheDocument();
    });
  });

  it('declines friend request', async () => {
    render(<FriendsPanel />);
    await waitFor(() => screen.getByText('📬 Requests (1)'));
    fireEvent.click(screen.getByText('📬 Requests (1)'));

    await waitFor(() => screen.getByText('Carol Jones'));
    const declineBtns = screen.getAllByText('✕');
    fireEvent.click(declineBtns[declineBtns.length - 1]);

    await waitFor(() => {
      expect(declineFriendRequest).toHaveBeenCalledWith('fr2');
    });
  });

  it('shows empty state when no friends', async () => {
    subscribeToFriends.mockImplementation((uid, cb) => {
      cb([]);
      return jest.fn();
    });

    render(<FriendsPanel />);

    await waitFor(() => {
      expect(screen.getByText(/No friends yet/i)).toBeInTheDocument();
    });
  });

  it('shows empty state on requests tab with no requests', async () => {
    subscribeToPendingRequests.mockImplementation((uid, cb) => {
      cb([]);
      return jest.fn();
    });

    render(<FriendsPanel />);
    fireEvent.click(screen.getByText('📬 Requests (0)'));

    await waitFor(() => {
      expect(screen.getByText(/No pending requests/i)).toBeInTheDocument();
    });
  });

  it('unsubscribes on unmount', () => {
    const unsub1 = jest.fn();
    const unsub2 = jest.fn();
    subscribeToFriends.mockImplementation((uid, cb) => { cb([]); return unsub1; });
    subscribeToPendingRequests.mockImplementation((uid, cb) => { cb([]); return unsub2; });

    const { unmount } = render(<FriendsPanel />);
    unmount();

    expect(unsub1).toHaveBeenCalled();
    expect(unsub2).toHaveBeenCalled();
  });
});
