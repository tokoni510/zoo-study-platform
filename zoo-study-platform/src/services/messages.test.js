jest.mock('../firebase', () => ({ db: {} }));
jest.mock('firebase/firestore', () => ({
  collection: jest.fn(),
  addDoc: jest.fn(),
  query: jest.fn(),
  where: jest.fn(),
  onSnapshot: jest.fn(),
  serverTimestamp: jest.fn(() => 'TS'),
}));
jest.mock('../utils/firebaseError', () => ({
  getFriendlyError: jest.fn((e) => e.message),
}));
jest.mock('../utils/retry', () => ({
  withRetry: jest.fn(),
}));
jest.mock('../utils/analytics', () => ({
  trackMessageSent: jest.fn(),
}));

import { sendMessage, subscribeToMessages } from './messages';
import { addDoc, onSnapshot } from 'firebase/firestore';
import { getFriendlyError } from '../utils/firebaseError';
import { withRetry } from '../utils/retry';

const makeSnapshot = (docs) => ({
  forEach: (fn) => docs.forEach(fn),
});

const makeDoc = (id, data) => ({
  id,
  data: () => data,
});

beforeEach(() => {
  jest.clearAllMocks();
  withRetry.mockImplementation((fn) => fn());
  getFriendlyError.mockImplementation((e) => e?.message || 'error');
});

describe('sendMessage', () => {
  it('sends message and returns success', async () => {
    addDoc.mockResolvedValue({ id: 'm1' });

    const result = await sendMessage('g1', 'u1', 'Alice', 'Hello world');

    expect(result.success).toBe(true);
    expect(addDoc).toHaveBeenCalled();
  });

  it('returns error for empty message', async () => {
    const result = await sendMessage('g1', 'u1', 'Alice', '   ');

    expect(result.success).toBe(false);
    expect(result.error).toMatch(/empty/i);
    expect(addDoc).not.toHaveBeenCalled();
  });

  it('trims whitespace before sending', async () => {
    addDoc.mockResolvedValue({ id: 'm1' });

    await sendMessage('g1', 'u1', 'Alice', '  Hello  ');

    const callArgs = addDoc.mock.calls[0][1];
    expect(callArgs.text).toBe('Hello');
  });

  it('returns error on Firestore failure', async () => {
    addDoc.mockRejectedValue(new Error('Write failed'));

    const result = await sendMessage('g1', 'u1', 'Alice', 'Hello');

    expect(result.success).toBe(false);
    expect(result.error).toBe('Write failed');
  });
});

describe('subscribeToMessages', () => {
  it('calls callback with sorted messages', () => {
    const docs = [
      makeDoc('m2', { groupId: 'g1', text: 'Second', timestamp: { toMillis: () => 200 } }),
      makeDoc('m1', { groupId: 'g1', text: 'First', timestamp: { toMillis: () => 100 } }),
    ];
    onSnapshot.mockImplementation((q, successCb) => {
      successCb(makeSnapshot(docs));
      return jest.fn();
    });

    const callback = jest.fn();
    subscribeToMessages('g1', callback);

    const messages = callback.mock.calls[0][0];
    expect(messages[0].text).toBe('First');
    expect(messages[1].text).toBe('Second');
  });

  it('handles messages with null timestamps', () => {
    const docs = [
      makeDoc('m1', { groupId: 'g1', text: 'No timestamp', timestamp: null }),
    ];
    onSnapshot.mockImplementation((q, successCb) => {
      successCb(makeSnapshot(docs));
      return jest.fn();
    });

    const callback = jest.fn();
    subscribeToMessages('g1', callback);

    expect(callback).toHaveBeenCalledWith([{ id: 'm1', groupId: 'g1', text: 'No timestamp', timestamp: null }]);
  });

  it('calls onError and returns empty array on snapshot error', () => {
    onSnapshot.mockImplementation((q, successCb, errorCb) => {
      errorCb(new Error('Permission denied'));
      return jest.fn();
    });

    const callback = jest.fn();
    const onError = jest.fn();
    subscribeToMessages('g1', callback, onError);

    expect(onError).toHaveBeenCalled();
    expect(callback).toHaveBeenCalledWith([]);
  });

  it('returns unsubscribe function', () => {
    const unsub = jest.fn();
    onSnapshot.mockReturnValue(unsub);

    const result = subscribeToMessages('g1', jest.fn());

    expect(result).toBe(unsub);
  });
});
