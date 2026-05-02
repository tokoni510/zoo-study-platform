import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';

jest.mock('../firebase', () => ({
  auth: {
    currentUser: {
      uid: 'u1',
      displayName: 'Alice Smith',
      email: 'alice@test.com',
      photoURL: null,
      metadata: { creationTime: '2024-01-01', lastSignInTime: '2024-05-01' },
      reload: jest.fn(),
    },
  },
}));
jest.mock('react-router-dom', () => ({
  ...jest.requireActual('react-router-dom'),
  useNavigate: jest.fn(),
}));
jest.mock('../services/profile', () => ({
  updateUserCredentials: jest.fn(),
  uploadProfilePhoto: jest.fn(),
  deleteProfilePhoto: jest.fn(),
  getUserProfile: jest.fn(),
}));
jest.mock('../services/groups', () => ({
  getUserGroups: jest.fn(),
}));
jest.mock('../components/Header', () => () => <div data-testid="header" />);
jest.mock('../components/Sidebar', () => () => <div data-testid="sidebar" />);

import { useNavigate } from 'react-router-dom';
import { updateUserCredentials, uploadProfilePhoto, deleteProfilePhoto, getUserProfile } from '../services/profile';
import { getUserGroups } from '../services/groups';
import * as firebase from '../firebase';
import Profile from './Profile';

const mockGroup = {
  id: 'g1',
  name: 'CS Study Group',
  subject: 'Computer Science',
  memberCount: 5,
  createdBy: 'u1',
};

let mockNavigate;

beforeEach(() => {
  jest.clearAllMocks();
  mockNavigate = jest.fn();
  useNavigate.mockReturnValue(mockNavigate);

  firebase.auth.currentUser = {
    uid: 'u1',
    displayName: 'Alice Smith',
    email: 'alice@test.com',
    photoURL: null,
    metadata: { creationTime: '2024-01-01', lastSignInTime: '2024-05-01' },
    reload: jest.fn(),
  };

  getUserGroups.mockResolvedValue({ success: true, groups: [mockGroup] });
  getUserProfile.mockResolvedValue({ success: true, profile: { photoURL: null } });
  updateUserCredentials.mockResolvedValue({ success: true });
  uploadProfilePhoto.mockResolvedValue({ success: true, photoURL: 'http://photo.url' });
  deleteProfilePhoto.mockResolvedValue({ success: true });
});

const renderProfile = () => render(<MemoryRouter><Profile /></MemoryRouter>);

