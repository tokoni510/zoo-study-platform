jest.mock('../firebase', () => ({ db: {} }));
jest.mock('firebase/firestore', () => ({
  doc: jest.fn(),
  setDoc: jest.fn(),
  getDocs: jest.fn(),
  collection: jest.fn(),
  serverTimestamp: jest.fn(() => 'TS'),
}));
jest.mock('../utils/firebaseError', () => ({
  getFriendlyError: jest.fn((e) => e.message),
}));

import { saveAvailability, getGroupAvailability } from './availability';
import { setDoc, getDocs } from 'firebase/firestore';
import { getFriendlyError } from '../utils/firebaseError';

const makeSnapshot = (docs) => ({
  docs: docs,
});

const makeDoc = (data) => ({
  data: () => data,
});

beforeEach(() => {
  jest.clearAllMocks();
  getFriendlyError.mockImplementation((e) => e?.message || 'error');
});

describe('saveAvailability', () => {
  it('returns success when saved', async () => {
    setDoc.mockResolvedValue();

    const slots = ['Monday 9am', 'Tuesday 2pm'];
    const result = await saveAvailability('g1', 'u1', 'Alice', slots);

    expect(result.success).toBe(true);
    expect(setDoc).toHaveBeenCalled();
  });

  it('stores correct data including userId and userName', async () => {
    setDoc.mockResolvedValue();

    await saveAvailability('g1', 'u1', 'Alice', ['Mon 9am']);

    const callArgs = setDoc.mock.calls[0][1];
    expect(callArgs.userId).toBe('u1');
    expect(callArgs.userName).toBe('Alice');
    expect(callArgs.slots).toEqual(['Mon 9am']);
  });

  it('returns error on Firestore failure', async () => {
    setDoc.mockRejectedValue(new Error('Permission denied'));

    const result = await saveAvailability('g1', 'u1', 'Alice', []);

    expect(result.success).toBe(false);
    expect(result.error).toBe('Permission denied');
  });
});

describe('getGroupAvailability', () => {
  it('returns availability for all members', async () => {
    getDocs.mockResolvedValue(
      makeSnapshot([
        makeDoc({ userId: 'u1', userName: 'Alice', slots: ['Mon 9am'] }),
        makeDoc({ userId: 'u2', userName: 'Bob', slots: ['Tue 2pm'] }),
      ])
    );

    const result = await getGroupAvailability('g1');

    expect(result.success).toBe(true);
    expect(result.availability).toHaveLength(2);
    expect(result.availability[0].userId).toBe('u1');
  });

  it('returns empty array when no availability set', async () => {
    getDocs.mockResolvedValue(makeSnapshot([]));

    const result = await getGroupAvailability('g1');

    expect(result.success).toBe(true);
    expect(result.availability).toEqual([]);
  });

  it('returns error on Firestore failure', async () => {
    getDocs.mockRejectedValue(new Error('Network error'));

    const result = await getGroupAvailability('g1');

    expect(result.success).toBe(false);
    expect(result.availability).toEqual([]);
  });
});
