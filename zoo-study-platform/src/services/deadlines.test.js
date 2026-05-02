jest.mock('../firebase', () => ({ db: {} }));
jest.mock('firebase/firestore', () => ({
  collection: jest.fn(),
  addDoc: jest.fn(),
  getDocs: jest.fn(),
  deleteDoc: jest.fn(),
  doc: jest.fn(),
  serverTimestamp: jest.fn(() => 'TS'),
  query: jest.fn(),
  orderBy: jest.fn(),
}));
jest.mock('../utils/firebaseError', () => ({
  getFriendlyError: jest.fn((e) => e.message),
}));

import { addDeadline, getDeadlines, deleteDeadline } from './deadlines';
import { addDoc, getDocs, deleteDoc } from 'firebase/firestore';
import { getFriendlyError } from '../utils/firebaseError';

const makeSnapshot = (docs) => ({
  docs: docs.map((d) => d),
});

const makeDoc = (id, data) => ({
  id,
  data: () => data,
});

beforeEach(() => {
  jest.clearAllMocks();
  getFriendlyError.mockImplementation((e) => e?.message || 'error');
});

describe('addDeadline', () => {
  it('returns success with id on valid deadline', async () => {
    addDoc.mockResolvedValue({ id: 'd1' });

    const result = await addDeadline('g1', 'Final Exam', '2025-05-01', 'u1', 'Alice');

    expect(result.success).toBe(true);
    expect(result.id).toBe('d1');
    expect(addDoc).toHaveBeenCalled();
  });

  it('trims the title before storing', async () => {
    addDoc.mockResolvedValue({ id: 'd1' });

    await addDeadline('g1', '  Exam  ', '2025-05-01', 'u1', 'Alice');

    const callArgs = addDoc.mock.calls[0][1];
    expect(callArgs.title).toBe('Exam');
  });

  it('returns error on Firestore failure', async () => {
    addDoc.mockRejectedValue(new Error('Permission denied'));

    const result = await addDeadline('g1', 'Exam', '2025-05-01', 'u1', 'Alice');

    expect(result.success).toBe(false);
    expect(result.error).toBe('Permission denied');
  });
});

describe('getDeadlines', () => {
  it('returns deadlines sorted by date', async () => {
    const mockDate = { toDate: () => new Date('2025-05-01') };
    getDocs.mockResolvedValue(
      makeSnapshot([makeDoc('d1', { title: 'Exam', date: mockDate })])
    );

    const result = await getDeadlines('g1');

    expect(result.success).toBe(true);
    expect(result.deadlines).toHaveLength(1);
    expect(result.deadlines[0].id).toBe('d1');
    expect(result.deadlines[0].date).toBeInstanceOf(Date);
  });

  it('handles deadline with no date (null)', async () => {
    getDocs.mockResolvedValue(
      makeSnapshot([makeDoc('d1', { title: 'Exam', date: null })])
    );

    const result = await getDeadlines('g1');

    expect(result.success).toBe(true);
    expect(result.deadlines[0].date).toBeUndefined();
  });

  it('returns error on Firestore failure', async () => {
    getDocs.mockRejectedValue(new Error('Network error'));

    const result = await getDeadlines('g1');

    expect(result.success).toBe(false);
    expect(result.deadlines).toEqual([]);
  });
});

describe('deleteDeadline', () => {
  it('returns success on delete', async () => {
    deleteDoc.mockResolvedValue();

    const result = await deleteDeadline('g1', 'd1');

    expect(result.success).toBe(true);
  });

  it('returns error on failure', async () => {
    deleteDoc.mockRejectedValue(new Error('Not found'));

    const result = await deleteDeadline('g1', 'd1');

    expect(result.success).toBe(false);
    expect(result.error).toBe('Not found');
  });
});
