import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';

window.HTMLElement.prototype.scrollIntoView = jest.fn();

jest.mock('../firebase', () => ({
  auth: {
    currentUser: { uid: 'u1', displayName: 'Alice' },
  },
}));
jest.mock('../services/messages', () => ({
  sendMessage: jest.fn(),
  subscribeToMessages: jest.fn(),
}));

import { sendMessage, subscribeToMessages } from '../services/messages';
import ChatBox from './ChatBox';

const mockMessages = [
  { id: 'm1', userId: 'u1', userName: 'Alice', text: 'Hello!', timestamp: null },
  { id: 'm2', userId: 'u2', userName: 'Bob', text: 'Hi there!', timestamp: null },
];

beforeEach(() => {
  jest.clearAllMocks();
  subscribeToMessages.mockImplementation((groupId, cb) => {
    cb(mockMessages);
    return jest.fn();
  });
  sendMessage.mockResolvedValue({ success: true });
});

describe('ChatBox', () => {
  it('renders messages from subscription', () => {
    render(<ChatBox groupId="g1" />);
    expect(screen.getByText('Hello!')).toBeInTheDocument();
    expect(screen.getByText('Hi there!')).toBeInTheDocument();
  });

  it('shows empty state when no messages', () => {
    subscribeToMessages.mockImplementation((groupId, cb) => {
      cb([]);
      return jest.fn();
    });

    render(<ChatBox groupId="g1" />);

    expect(screen.getByText(/No messages yet/i)).toBeInTheDocument();
  });

  it('renders message input and send button', () => {
    render(<ChatBox groupId="g1" />);
    expect(screen.getByPlaceholderText(/type your message/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /send/i })).toBeInTheDocument();
  });

  it('send button is disabled when input is empty', () => {
    render(<ChatBox groupId="g1" />);
    const sendBtn = screen.getByRole('button', { name: /send/i });
    expect(sendBtn).toBeDisabled();
  });

  it('send button is enabled when input has text', () => {
    render(<ChatBox groupId="g1" />);
    const input = screen.getByPlaceholderText(/type your message/i);
    fireEvent.change(input, { target: { value: 'New message' } });
    expect(screen.getByRole('button', { name: /send/i })).not.toBeDisabled();
  });

  it('sends message on form submit and clears input', async () => {
    render(<ChatBox groupId="g1" />);
    const input = screen.getByPlaceholderText(/type your message/i);
    fireEvent.change(input, { target: { value: 'Test message' } });
    fireEvent.submit(input.closest('form'));

    await waitFor(() => {
      expect(sendMessage).toHaveBeenCalledWith('g1', 'u1', 'Alice', 'Test message');
    });
    await waitFor(() => {
      expect(input.value).toBe('');
    });
  });

  it('shows error when sendMessage fails', async () => {
    sendMessage.mockResolvedValue({ success: false, error: 'Network error' });

    render(<ChatBox groupId="g1" />);
    const input = screen.getByPlaceholderText(/type your message/i);
    fireEvent.change(input, { target: { value: 'Test' } });
    fireEvent.submit(input.closest('form'));

    await waitFor(() => {
      expect(screen.getByText(/Failed to send message/i)).toBeInTheDocument();
    });
  });

  it('shows error when subscription fails', () => {
    subscribeToMessages.mockImplementation((groupId, cb, onError) => {
      onError(new Error('Permission denied'));
      return jest.fn();
    });

    render(<ChatBox groupId="g1" />);
    expect(screen.getByText(/Permission denied/i)).toBeInTheDocument();
  });

  it('unsubscribes on unmount', () => {
    const unsub = jest.fn();
    subscribeToMessages.mockImplementation((groupId, cb) => {
      cb([]);
      return unsub;
    });

    const { unmount } = render(<ChatBox groupId="g1" />);
    unmount();
    expect(unsub).toHaveBeenCalled();
  });

  it('shows own message with "You" badge', () => {
    render(<ChatBox groupId="g1" />);
    expect(screen.getByText('You')).toBeInTheDocument();
  });

  it('does not render when groupId is falsy', () => {
    render(<ChatBox groupId={null} />);
    expect(subscribeToMessages).not.toHaveBeenCalled();
  });
});
