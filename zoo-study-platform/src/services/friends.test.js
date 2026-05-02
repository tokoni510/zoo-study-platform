jest.mock('../firebase', () => ({ db: {} }));
jest.mock('firebase/firestore', () => ({
  collection: jest.fn(),
  query: jest.fn(),
  where: jest.fn(),
  getDocs: jest.fn(),
  addDoc: jest.fn(),
  updateDoc: jest.fn(),
  deleteDoc: jest.fn(),
  doc: jest.fn(),
  serverTimestamp: jest.fn(() => 'TS'),
  onSnapshot: jest.fn(),
}));

import {
  sendFriendRequest,
  acceptFriendRequest,
  declineFriendRequest,
  removeFriend,
  subscribeToPendingRequests,
  subscribeToFriends,
  areFriends,
} from './friends';
import { getDocs, addDoc, updateDoc, deleteDoc, onSnapshot } from 'firebase/firestore';

const makeSnapshot = (docs) => ({
  forEach: (fn) => docs.forEach(fn),
  empty: docs.length === 0,
});

const makeDoc = (id, data) => ({
  id,
  data: () => data,
});

beforeEach(() => jest.clearAllMocks());

describe('sendFriendRequest', () => {
  it('sends request when none exists and not already friends', async () => {
    getDocs
      .mockResolvedValueOnce(makeSnapshot([]))   // no pending request
      .mockResolvedValueOnce(makeSnapshot([]));  // not already friends
    addDoc.mockResolvedValue({ id: 'fr1' });

    const result = await sendFriendRequest('u1', 'u2');

    expect(result.success).toBe(true);
    expect(addDoc).toHaveBeenCalled();
  });

  it('returns error when pending request already exists', async () => {
    getDocs.mockResolvedValueOnce(makeSnapshot([makeDoc('fr1', {})]));

    const result = await sendFriendRequest('u1', 'u2');

    expect(result.success).toBe(false);
    expect(result.error).toMatch(/already sent/i);
  });

  it('returns error when already friends', async () => {
    getDocs
      .mockResolvedValueOnce(makeSnapshot([]))
      .mockResolvedValueOnce(makeSnapshot([makeDoc('fr1', {})]));

    const result = await sendFriendRequest('u1', 'u2');

    expect(result.success).toBe(false);
    expect(result.error).toMatch(/already friends/i);
  });

  it('returns error on Firestore failure', async () => {
    getDocs.mockRejectedValue(new Error('Network error'));

    const result = await sendFriendRequest('u1', 'u2');

    expect(result.success).toBe(false);
  });
});

describe('acceptFriendRequest', () => {
  it('returns success on accept', async () => {
    updateDoc.mockResolvedValue();

    const result = await acceptFriendRequest('fr1');

    expect(result.success).toBe(true);
    expect(updateDoc).toHaveBeenCalled();
  });

  it('returns error on failure', async () => {
    updateDoc.mockRejectedValue(new Error('Permission denied'));

    const result = await acceptFriendRequest('fr1');

    expect(result.success).toBe(false);
  });
});

describe('declineFriendRequest', () => {
  it('returns success on decline', async () => {
    deleteDoc.mockResolvedValue();

    const result = await declineFriendRequest('fr1');

    expect(result.success).toBe(true);
  });

  it('returns error on failure', async () => {
    deleteDoc.mockRejectedValue(new Error('Not found'));

    const result = await declineFriendRequest('fr1');

    expect(result.success).toBe(false);
  });
});

describe('removeFriend', () => {
  it('deletes friendship when found', async () => {
    getDocs.mockResolvedValue(
      makeSnapshot([makeDoc('fr1', { fromUserId: 'u1', toUserId: 'u2', status: 'accepted' })])
    );
    deleteDoc.mockResolvedValue();

    const result = await removeFriend('u1', 'u2');

    expect(result.success).toBe(true);
    expect(deleteDoc).toHaveBeenCalled();
  });

  it('also finds friendship when user order is reversed', async () => {
    getDocs.mockResolvedValue(
      makeSnapshot([makeDoc('fr1', { fromUserId: 'u2', toUserId: 'u1', status: 'accepted' })])
    );
    deleteDoc.mockResolvedValue();

    const result = await removeFriend('u1', 'u2');

    expect(result.success).toBe(true);
  });

  it('returns error when friendship not found', async () => {
    getDocs.mockResolvedValue(makeSnapshot([]));

    const result = await removeFriend('u1', 'u2');

    expect(result.success).toBe(false);
    expect(result.error).toMatch(/not found/i);
  });

  it('returns error on Firestore failure', async () => {
    getDocs.mockRejectedValue(new Error('Network error'));

    const result = await removeFriend('u1', 'u2');

    expect(result.success).toBe(false);
  });
});

describe('subscribeToPendingRequests', () => {
  it('calls callback with pending requests', () => {
    const mockDocs = [makeDoc('fr1', { fromUserId: 'u2', toUserId: 'u1', status: 'pending' })];
    onSnapshot.mockImplementation((q, cb) => {
      cb(makeSnapshot(mockDocs));
      return jest.fn();
    });

    const callback = jest.fn();
    subscribeToPendingRequests('u1', callback);

    expect(callback).toHaveBeenCalledWith([
      { id: 'fr1', fromUserId: 'u2', toUserId: 'u1', status: 'pending' },
    ]);
  });

  it('returns unsubscribe function', () => {
    const unsub = jest.fn();
    onSnapshot.mockReturnValue(unsub);

    const result = subscribeToPendingRequests('u1', jest.fn());

    expect(result).toBe(unsub);
  });
});

describe('subscribeToFriends', () => {
  it('calls callback with friends list, mapping friendId correctly', () => {
    const mockDocs = [
      makeDoc('fr1', { fromUserId: 'u1', toUserId: 'u2', status: 'accepted' }),
      makeDoc('fr2', { fromUserId: 'u3', toUserId: 'u1', status: 'accepted' }),
    ];
    onSnapshot.mockImplementation((q, cb) => {
      cb(makeSnapshot(mockDocs));
      return jest.fn();
    });

    const callback = jest.fn();
    subscribeToFriends('u1', callback);

    const friends = callback.mock.calls[0][0];
    expect(friends).toHaveLength(2);
    expect(friends[0].friendId).toBe('u2');
    expect(friends[1].friendId).toBe('u3');
  });
});

describe('areFriends', () => {
  it('returns true when friendship exists (u1→u2)', async () => {
    getDocs.mockResolvedValue(
      makeSnapshot([makeDoc('fr1', { fromUserId: 'u1', toUserId: 'u2', status: 'accepted' })])
    );

    const result = await areFriends('u1', 'u2');

    expect(result).toBe(true);
  });

  it('returns true when friendship exists (u2→u1)', async () => {
    getDocs.mockResolvedValue(
      makeSnapshot([makeDoc('fr1', { fromUserId: 'u2', toUserId: 'u1', status: 'accepted' })])
    );

    const result = await areFriends('u1', 'u2');

    expect(result).toBe(true);
  });

  it('returns false when no friendship exists', async () => {
    getDocs.mockResolvedValue(makeSnapshot([]));

    const result = await areFriends('u1', 'u2');

    expect(result).toBe(false);
  });

  it('returns false on Firestore failure', async () => {
    getDocs.mockRejectedValue(new Error('Network error'));

    const result = await areFriends('u1', 'u2');

    expect(result).toBe(false);
  });
});
