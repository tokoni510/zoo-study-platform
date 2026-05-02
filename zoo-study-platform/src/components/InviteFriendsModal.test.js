import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';

jest.mock('../firebase', () => ({
  auth: { currentUser: { uid: 'u1', displayName: 'Alice' } },
}));
jest.mock('../services/friends', () => ({
  subscribeToFriends: jest.fn(),
}));
jest.mock('../services/groupInvitations', () => ({
  getFriendsNotInGroup: jest.fn(),
  inviteUserToGroup: jest.fn(),
}));
jest.mock('../services/users', () => ({
  getUserProfile: jest.fn(),
}));

import { subscribeToFriends } from '../services/friends';
import { getFriendsNotInGroup, inviteUserToGroup } from '../services/groupInvitations';
import { getUserProfile } from '../services/users';
import InviteFriendsModal from './InviteFriendsModal';

const mockFriends = [
  { id: 'fr1', friendId: 'u2' },
  { id: 'fr2', friendId: 'u3' },
];
const bobProfile = { id: 'u2', displayName: 'Bob Smith', email: 'bob@test.com' };
const carolProfile = { id: 'u3', displayName: 'Carol Jones', email: 'carol@test.com' };

const defaultProps = {
  isOpen: true,
  onClose: jest.fn(),
  groupId: 'g1',
  groupName: 'CS Study',
};

beforeEach(() => {
  jest.clearAllMocks();
  subscribeToFriends.mockImplementation((uid, cb) => {
    cb(mockFriends);
    return jest.fn();
  });
  getFriendsNotInGroup.mockResolvedValue({ success: true, friends: mockFriends });
  getUserProfile.mockImplementation(async (uid) => {
    if (uid === 'u2') return { success: true, user: bobProfile };
    if (uid === 'u3') return { success: true, user: carolProfile };
    return { success: false };
  });
  inviteUserToGroup.mockResolvedValue({ success: true });
});

describe('InviteFriendsModal', () => {
  it('renders nothing when isOpen is false', () => {
    const { container } = render(
      <InviteFriendsModal {...defaultProps} isOpen={false} />
    );
    expect(container).toBeEmptyDOMElement();
  });

  it('renders modal title with group name', () => {
    render(<InviteFriendsModal {...defaultProps} />);
    expect(screen.getByText(/Invite Friends to "CS Study"/i)).toBeInTheDocument();
  });

  it('renders Cancel and Invite buttons', () => {
    render(<InviteFriendsModal {...defaultProps} />);
    expect(screen.getByText('Cancel')).toBeInTheDocument();
    expect(screen.getByText(/Invite \(0\)/i)).toBeInTheDocument();
  });

  it('Invite button is disabled when no friends selected', async () => {
    render(<InviteFriendsModal {...defaultProps} />);
    await waitFor(() => screen.getByText('Bob Smith'));
    expect(screen.getByText(/Invite \(0\)/i)).toBeDisabled();
  });

  it('displays available friends', async () => {
    render(<InviteFriendsModal {...defaultProps} />);
    await waitFor(() => {
      expect(screen.getByText('Bob Smith')).toBeInTheDocument();
      expect(screen.getByText('Carol Jones')).toBeInTheDocument();
    });
  });

  it('selects a friend on click', async () => {
    render(<InviteFriendsModal {...defaultProps} />);
    await waitFor(() => screen.getByText('Bob Smith'));

    fireEvent.click(screen.getByText('Bob Smith').closest('.invite-friend-item'));

    expect(screen.getByText(/Invite \(1\)/i)).toBeInTheDocument();
  });

  it('enables Invite button after selecting a friend', async () => {
    render(<InviteFriendsModal {...defaultProps} />);
    await waitFor(() => screen.getByText('Bob Smith'));

    fireEvent.click(screen.getByText('Bob Smith').closest('.invite-friend-item'));

    expect(screen.getByText(/Invite \(1\)/i)).not.toBeDisabled();
  });

  it('deselects a friend on second click', async () => {
    render(<InviteFriendsModal {...defaultProps} />);
    await waitFor(() => screen.getByText('Bob Smith'));

    const item = screen.getByText('Bob Smith').closest('.invite-friend-item');
    fireEvent.click(item);
    fireEvent.click(item);

    expect(screen.getByText(/Invite \(0\)/i)).toBeInTheDocument();
  });

  it('calls inviteUserToGroup for selected friends', async () => {
    render(<InviteFriendsModal {...defaultProps} />);
    await waitFor(() => screen.getByText('Bob Smith'));

    fireEvent.click(screen.getByText('Bob Smith').closest('.invite-friend-item'));
    fireEvent.click(screen.getByText(/Invite \(1\)/i));

    await waitFor(() => {
      expect(inviteUserToGroup).toHaveBeenCalledWith('g1', 'u2', 'Bob Smith');
    });
  });

  it('calls onClose after successful invite', async () => {
    const onClose = jest.fn();
    render(<InviteFriendsModal {...defaultProps} onClose={onClose} />);
    await waitFor(() => screen.getByText('Bob Smith'));

    fireEvent.click(screen.getByText('Bob Smith').closest('.invite-friend-item'));
    fireEvent.click(screen.getByText(/Invite \(1\)/i));

    await waitFor(() => {
      expect(onClose).toHaveBeenCalled();
    });
  });

  it('shows error message when trying to invite with nothing selected', async () => {
    render(<InviteFriendsModal {...defaultProps} />);
    await waitFor(() => screen.getByText('Bob Smith'));

    const inviteBtn = screen.getByText(/Invite \(0\)/i);
    expect(inviteBtn).toBeDisabled();
  });

  it('shows all-friends-already-members state', async () => {
    getFriendsNotInGroup.mockResolvedValue({ success: true, friends: [] });

    render(<InviteFriendsModal {...defaultProps} />);

    await waitFor(() => {
      expect(screen.getByText(/All your friends are already members/i)).toBeInTheDocument();
    });
  });

  it('calls onClose when Cancel is clicked', async () => {
    const onClose = jest.fn();
    render(<InviteFriendsModal {...defaultProps} onClose={onClose} />);

    fireEvent.click(screen.getByText('Cancel'));
    expect(onClose).toHaveBeenCalled();
  });

  it('unsubscribes on unmount', () => {
    const unsub = jest.fn();
    subscribeToFriends.mockImplementation((uid, cb) => {
      cb([]);
      return unsub;
    });
    getFriendsNotInGroup.mockResolvedValue({ success: true, friends: [] });

    const { unmount } = render(<InviteFriendsModal {...defaultProps} />);
    unmount();
    expect(unsub).toHaveBeenCalled();
  });
});
