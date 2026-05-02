import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';

jest.mock('../firebase', () => ({
  auth: { currentUser: { uid: 'u1', displayName: 'Alice' } },
}));
jest.mock('firebase/auth', () => ({
  onAuthStateChanged: jest.fn(),
}));
jest.mock('../services/directMessages', () => ({
  subscribeToConversations: jest.fn(),
}));
jest.mock('../services/users', () => ({
  getUserProfile: jest.fn(),
}));
jest.mock('../services/friends', () => ({
  subscribeToFriends: jest.fn(),
}));
jest.mock('./DirectMessageChat', () => ({ friendId, friendName, onClose }) => (
  <div data-testid="dm-chat">
    <span>Chatting with {friendName}</span>
    <button onClick={onClose}>Back</button>
  </div>
));

import { onAuthStateChanged } from 'firebase/auth';
import { subscribeToConversations } from '../services/directMessages';
import { getUserProfile } from '../services/users';
import { subscribeToFriends } from '../services/friends';
import DirectMessagesPanel from './DirectMessagesPanel';
import * as firebase from '../firebase';

const bobProfile = { id: 'u2', displayName: 'Bob Smith', email: 'bob@test.com' };

const mockConv = {
  userId: 'u2',
  lastMessage: { senderId: 'u1', text: 'Hello there!', timestamp: null },
  timestamp: null,
};

const mockFriend = { id: 'fr1', friendId: 'u2' };

beforeEach(() => {
  jest.clearAllMocks();
  firebase.auth.currentUser = { uid: 'u1', displayName: 'Alice' };

  onAuthStateChanged.mockImplementation((auth, cb) => {
    cb(firebase.auth.currentUser);
    return jest.fn();
  });
  subscribeToConversations.mockImplementation((uid, cb) => {
    cb([mockConv]);
    return jest.fn();
  });
  subscribeToFriends.mockImplementation((uid, cb) => {
    cb([mockFriend]);
    return jest.fn();
  });
  getUserProfile.mockResolvedValue({ success: true, user: bobProfile });
});

describe('DirectMessagesPanel', () => {
  it('renders Direct Messages heading', async () => {
    render(<DirectMessagesPanel />);
    expect(screen.getByText('Direct Messages')).toBeInTheDocument();
  });

  it('shows conversations list when loaded', async () => {
    render(<DirectMessagesPanel />);
    await waitFor(() => {
      expect(screen.getAllByText('Bob Smith').length).toBeGreaterThan(0);
    });
  });

  it('shows "You: " prefix for own messages', async () => {
    render(<DirectMessagesPanel />);
    await waitFor(() => {
      expect(screen.getByText(/You: Hello there!/i)).toBeInTheDocument();
    });
  });

  it('shows friends quick-access list', async () => {
    render(<DirectMessagesPanel />);
    await waitFor(() => {
      expect(screen.getByText(/Chat with a friend/i)).toBeInTheDocument();
    });
  });

  it('opens DirectMessageChat when conversation is clicked', async () => {
    render(<DirectMessagesPanel />);
    await waitFor(() => screen.getAllByText('Bob Smith'));

    const convButtons = screen.getAllByRole('button');
    fireEvent.click(convButtons[0]);

    await waitFor(() => {
      expect(screen.getByTestId('dm-chat')).toBeInTheDocument();
    });
  });

  it('closes chat and returns to list when Back is clicked', async () => {
    render(<DirectMessagesPanel />);
    await waitFor(() => screen.getAllByText('Bob Smith'));

    const convButtons = screen.getAllByRole('button');
    fireEvent.click(convButtons[0]);

    await waitFor(() => screen.getByTestId('dm-chat'));
    fireEvent.click(screen.getByText('Back'));

    await waitFor(() => {
      expect(screen.queryByTestId('dm-chat')).not.toBeInTheDocument();
    });
  });

  it('shows empty conversations state', async () => {
    subscribeToConversations.mockImplementation((uid, cb) => {
      cb([]);
      return jest.fn();
    });

    render(<DirectMessagesPanel />);
    await waitFor(() => {
      expect(screen.getByText(/No conversations yet/i)).toBeInTheDocument();
    });
  });

  it('shows empty friends state when no friends', async () => {
    subscribeToFriends.mockImplementation((uid, cb) => {
      cb([]);
      return jest.fn();
    });

    render(<DirectMessagesPanel />);
    await waitFor(() => {
      expect(screen.getByText(/No friends yet/i)).toBeInTheDocument();
    });
  });

  it('shows sign in message when user is null', async () => {
    onAuthStateChanged.mockImplementation((auth, cb) => {
      cb(null);
      return jest.fn();
    });
    firebase.auth.currentUser = null;

    render(<DirectMessagesPanel />);
    await waitFor(() => {
      expect(screen.getByText(/Please sign in/i)).toBeInTheDocument();
    });
  });

  it('unsubscribes on unmount', () => {
    const unsub1 = jest.fn();
    const unsub2 = jest.fn();
    const unsubAuth = jest.fn();

    onAuthStateChanged.mockReturnValue(unsubAuth);
    subscribeToConversations.mockImplementation((uid, cb) => { cb([]); return unsub1; });
    subscribeToFriends.mockImplementation((uid, cb) => { cb([]); return unsub2; });

    const { unmount } = render(<DirectMessagesPanel />);
    unmount();

    expect(unsub1).toHaveBeenCalled();
    expect(unsub2).toHaveBeenCalled();
  });
});
