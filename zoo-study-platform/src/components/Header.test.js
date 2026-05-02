import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';

jest.mock('../contexts/AuthContext', () => ({
  useAuth: jest.fn(),
}));
jest.mock('../services/profile', () => ({
  getUserProfile: jest.fn(),
}));
jest.mock('../services/auth', () => ({
  logOut: jest.fn(),
}));
jest.mock('../firebase', () => ({ auth: {} }));

import { useAuth } from '../contexts/AuthContext';
import { getUserProfile } from '../services/profile';
import { logOut } from '../services/auth';
import Header from './Header';

const mockUser = { uid: 'u1', displayName: 'Alice Jones', email: 'alice@test.com', photoURL: null };

const renderHeader = () =>
  render(
    <MemoryRouter>
      <Header />
    </MemoryRouter>
  );

beforeEach(() => {
  jest.clearAllMocks();
  useAuth.mockReturnValue({ user: mockUser });
  getUserProfile.mockResolvedValue({ success: true, profile: { photoURL: null } });
  logOut.mockResolvedValue({ success: true });
});

describe('Header', () => {
  it('renders the app title', () => {
    renderHeader();
    expect(screen.getByText(/Zoo Study Platform/i)).toBeInTheDocument();
  });

  it('renders user initials when no photo URL', async () => {
    renderHeader();
    await waitFor(() => {
      expect(screen.getByText('AJ')).toBeInTheDocument();
    });
  });

  it('renders profile photo when available', async () => {
    getUserProfile.mockResolvedValue({
      success: true,
      profile: { photoURL: 'https://example.com/photo.jpg' },
    });

    renderHeader();

    await waitFor(() => {
      expect(screen.getByAltText('Profile')).toBeInTheDocument();
    });
  });

  it('opens dropdown when profile button clicked', async () => {
    renderHeader();

    await waitFor(() => screen.getByText('AJ'));
    fireEvent.click(screen.getByText('AJ').closest('button'));

    expect(screen.getByText(/Home/i)).toBeInTheDocument();
    expect(screen.getByText(/Friends/i)).toBeInTheDocument();
    expect(screen.getByText(/Profile/i)).toBeInTheDocument();
    expect(screen.getByText(/Log Out/i)).toBeInTheDocument();
  });

  it('closes dropdown when clicking outside', async () => {
    renderHeader();

    await waitFor(() => screen.getByText('AJ'));
    fireEvent.click(screen.getByText('AJ').closest('button'));
    expect(screen.getByText(/Log Out/i)).toBeInTheDocument();

    fireEvent.mouseDown(document.body);
    await waitFor(() => {
      expect(screen.queryByText(/Log Out/i)).not.toBeInTheDocument();
    });
  });

  it('calls logOut and navigates to /login on logout', async () => {
    renderHeader();

    await waitFor(() => screen.getByText('AJ'));
    fireEvent.click(screen.getByText('AJ').closest('button'));
    fireEvent.click(screen.getByText(/Log Out/i));

    await waitFor(() => {
      expect(logOut).toHaveBeenCalled();
    });
  });

  it('handles missing user gracefully', async () => {
    useAuth.mockReturnValue({ user: null });

    renderHeader();

    await waitFor(() => {
      expect(screen.getByText('?')).toBeInTheDocument();
    });
  });

  it('handles getUserProfile failure gracefully', async () => {
    getUserProfile.mockResolvedValue({ success: false, error: 'Not found' });

    renderHeader();

    await waitFor(() => {
      expect(screen.getByText('AJ')).toBeInTheDocument();
    });
  });

  it('renders single-word name initials correctly', async () => {
    useAuth.mockReturnValue({ user: { ...mockUser, displayName: 'Alice' } });

    renderHeader();

    await waitFor(() => {
      expect(screen.getByText('AL')).toBeInTheDocument();
    });
  });
});
