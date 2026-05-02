jest.mock('../firebase', () => ({ db: {} }));
jest.mock('firebase/firestore', () => ({
  collection: jest.fn(),
  addDoc: jest.fn(),
  getDocs: jest.fn(),
  doc: jest.fn(),
  updateDoc: jest.fn(),
  deleteDoc: jest.fn(),
  arrayUnion: jest.fn((...args) => ['__union__', ...args]),
  query: jest.fn(),
  where: jest.fn(),
  getDoc: jest.fn(),
  serverTimestamp: jest.fn(() => 'TS'),
}));
jest.mock('../utils/firebaseError', () => ({
  getFriendlyError: jest.fn((e) => e.message || 'error'),
  isRetryable: jest.fn(() => false),
}));
jest.mock('../utils/retry', () => ({
  withRetry: jest.fn(),
}));
jest.mock('../utils/analytics', () => ({
  trackGroupCreated: jest.fn(),
  trackGroupJoined: jest.fn(),
  trackGroupLeft: jest.fn(),
}));

import {
  createGroup,
  getAllGroups,
  getUserGroups,
  joinGroup,
  leaveGroup,
  editGroup,
  deleteGroup,
  getGroupById,
} from './groups';
import { addDoc, getDocs, getDoc, updateDoc, deleteDoc } from 'firebase/firestore';
import { withRetry } from '../utils/retry';

const makeSnapshot = (docs) => ({
  forEach: (fn) => docs.forEach(fn),
});

const makeDoc = (id, data, exists = true) => ({
  id,
  data: () => data,
  exists: () => exists,
});

beforeEach(() => {
  jest.clearAllMocks();
  withRetry.mockImplementation((fn) => fn());
});

describe('createGroup', () => {
  it('returns success with groupId', async () => {
    addDoc.mockResolvedValue({ id: 'g1' });

    const result = await createGroup(
      { name: 'CS101', subject: 'CS', description: 'Study group' },
      'u1',
      'Alice'
    );

    expect(result.success).toBe(true);
    expect(result.groupId).toBe('g1');
  });

  it('returns error on Firestore failure', async () => {
    addDoc.mockRejectedValue(new Error('Write failed'));

    const result = await createGroup({ name: 'CS101', subject: 'CS', description: '' }, 'u1', 'Alice');

    expect(result.success).toBe(false);
  });
});

describe('getAllGroups', () => {
  it('returns public groups', async () => {
    getDocs.mockResolvedValue(
      makeSnapshot([
        makeDoc('g1', { name: 'Public Group', private: false }),
        makeDoc('g2', { name: 'Private Group', private: true }),
      ])
    );

    const result = await getAllGroups();

    expect(result.success).toBe(true);
    expect(result.groups).toHaveLength(1);
    expect(result.groups[0].name).toBe('Public Group');
  });

  it('returns error on failure', async () => {
    getDocs.mockRejectedValue(new Error('Network error'));

    const result = await getAllGroups();

    expect(result.success).toBe(false);
  });
});

describe('getUserGroups', () => {
  it('returns groups user is a member of', async () => {
    getDocs.mockResolvedValue(
      makeSnapshot([makeDoc('g1', { name: 'Math Study', members: ['u1'] })])
    );

    const result = await getUserGroups('u1');

    expect(result.success).toBe(true);
    expect(result.groups).toHaveLength(1);
    expect(result.groups[0].id).toBe('g1');
  });

  it('returns error on failure', async () => {
    getDocs.mockRejectedValue(new Error('Permission denied'));

    const result = await getUserGroups('u1');

    expect(result.success).toBe(false);
  });
});

