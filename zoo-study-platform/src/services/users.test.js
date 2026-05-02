jest.mock('../firebase', () => ({ db: {} }));
jest.mock('firebase/firestore', () => ({
  collection: jest.fn(),
  query: jest.fn(),
  where: jest.fn(),
  getDocs: jest.fn(),
  getDoc: jest.fn(),
  doc: jest.fn(),
}));

import { searchUsers, getUserProfile } from './users';
import { getDocs, getDoc } from 'firebase/firestore';

const makeSnapshot = (docs) => ({
  forEach: (fn) => docs.forEach(fn),
  empty: docs.length === 0,
});

const makeDoc = (id, data, exists = true) => ({
  id,
  data: () => data,
  exists: () => exists,
});

beforeEach(() => jest.clearAllMocks());

describe('searchUsers', () => {
  it('returns empty array for blank search term', async () => {
    const result = await searchUsers('   ');
    expect(result.success).toBe(true);
    expect(result.users).toEqual([]);
  });

  it('returns matching users', async () => {
    getDocs.mockResolvedValue(
      makeSnapshot([makeDoc('u1', { displayName: 'Alice', email: 'a@b.com' })])
    );

    const result = await searchUsers('Alice');

    expect(result.success).toBe(true);
    expect(result.users).toHaveLength(1);
    expect(result.users[0].id).toBe('u1');
    expect(result.users[0].displayName).toBe('Alice');
  });

  it('returns multiple users', async () => {
    getDocs.mockResolvedValue(
      makeSnapshot([
        makeDoc('u1', { displayName: 'Alice' }),
        makeDoc('u2', { displayName: 'Alicia' }),
      ])
    );

    const result = await searchUsers('Ali');

    expect(result.users).toHaveLength(2);
  });

  it('returns error on Firestore failure', async () => {
    getDocs.mockRejectedValue(new Error('Firestore error'));

    const result = await searchUsers('Alice');

    expect(result.success).toBe(false);
    expect(result.users).toEqual([]);
  });
});

describe('getUserProfile', () => {
  it('returns user when document exists', async () => {
    getDoc.mockResolvedValue(makeDoc('u1', { displayName: 'Alice', email: 'a@b.com' }));

    const result = await getUserProfile('u1');

    expect(result.success).toBe(true);
    expect(result.user.id).toBe('u1');
    expect(result.user.displayName).toBe('Alice');
  });

  it('returns error when user not found', async () => {
    getDoc.mockResolvedValue(makeDoc('u1', {}, false));

    const result = await getUserProfile('u1');

    expect(result.success).toBe(false);
    expect(result.error).toMatch(/not found/i);
  });

  it('returns error on Firestore failure', async () => {
    getDoc.mockRejectedValue(new Error('Network error'));

    const result = await getUserProfile('u1');

    expect(result.success).toBe(false);
  });
});

