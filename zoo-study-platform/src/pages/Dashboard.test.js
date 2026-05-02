import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';

jest.mock('../firebase', () => ({
  auth: { currentUser: { uid: 'u1', displayName: 'Alice' } },
}));
jest.mock('react-router-dom', () => ({
  ...jest.requireActual('react-router-dom'),
  useNavigate: jest.fn(),
}));
jest.mock('../components/Header', () => () => <div data-testid="header" />);
jest.mock('../components/Sidebar', () => () => <div data-testid="sidebar" />);

import { useNavigate } from 'react-router-dom';
import Dashboard from './Dashboard';

let mockNavigate;

beforeEach(() => {
  jest.clearAllMocks();
  mockNavigate = jest.fn();
  useNavigate.mockReturnValue(mockNavigate);
});

const renderDashboard = () => render(<MemoryRouter><Dashboard /></MemoryRouter>);

describe('Dashboard', () => {
  it('renders header and sidebar', () => {
    renderDashboard();
    expect(screen.getByTestId('header')).toBeInTheDocument();
    expect(screen.getByTestId('sidebar')).toBeInTheDocument();
  });

  it('shows welcome message with user display name', () => {
    renderDashboard();
    expect(screen.getByText(/Welcome, Alice/i)).toBeInTheDocument();
  });

  it('shows fallback name when user has no displayName', () => {
    const firebase = require('../firebase');
    firebase.auth.currentUser = { uid: 'u1', displayName: null };
    renderDashboard();
    expect(screen.getByText(/Welcome, Student/i)).toBeInTheDocument();
  });

  it('renders Browse Study Groups button', () => {
    renderDashboard();
    expect(screen.getByText(/Browse Study Groups/i)).toBeInTheDocument();
  });

  it('renders View Profile button', () => {
    renderDashboard();
    expect(screen.getByText(/View Profile/i)).toBeInTheDocument();
  });

  it('navigates to /groups when Browse Study Groups is clicked', () => {
    renderDashboard();
    fireEvent.click(screen.getByText(/Browse Study Groups/i));
    expect(mockNavigate).toHaveBeenCalledWith('/groups');
  });

  it('navigates to /profile when View Profile is clicked', () => {
    renderDashboard();
    fireEvent.click(screen.getByText(/View Profile/i));
    expect(mockNavigate).toHaveBeenCalledWith('/profile');
  });

  it('renders Getting Started section', () => {
    renderDashboard();
    expect(screen.getByText('Getting Started')).toBeInTheDocument();
  });

  it('renders info cards for Join, Chat, and Share', () => {
    renderDashboard();
    expect(screen.getByText('Join Study Groups')).toBeInTheDocument();
    expect(screen.getByText('Real-Time Chat')).toBeInTheDocument();
    expect(screen.getByText('Share Notes')).toBeInTheDocument();
  });
});
