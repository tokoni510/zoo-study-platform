import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';

jest.mock('../services/auth', () => ({
  logIn: jest.fn(),
}));
jest.mock('react-router-dom', () => ({
  ...jest.requireActual('react-router-dom'),
  useNavigate: jest.fn(),
}));

import { logIn } from '../services/auth';
import { useNavigate } from 'react-router-dom';
import Login from './Login';

let mockNavigate;

beforeEach(() => {
  jest.clearAllMocks();
  mockNavigate = jest.fn();
  useNavigate.mockReturnValue(mockNavigate);
  logIn.mockResolvedValue({ success: true });
});

const renderLogin = () => render(<MemoryRouter><Login /></MemoryRouter>);

describe('Login', () => {
  it('renders the platform title', () => {
    renderLogin();
    expect(screen.getByText(/Zoo Study Platform/i)).toBeInTheDocument();
  });

  it('renders email and password inputs', () => {
    renderLogin();
    expect(screen.getByPlaceholderText(/your.email/i)).toBeInTheDocument();
    expect(screen.getByPlaceholderText(/Enter your password/i)).toBeInTheDocument();
  });

  it('renders Log In button', () => {
    renderLogin();
    expect(screen.getByRole('button', { name: /log in/i })).toBeInTheDocument();
  });

  it('renders Sign Up link', () => {
    renderLogin();
    expect(screen.getByText(/Sign Up/i)).toBeInTheDocument();
  });

  it('navigates to signup when Sign Up is clicked', () => {
    renderLogin();
    fireEvent.click(screen.getByText('Sign Up'));
    expect(mockNavigate).toHaveBeenCalledWith('/signup');
  });

  it('calls logIn with email and password on submit', async () => {
    renderLogin();

    fireEvent.change(screen.getByPlaceholderText(/your.email/i), {
      target: { value: 'a@b.com' },
    });
    fireEvent.change(screen.getByPlaceholderText(/Enter your password/i), {
      target: { value: 'pass123' },
    });
    fireEvent.submit(screen.getByRole('button', { name: /log in/i }).closest('form'));

    await waitFor(() => {
      expect(logIn).toHaveBeenCalledWith('a@b.com', 'pass123');
    });
  });

  it('navigates to /dashboard on successful login', async () => {
    renderLogin();

    fireEvent.change(screen.getByPlaceholderText(/your.email/i), {
      target: { value: 'a@b.com' },
    });
    fireEvent.change(screen.getByPlaceholderText(/Enter your password/i), {
      target: { value: 'pass123' },
    });
    fireEvent.submit(screen.getByRole('button', { name: /log in/i }).closest('form'));

    await waitFor(() => {
      expect(mockNavigate).toHaveBeenCalledWith('/dashboard');
    });
  });

  it('shows error message on failed login', async () => {
    logIn.mockResolvedValue({ success: false, error: 'Invalid credentials' });
    renderLogin();

    fireEvent.change(screen.getByPlaceholderText(/your.email/i), {
      target: { value: 'a@b.com' },
    });
    fireEvent.change(screen.getByPlaceholderText(/Enter your password/i), {
      target: { value: 'wrong' },
    });
    fireEvent.submit(screen.getByRole('button', { name: /log in/i }).closest('form'));

    await waitFor(() => {
      expect(screen.getByText('Invalid credentials')).toBeInTheDocument();
    });
  });

  it('does not navigate on failed login', async () => {
    logIn.mockResolvedValue({ success: false, error: 'Wrong password' });
    renderLogin();

    fireEvent.submit(screen.getByRole('button', { name: /log in/i }).closest('form'));

    await waitFor(() => {
      expect(logIn).toHaveBeenCalled();
    });
    expect(mockNavigate).not.toHaveBeenCalled();
  });
});