describe('joinGroup', () => {
  it('returns success when joining a valid group', async () => {
    getDoc.mockResolvedValue(
      makeDoc('g1', { members: ['u2'], memberCount: 1, memberNames: ['Bob'] })
    );
    updateDoc.mockResolvedValue();

    const result = await joinGroup('g1', 'u1', 'Alice');

    expect(result.success).toBe(true);
    expect(updateDoc).toHaveBeenCalled();
  });

  it('returns error when group does not exist', async () => {
    getDoc.mockResolvedValue(makeDoc('g1', {}, false));

    const result = await joinGroup('g1', 'u1', 'Alice');

    expect(result.success).toBe(false);
    expect(result.error).toMatch(/not found/i);
  });

  it('returns error when user is already a member', async () => {
    getDoc.mockResolvedValue(
      makeDoc('g1', { members: ['u1'], memberCount: 1, memberNames: ['Alice'] })
    );

    const result = await joinGroup('g1', 'u1', 'Alice');

    expect(result.success).toBe(false);
    expect(result.error).toMatch(/already a member/i);
  });

  it('returns error on Firestore failure', async () => {
    getDoc.mockRejectedValue(new Error('Network timeout'));

    const result = await joinGroup('g1', 'u1', 'Alice');

    expect(result.success).toBe(false);
  });
});

describe('leaveGroup', () => {
  it('returns success when member leaves', async () => {
    getDoc.mockResolvedValue(
      makeDoc('g1', {
        members: ['u1', 'u2'],
        memberNames: ['Alice', 'Bob'],
        memberCount: 2,
        createdBy: 'u2',
      })
    );
    updateDoc.mockResolvedValue();

    const result = await leaveGroup('g1', 'u1');

    expect(result.success).toBe(true);
  });

  it('returns error when group not found', async () => {
    getDoc.mockResolvedValue(makeDoc('g1', {}, false));

    const result = await leaveGroup('g1', 'u1');

    expect(result.success).toBe(false);
    expect(result.error).toMatch(/not found/i);
  });

  it('returns error when user is not a member', async () => {
    getDoc.mockResolvedValue(
      makeDoc('g1', { members: ['u2'], memberNames: ['Bob'], memberCount: 1, createdBy: 'u2' })
    );

    const result = await leaveGroup('g1', 'u1');

    expect(result.success).toBe(false);
    expect(result.error).toMatch(/not a member/i);
  });

  it('prevents group creator from leaving', async () => {
    getDoc.mockResolvedValue(
      makeDoc('g1', { members: ['u1'], memberNames: ['Alice'], memberCount: 1, createdBy: 'u1' })
    );

    const result = await leaveGroup('g1', 'u1');

    expect(result.success).toBe(false);
    expect(result.error).toMatch(/creator/i);
  });

  it('returns error on Firestore failure', async () => {
    getDoc.mockRejectedValue(new Error('Timeout'));

    const result = await leaveGroup('g1', 'u1');

    expect(result.success).toBe(false);
  });
});

describe('editGroup', () => {
  it('returns success on update', async () => {
    updateDoc.mockResolvedValue();

    const result = await editGroup('g1', { name: 'New Name' });

    expect(result.success).toBe(true);
  });

  it('returns error on failure', async () => {
    updateDoc.mockRejectedValue(new Error('Permission denied'));

    const result = await editGroup('g1', { name: 'New Name' });

    expect(result.success).toBe(false);
  });
});

describe('deleteGroup', () => {
  it('returns success on delete', async () => {
    deleteDoc.mockResolvedValue();

    const result = await deleteGroup('g1');

    expect(result.success).toBe(true);
  });

  it('returns error on failure', async () => {
    deleteDoc.mockRejectedValue(new Error('Permission denied'));

    const result = await deleteGroup('g1');

    expect(result.success).toBe(false);
  });
});

describe('getGroupById', () => {
  it('returns group when found', async () => {
    getDoc.mockResolvedValue(makeDoc('g1', { name: 'CS Study' }));

    const result = await getGroupById('g1');

    expect(result.success).toBe(true);
    expect(result.group.id).toBe('g1');
    expect(result.group.name).toBe('CS Study');
  });

  it('returns error when group not found', async () => {
    getDoc.mockResolvedValue(makeDoc('g1', {}, false));

    const result = await getGroupById('g1');

    expect(result.success).toBe(false);
    expect(result.error).toMatch(/not found/i);
  });

  it('returns error on Firestore failure', async () => {
    getDoc.mockRejectedValue(new Error('Network error'));

    const result = await getGroupById('g1');

    expect(result.success).toBe(false);
  });
});
