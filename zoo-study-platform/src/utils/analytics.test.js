jest.mock('firebase/analytics', () => ({
  logEvent: jest.fn(),
}));

jest.mock('../firebase', () => ({
  analytics: { app: 'mock' },
}));

import { logEvent } from 'firebase/analytics';
import {
  trackLogin,
  trackSignUp,
  trackGroupCreated,
  trackGroupJoined,
  trackGroupLeft,
  trackMessageSent,
  trackFileUploaded,
  trackFileDownloaded,
  trackFileRated,
} from './analytics';

beforeEach(() => {
  jest.clearAllMocks();
});

describe('analytics', () => {
  it('trackLogin calls logEvent with login', () => {
    trackLogin();
    expect(logEvent).toHaveBeenCalledWith({ app: 'mock' }, 'login', {});
  });

  it('trackSignUp calls logEvent with sign_up', () => {
    trackSignUp();
    expect(logEvent).toHaveBeenCalledWith({ app: 'mock' }, 'sign_up', {});
  });

  it('trackGroupCreated calls logEvent with group_created and groupId', () => {
    trackGroupCreated('g1');
    expect(logEvent).toHaveBeenCalledWith({ app: 'mock' }, 'group_created', { group_id: 'g1' });
  });

  it('trackGroupJoined calls logEvent with group_joined and groupId', () => {
    trackGroupJoined('g2');
    expect(logEvent).toHaveBeenCalledWith({ app: 'mock' }, 'group_joined', { group_id: 'g2' });
  });

  it('trackGroupLeft calls logEvent with group_left and groupId', () => {
    trackGroupLeft('g3');
    expect(logEvent).toHaveBeenCalledWith({ app: 'mock' }, 'group_left', { group_id: 'g3' });
  });

  it('trackMessageSent calls logEvent with message_sent and groupId', () => {
    trackMessageSent('g4');
    expect(logEvent).toHaveBeenCalledWith({ app: 'mock' }, 'message_sent', { group_id: 'g4' });
  });

  it('trackFileUploaded calls logEvent with file_uploaded, groupId, and fileType', () => {
    trackFileUploaded('g5', 'pdf');
    expect(logEvent).toHaveBeenCalledWith({ app: 'mock' }, 'file_uploaded', {
      group_id: 'g5',
      file_type: 'pdf',
    });
  });

  it('trackFileDownloaded calls logEvent with file_downloaded and groupId', () => {
    trackFileDownloaded('g6');
    expect(logEvent).toHaveBeenCalledWith({ app: 'mock' }, 'file_downloaded', { group_id: 'g6' });
  });

  it('trackFileRated calls logEvent with file_rated, groupId, and vote', () => {
    trackFileRated('g7', 'up');
    expect(logEvent).toHaveBeenCalledWith({ app: 'mock' }, 'file_rated', {
      group_id: 'g7',
      vote: 'up',
    });
  });

  it('does not throw when logEvent throws', () => {
    logEvent.mockImplementation(() => { throw new Error('Firebase error'); });
    expect(() => trackLogin()).not.toThrow();
  });
});