describe('Profile', () => {
  it('renders header and sidebar', () => {
    renderProfile();
    expect(screen.getByTestId('header')).toBeInTheDocument();
    expect(screen.getByTestId('sidebar')).toBeInTheDocument();
  });

  it('shows loading initially', () => {
    getUserGroups.mockReturnValue(new Promise(() => {}));
    renderProfile();
    expect(screen.getByText(/Loading profile/i)).toBeInTheDocument();
  });

  it('shows user display name after loading', async () => {
    renderProfile();
    await waitFor(() => {
      expect(screen.getByText('Alice Smith')).toBeInTheDocument();
    });
  });

  it('shows user email', async () => {
    renderProfile();
    await waitFor(() => {
      expect(screen.getByText(/alice@test\.com/i)).toBeInTheDocument();
    });
  });

  it('shows Edit Profile button', async () => {
    renderProfile();
    await waitFor(() => {
      expect(screen.getByText(/Edit Profile/i)).toBeInTheDocument();
    });
  });

  it('shows Groups Joined stat', async () => {
    renderProfile();
    await waitFor(() => {
      expect(screen.getByText('Groups Joined')).toBeInTheDocument();
    });
  });

  it('shows My Study Groups section', async () => {
    renderProfile();
    await waitFor(() => {
      expect(screen.getByText('My Study Groups')).toBeInTheDocument();
    });
  });

  it('renders group cards in My Study Groups', async () => {
    renderProfile();
    await waitFor(() => {
      expect(screen.getByText('CS Study Group')).toBeInTheDocument();
    });
  });

  it('shows Creator tag on groups created by user', async () => {
    renderProfile();
    await waitFor(() => {
      expect(screen.getByText('Creator')).toBeInTheDocument();
    });
  });

  it('navigates to group detail when group card is clicked', async () => {
    renderProfile();
    await waitFor(() => screen.getByText('CS Study Group'));
    fireEvent.click(screen.getByText('CS Study Group').closest('.profile-group-card'));
    expect(mockNavigate).toHaveBeenCalledWith('/groups/g1');
  });

  it('shows empty state and Browse Groups button when no groups', async () => {
    getUserGroups.mockResolvedValue({ success: true, groups: [] });
    renderProfile();
    await waitFor(() => {
      expect(screen.getByText(/Browse Groups/i)).toBeInTheDocument();
    });
  });

  it('navigates to /groups when Browse Groups is clicked', async () => {
    getUserGroups.mockResolvedValue({ success: true, groups: [] });
    renderProfile();
    await waitFor(() => screen.getByText(/Browse Groups/i));
    fireEvent.click(screen.getByText(/Browse Groups/i));
    expect(mockNavigate).toHaveBeenCalledWith('/groups');
  });

  it('shows Account Information section', async () => {
    renderProfile();
    await waitFor(() => {
      expect(screen.getByText('Account Information')).toBeInTheDocument();
    });
  });

  it('shows user initials when no photo', async () => {
    renderProfile();
    await waitFor(() => {
      expect(screen.getByText('AS')).toBeInTheDocument();
    });
  });

  it('opens Edit Profile modal when Edit Profile button is clicked', async () => {
    renderProfile();
    await waitFor(() => screen.getByText(/Edit Profile/i));
    fireEvent.click(screen.getByText(/Edit Profile/i));
    expect(screen.getByText('Edit Profile', { selector: 'h2' })).toBeInTheDocument();
  });

  it('closes edit modal when Cancel is clicked', async () => {
    renderProfile();
    await waitFor(() => screen.getByText(/Edit Profile/i));
    fireEvent.click(screen.getByText(/Edit Profile/i));
    fireEvent.click(screen.getByText('✕ Cancel'));
    expect(screen.queryByText('Edit Profile', { selector: 'h2' })).not.toBeInTheDocument();
  });

  it('closes edit modal when × button is clicked', async () => {
    renderProfile();
    await waitFor(() => screen.getByText(/Edit Profile/i));
    fireEvent.click(screen.getByText(/Edit Profile/i));
    fireEvent.click(screen.getByText('×'));
    expect(screen.queryByText('Edit Profile', { selector: 'h2' })).not.toBeInTheDocument();
  });

  it('closes edit modal when overlay is clicked', async () => {
    renderProfile();
    await waitFor(() => screen.getByText(/Edit Profile/i));
    fireEvent.click(screen.getByText(/Edit Profile/i));
    const overlay = document.querySelector('.modal-overlay');
    fireEvent.click(overlay);
    expect(screen.queryByText('Edit Profile', { selector: 'h2' })).not.toBeInTheDocument();
  });

  it('shows error when name is empty on save', async () => {
    renderProfile();
    await waitFor(() => screen.getByText(/Edit Profile/i));
    fireEvent.click(screen.getByText(/Edit Profile/i));
    const nameInput = screen.getByPlaceholderText(/Enter your name/i);
    fireEvent.change(nameInput, { target: { value: '' } });
    fireEvent.click(screen.getByText('✓ Save'));
    await waitFor(() => {
      expect(screen.getByText(/Name cannot be empty/i)).toBeInTheDocument();
    });
    expect(updateUserCredentials).not.toHaveBeenCalled();
  });

  it('shows error when passwords do not match', async () => {
    renderProfile();
    await waitFor(() => screen.getByText(/Edit Profile/i));
    fireEvent.click(screen.getByText(/Edit Profile/i));
    fireEvent.change(screen.getByPlaceholderText('New password (leave blank to keep current)'), { target: { value: 'pass1' } });
    fireEvent.change(screen.getByPlaceholderText('Confirm new password'), { target: { value: 'pass2' } });
    fireEvent.click(screen.getByText('✓ Save'));
    await waitFor(() => {
      expect(screen.getByText(/Passwords do not match/i)).toBeInTheDocument();
    });
  });

  it('shows error when password is too short', async () => {
    renderProfile();
    await waitFor(() => screen.getByText(/Edit Profile/i));
    fireEvent.click(screen.getByText(/Edit Profile/i));
    fireEvent.change(screen.getByPlaceholderText('New password (leave blank to keep current)'), { target: { value: 'ab' } });
    fireEvent.change(screen.getByPlaceholderText('Confirm new password'), { target: { value: 'ab' } });
    fireEvent.click(screen.getByText('✓ Save'));
    await waitFor(() => {
      expect(screen.getByText(/at least 6 characters/i)).toBeInTheDocument();
    });
  });

  it('calls updateUserCredentials on valid save', async () => {
    renderProfile();
    await waitFor(() => screen.getByText(/Edit Profile/i));
    fireEvent.click(screen.getByText(/Edit Profile/i));
    fireEvent.click(screen.getByText('✓ Save'));
    await waitFor(() => {
      expect(updateUserCredentials).toHaveBeenCalled();
    });
  });

  it('shows success message after saving', async () => {
    renderProfile();
    await waitFor(() => screen.getByText(/Edit Profile/i));
    fireEvent.click(screen.getByText(/Edit Profile/i));
    fireEvent.click(screen.getByText('✓ Save'));
    await waitFor(() => {
      expect(screen.getByText(/Profile updated successfully/i)).toBeInTheDocument();
    });
  });

  it('closes edit modal after successful save', async () => {
    renderProfile();
    await waitFor(() => screen.getByText(/Edit Profile/i));
    fireEvent.click(screen.getByText(/Edit Profile/i));
    fireEvent.click(screen.getByText('✓ Save'));
    await waitFor(() => {
      expect(screen.queryByText('Edit Profile', { selector: 'h2' })).not.toBeInTheDocument();
    });
  });

  it('shows error message when save fails', async () => {
    updateUserCredentials.mockResolvedValue({ success: false, error: 'Auth failed' });
    renderProfile();
    await waitFor(() => screen.getByText(/Edit Profile/i));
    fireEvent.click(screen.getByText(/Edit Profile/i));
    fireEvent.click(screen.getByText('✓ Save'));
    await waitFor(() => {
      expect(screen.getByText('Auth failed')).toBeInTheDocument();
    });
  });

  it('shows Remove button when profilePhoto is set', async () => {
    getUserProfile.mockResolvedValue({
      success: true,
      profile: { photoURL: 'http://photo.url' },
    });
    firebase.auth.currentUser = { ...firebase.auth.currentUser, photoURL: 'http://photo.url' };
    renderProfile();
    await waitFor(() => screen.getByText(/Edit Profile/i));
    fireEvent.click(screen.getByText(/Edit Profile/i));
    expect(screen.getByText(/Remove/i)).toBeInTheDocument();
  });

  it('calls deleteProfilePhoto when Remove photo is clicked', async () => {
    getUserProfile.mockResolvedValue({
      success: true,
      profile: { photoURL: 'http://photo.url' },
    });
    firebase.auth.currentUser = { ...firebase.auth.currentUser, photoURL: 'http://photo.url' };
    renderProfile();
    await waitFor(() => screen.getByText(/Edit Profile/i));
    fireEvent.click(screen.getByText(/Edit Profile/i));
    fireEvent.click(screen.getByText(/🗑️ Remove/i));
    await waitFor(() => {
      expect(deleteProfilePhoto).toHaveBeenCalledWith('u1');
    });
  });

  it('shows no groups message when getUserGroups fails', async () => {
    getUserGroups.mockResolvedValue({ success: false });
    renderProfile();
    await waitFor(() => {
      expect(screen.getByText(/haven't joined any groups/i)).toBeInTheDocument();
    });
  });
});
