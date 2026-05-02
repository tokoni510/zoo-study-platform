import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';

jest.mock('react-router-dom', () => ({
  ...jest.requireActual('react-router-dom'),
  useNavigate: jest.fn(),
}));
jest.mock('../components/Header', () => () => <div data-testid="header" />);
jest.mock('../components/Sidebar', () => () => <div data-testid="sidebar" />);
jest.mock('../components/FriendsPanel', () => () => <div data-testid="friends-panel" />);
jest.mock('../components/DirectMessagesPanel', () => () => <div data-testid="dm-panel" />);

import { useNavigate } from 'react-router-dom';
import Friends from './Friends';

let mockNavigate;

beforeEach(() => {
  jest.clearAllMocks();
  mockNavigate = jest.fn();
  useNavigate.mockReturnValue(mockNavigate);
});

const renderFriends = () => render(<MemoryRouter><Friends /></MemoryRouter>);

describe('Friends', () => {
  it('renders header and sidebar', () => {
    renderFriends();
    expect(screen.getByTestId('header')).toBeInTheDocument();
    expect(screen.getByTestId('sidebar')).toBeInTheDocument();
  });

  it('renders the page heading', () => {
    renderFriends();
    expect(screen.getByText('Connect with Friends')).toBeInTheDocument();
  });

  it('renders Friends and Messages tabs', () => {
    renderFriends();
    expect(screen.getByText(/👥 Friends/i)).toBeInTheDocument();
    expect(screen.getByText(/💬 Messages/i)).toBeInTheDocument();
  });

  it('shows FriendsPanel by default', () => {
    renderFriends();
    expect(screen.getByTestId('friends-panel')).toBeInTheDocument();
    expect(screen.queryByTestId('dm-panel')).not.toBeInTheDocument();
  });

  it('shows DirectMessagesPanel when Messages tab is clicked', () => {
    renderFriends();
    fireEvent.click(screen.getByText(/💬 Messages/i));
    expect(screen.getByTestId('dm-panel')).toBeInTheDocument();
    expect(screen.queryByTestId('friends-panel')).not.toBeInTheDocument();
  });

  it('switches back to Friends tab when clicked', () => {
    renderFriends();
    fireEvent.click(screen.getByText(/💬 Messages/i));
    fireEvent.click(screen.getByText(/👥 Friends/i));
    expect(screen.getByTestId('friends-panel')).toBeInTheDocument();
    expect(screen.queryByTestId('dm-panel')).not.toBeInTheDocument();
  });

  it('renders Back to Dashboard button', () => {
    renderFriends();
    expect(screen.getByText(/Back to Dashboard/i)).toBeInTheDocument();
  });

  it('navigates to /dashboard when Back is clicked', () => {
    renderFriends();
    fireEvent.click(screen.getByText(/Back to Dashboard/i));
    expect(mockNavigate).toHaveBeenCalledWith('/dashboard');
  });
});
