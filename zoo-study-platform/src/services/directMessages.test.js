jest.mock('../firebase', () => ({ db: {} }));
jest.mock('firebase/firestore', () => ({
  collection: jest.fn(),
  addDoc: jest.fn(),
  query: jest.fn(),
  where: jest.fn(),
  orderBy: jest.fn(),
  onSnapshot: jest.fn(),
  serverTimestamp: jest.fn(() => 'TS'),
  limit: jest.fn(),
}));

import {
  sendDirectMessage,
  subscribeToDirectMessages,
  subscribeToConversations,
} from './directMessages';
import { addDoc, onSnapshot } from 'firebase/firestore';

const makeSnapshot = (docs) => ({
  forEach: (fn) => docs.forEach(fn),
});

const makeDoc = (id, data) => ({
  id,
  data: () => data,
});

beforeEach(() => jest.clearAllMocks());

describe('sendDirectMessage', () => {
  it('sends message and returns success with messageId', async () => {
    addDoc.mockResolvedValue({ id: 'dm1' });

    const result = await sendDirectMessage('u1', 'u2', 'Hello!');

    expect(result.success).toBe(true);
    expect(result.messageId).toBe('dm1');
  });

  it('returns error for empty message', async () => {
    const result = await sendDirectMessage('u1', 'u2', '   ');

    expect(result.success).toBe(false);
    expect(result.error).toMatch(/empty/i);
    expect(addDoc).not.toHaveBeenCalled();
  });

  it('trims whitespace before storing', async () => {
    addDoc.mockResolvedValue({ id: 'dm1' });

    await sendDirectMessage('u1', 'u2', '  Hi there  ');

    const callArgs = addDoc.mock.calls[0][1];
    expect(callArgs.text).toBe('Hi there');
  });

  it('returns error on Firestore failure', async () => {
    addDoc.mockRejectedValue(new Error('Write failed'));

    const result = await sendDirectMessage('u1', 'u2', 'Hello');

    expect(result.success).toBe(false);
    expect(result.error).toBe('Write failed');
  });
});

describe('subscribeToDirectMessages', () => {
  it('merges and sorts messages from both directions', () => {
    const unsub = jest.fn();
    let callCount = 0;

    onSnapshot.mockImplementation((q, successCb, errorCb) => {
      callCount++;
      if (callCount === 1) {
        successCb(makeSnapshot([
          makeDoc('dm1', { senderId: 'u1', recipientId: 'u2', text: 'Hi', timestamp: { toMillis: () => 100 } }),
        ]));
      } else {
        successCb(makeSnapshot([
          makeDoc('dm2', { senderId: 'u2', recipientId: 'u1', text: 'Hey', timestamp: { toMillis: () => 200 } }),
        ]));
      }
      return unsub;
    });

    const callback = jest.fn();
    subscribeToDirectMessages('u1', 'u2', callback);

    const lastCall = callback.mock.calls[callback.mock.calls.length - 1][0];
    expect(lastCall[0].text).toBe('Hi');
    expect(lastCall[1].text).toBe('Hey');
  });

  it('handles null timestamps gracefully', () => {
    onSnapshot.mockImplementation((q, successCb) => {
      successCb(makeSnapshot([
        makeDoc('dm1', { senderId: 'u1', recipientId: 'u2', text: 'Hi', timestamp: null }),
      ]));
      return jest.fn();
    });

    const callback = jest.fn();
    expect(() => subscribeToDirectMessages('u1', 'u2', callback)).not.toThrow();
  });

  it('returns a combined unsubscribe function', () => {
    const unsub1 = jest.fn();
    const unsub2 = jest.fn();
    let count = 0;
    onSnapshot.mockImplementation((q, successCb, errorCb) => {
      successCb(makeSnapshot([]));
      return count++ === 0 ? unsub1 : unsub2;
    });

    const unsubAll = subscribeToDirectMessages('u1', 'u2', jest.fn());
    unsubAll();

    expect(unsub1).toHaveBeenCalled();
    expect(unsub2).toHaveBeenCalled();
  });

  it('calls callback with empty array on error', () => {
    onSnapshot.mockImplementation((q, successCb, errorCb) => {
      errorCb(new Error('Permission denied'));
      return jest.fn();
    });

    const callback = jest.fn();
    subscribeToDirectMessages('u1', 'u2', callback);

    expect(callback).toHaveBeenCalledWith([]);
  });
});

describe('subscribeToConversations', () => {
  it('groups messages into conversations by other user', () => {
    let callCount = 0;
    onSnapshot.mockImplementation((q, successCb, errorCb) => {
      callCount++;
      if (callCount === 1) {
        successCb(makeSnapshot([
          makeDoc('dm1', { senderId: 'u1', recipientId: 'u2', text: 'Hi', timestamp: { toMillis: () => 100 } }),
        ]));
      } else {
        successCb(makeSnapshot([]));
      }
      return jest.fn();
    });

    const callback = jest.fn();
    subscribeToConversations('u1', callback);

    const lastCall = callback.mock.calls[callback.mock.calls.length - 1][0];
    expect(lastCall).toHaveLength(1);
    expect(lastCall[0].userId).toBe('u2');
  });

  it('returns combined unsubscribe', () => {
    const unsub1 = jest.fn();
    const unsub2 = jest.fn();
    let count = 0;
    onSnapshot.mockImplementation((q, successCb) => {
      successCb(makeSnapshot([]));
      return count++ === 0 ? unsub1 : unsub2;
    });

    const unsubAll = subscribeToConversations('u1', jest.fn());
    unsubAll();

    expect(unsub1).toHaveBeenCalled();
    expect(unsub2).toHaveBeenCalled();
  });

  it('handles error from onSnapshot', () => {
    onSnapshot.mockImplementation((q, successCb, errorCb) => {
      errorCb(new Error('Timeout'));
      return jest.fn();
    });

    const callback = jest.fn();
    expect(() => subscribeToConversations('u1', callback)).not.toThrow();
    expect(callback).toHaveBeenCalledWith([]);
  });
});
