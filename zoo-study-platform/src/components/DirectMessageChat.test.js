import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';

window.HTMLElement.prototype.scrollIntoView = jest.fn();

jest.mock('../firebase', () => ({
  auth: { currentUser: { uid: 'u1', displayName: 'Alice' } },
}));
jest.mock('firebase/auth', () => ({
  onAuthStateChanged: jest.fn(),
}));
jest.mock('../services/directMessages', () => ({
  sendDirectMessage: jest.fn(),
  subscribeToDirectMessages: jest.fn(),
}));
jest.mock('../services/users', () => ({
  getUserProfile: jest.fn(),
}));

import { onAuthStateChanged } from 'firebase/auth';
import { sendDirectMessage, subscribeToDirectMessages } from '../services/directMessages';
import { getUserProfile } from '../services/users';
import DirectMessageChat from './DirectMessageChat';
import * as firebase from '../firebase';

const bobProfile = { id: 'u2', displayName: 'Bob Smith', email: 'bob@test.com' };
const mockMessages = [
  { id: 'm1', senderId: 'u1', text: 'Hello Bob!', timestamp: null },
  { id: 'm2', senderId: 'u2', text: 'Hi Alice!', timestamp: null },
];

const defaultProps = {
  friendId: 'u2',
  friendName: 'Bob Smith',
  onClose: jest.fn(),
};

beforeEach(() => {
  jest.clearAllMocks();
  firebase.auth.currentUser = { uid: 'u1', displayName: 'Alice' };

  onAuthStateChanged.mockImplementation((auth, cb) => {
    cb(firebase.auth.currentUser);
    return jest.fn();
  });
  subscribeToDirectMessages.mockImplementation((uid, friendId, cb) => {
    cb(mockMessages);
    return jest.fn();
  });
  getUserProfile.mockResolvedValue({ success: true, user: bobProfile });
  sendDirectMessage.mockResolvedValue({ success: true });
});

describe('DirectMessageChat', () => {
  it('renders friend name in header', () => {
    render(<DirectMessageChat {...defaultProps} />);
    expect(screen.getByText('Bob Smith')).toBeInTheDocument();
  });

  it('renders close button', () => {
    render(<DirectMessageChat {...defaultProps} />);
    expect(screen.getByText('✕')).toBeInTheDocument();
  });

  it('calls onClose when close button is clicked', () => {
    const onClose = jest.fn();
    render(<DirectMessageChat {...defaultProps} onClose={onClose} />);
    fireEvent.click(screen.getByText('✕'));
    expect(onClose).toHaveBeenCalled();
  });

  it('renders message input', () => {
    render(<DirectMessageChat {...defaultProps} />);
    expect(screen.getByPlaceholderText(/Type a message/i)).toBeInTheDocument();
  });

  it('renders messages from subscription', () => {
    render(<DirectMessageChat {...defaultProps} />);
    expect(screen.getByText('Hello Bob!')).toBeInTheDocument();
    expect(screen.getByText('Hi Alice!')).toBeInTheDocument();
  });

  it('shows empty state when no messages', () => {
    subscribeToDirectMessages.mockImplementation((uid, friendId, cb) => {
      cb([]);
      return jest.fn();
    });
    render(<DirectMessageChat {...defaultProps} />);
    expect(screen.getByText(/No messages yet/i)).toBeInTheDocument();
  });

  it('send button is disabled when input is empty', () => {
    render(<DirectMessageChat {...defaultProps} />);
    const sendBtn = screen.getByText('📤');
    expect(sendBtn.closest('button')).toBeDisabled();
  });

  it('send button is enabled when input has text', () => {
    render(<DirectMessageChat {...defaultProps} />);
    const input = screen.getByPlaceholderText(/Type a message/i);
    fireEvent.change(input, { target: { value: 'Hello' } });
    expect(screen.getByText('📤').closest('button')).not.toBeDisabled();
  });

  it('calls sendDirectMessage on submit', async () => {
    render(<DirectMessageChat {...defaultProps} />);
    const input = screen.getByPlaceholderText(/Type a message/i);
    fireEvent.change(input, { target: { value: 'Test message' } });
    fireEvent.submit(input.closest('form'));

    await waitFor(() => {
      expect(sendDirectMessage).toHaveBeenCalledWith('u1', 'u2', 'Test message');
    });
  });

  it('clears input after successful send', async () => {
    render(<DirectMessageChat {...defaultProps} />);
    const input = screen.getByPlaceholderText(/Type a message/i);
    fireEvent.change(input, { target: { value: 'Test' } });
    fireEvent.submit(input.closest('form'));

    await waitFor(() => {
      expect(input.value).toBe('');
    });
  });

  it('shows error when send fails', async () => {
    sendDirectMessage.mockResolvedValue({ success: false, error: 'Network error' });
    render(<DirectMessageChat {...defaultProps} />);
    const input = screen.getByPlaceholderText(/Type a message/i);
    fireEvent.change(input, { target: { value: 'Test' } });
    fireEvent.submit(input.closest('form'));

    await waitFor(() => {
      expect(screen.getByText(/Failed to send message/i)).toBeInTheDocument();
    });
  });

  it('shows friend avatar initial in header', () => {
    render(<DirectMessageChat {...defaultProps} />);
    expect(screen.getByText('B')).toBeInTheDocument();
  });

  it('marks own messages with own-message class', () => {
    render(<DirectMessageChat {...defaultProps} />);
    const ownMsg = screen.getByText('Hello Bob!').closest('.message');
    expect(ownMsg).toHaveClass('own-message');
  });

  it('marks other messages with other-message class', () => {
    render(<DirectMessageChat {...defaultProps} />);
    const otherMsg = screen.getByText('Hi Alice!').closest('.message');
    expect(otherMsg).toHaveClass('other-message');
  });

  it('unsubscribes on unmount', () => {
    const unsub = jest.fn();
    subscribeToDirectMessages.mockImplementation((uid, friendId, cb) => {
      cb([]);
      return unsub;
    });
    const { unmount } = render(<DirectMessageChat {...defaultProps} />);
    unmount();
    expect(unsub).toHaveBeenCalled();
  });
});
