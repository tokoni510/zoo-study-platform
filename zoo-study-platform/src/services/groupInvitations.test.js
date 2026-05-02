jest.mock('../firebase', () => ({ db: {} }));
jest.mock('firebase/firestore', () => ({
  doc: jest.fn(),
  updateDoc: jest.fn(),
  arrayUnion: jest.fn((...args) => ['__union__', ...args]),
  arrayRemove: jest.fn((...args) => ['__remove__', ...args]),
  getDoc: jest.fn(),
}));

import { inviteUserToGroup, removeUserFromGroup, getFriendsNotInGroup } from './groupInvitations';
import { getDoc, updateDoc } from 'firebase/firestore';

const makeDoc = (id, data, exists = true) => ({
  id,
  data: () => data,
  exists: () => exists,
});

beforeEach(() => jest.clearAllMocks());

describe('inviteUserToGroup', () => {
  it('adds user to group and returns success', async () => {
    getDoc.mockResolvedValue(
      makeDoc('g1', { members: ['u1'], memberCount: 1, memberNames: ['Alice'] })
    );
    updateDoc.mockResolvedValue();

    const result = await inviteUserToGroup('g1', 'u2', 'Bob');

    expect(result.success).toBe(true);
    expect(updateDoc).toHaveBeenCalled();
  });

  it('returns error when group not found', async () => {
    getDoc.mockResolvedValue(makeDoc('g1', {}, false));

    const result = await inviteUserToGroup('g1', 'u2', 'Bob');

    expect(result.success).toBe(false);
    expect(result.error).toMatch(/not found/i);
  });

  it('returns error when user is already a member', async () => {
    getDoc.mockResolvedValue(
      makeDoc('g1', { members: ['u2'], memberCount: 1, memberNames: ['Bob'] })
    );

    const result = await inviteUserToGroup('g1', 'u2', 'Bob');

    expect(result.success).toBe(false);
    expect(result.error).toMatch(/already a member/i);
  });

  it('handles group with no members array', async () => {
    getDoc.mockResolvedValue(makeDoc('g1', { memberCount: 0 }));
    updateDoc.mockResolvedValue();

    const result = await inviteUserToGroup('g1', 'u2', 'Bob');

    expect(result.success).toBe(true);
  });

  it('returns error on Firestore failure', async () => {
    getDoc.mockRejectedValue(new Error('Network error'));

    const result = await inviteUserToGroup('g1', 'u2', 'Bob');

    expect(result.success).toBe(false);
  });
});

describe('removeUserFromGroup', () => {
  it('removes user and returns success', async () => {
    getDoc.mockResolvedValue(
      makeDoc('g1', { members: ['u1', 'u2'], memberCount: 2, memberNames: ['Alice', 'Bob'] })
    );
    updateDoc.mockResolvedValue();

    const result = await removeUserFromGroup('g1', 'u2', 'Bob');

    expect(result.success).toBe(true);
    expect(updateDoc).toHaveBeenCalled();
  });

  it('returns error when group not found', async () => {
    getDoc.mockResolvedValue(makeDoc('g1', {}, false));

    const result = await removeUserFromGroup('g1', 'u2', 'Bob');

    expect(result.success).toBe(false);
    expect(result.error).toMatch(/not found/i);
  });

  it('returns error on Firestore failure', async () => {
    getDoc.mockRejectedValue(new Error('Timeout'));

    const result = await removeUserFromGroup('g1', 'u2', 'Bob');

    expect(result.success).toBe(false);
  });
});

describe('getFriendsNotInGroup', () => {
  const friends = [
    { friendId: 'u2', displayName: 'Bob' },
    { friendId: 'u3', displayName: 'Carol' },
  ];

  it('returns friends not already in the group', async () => {
    getDoc.mockResolvedValue(
      makeDoc('g1', { members: ['u1', 'u2'] })
    );

    const result = await getFriendsNotInGroup('g1', 'u1', friends);

    expect(result.success).toBe(true);
    expect(result.friends).toHaveLength(1);
    expect(result.friends[0].friendId).toBe('u3');
  });

  it('returns all friends when none are in the group', async () => {
    getDoc.mockResolvedValue(makeDoc('g1', { members: ['u1'] }));

    const result = await getFriendsNotInGroup('g1', 'u1', friends);

    expect(result.success).toBe(true);
    expect(result.friends).toHaveLength(2);
  });

  it('returns empty array when all friends are already members', async () => {
    getDoc.mockResolvedValue(makeDoc('g1', { members: ['u1', 'u2', 'u3'] }));

    const result = await getFriendsNotInGroup('g1', 'u1', friends);

    expect(result.success).toBe(true);
    expect(result.friends).toHaveLength(0);
  });

  it('returns error when group not found', async () => {
    getDoc.mockResolvedValue(makeDoc('g1', {}, false));

    const result = await getFriendsNotInGroup('g1', 'u1', friends);

    expect(result.success).toBe(false);
    expect(result.friends).toEqual([]);
  });

  it('returns error on Firestore failure', async () => {
    getDoc.mockRejectedValue(new Error('Network error'));

    const result = await getFriendsNotInGroup('g1', 'u1', friends);

    expect(result.success).toBe(false);
    expect(result.friends).toEqual([]);
  });
});
