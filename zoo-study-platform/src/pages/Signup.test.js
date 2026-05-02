import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';

jest.mock('../services/auth', () => ({
  signUp: jest.fn(),
}));
jest.mock('react-router-dom', () => ({
  ...jest.requireActual('react-router-dom'),
  useNavigate: jest.fn(),
}));

import { signUp } from '../services/auth';
import { useNavigate } from 'react-router-dom';
import Signup from './Signup';

let mockNavigate;

beforeEach(() => {
  jest.clearAllMocks();
  mockNavigate = jest.fn();
  useNavigate.mockReturnValue(mockNavigate);
  signUp.mockResolvedValue({ success: true });
});

const renderSignup = () => render(<MemoryRouter><Signup /></MemoryRouter>);

const fillForm = ({ name = 'Alice', email = 'a@b.com', password = 'pass123', confirm = 'pass123' } = {}) => {
  fireEvent.change(screen.getByPlaceholderText(/John Doe/i), { target: { value: name } });
  fireEvent.change(screen.getByPlaceholderText(/your.email/i), { target: { value: email } });
  fireEvent.change(screen.getByPlaceholderText(/At least 6 characters/i), { target: { value: password } });
  fireEvent.change(screen.getByPlaceholderText(/Re-enter password/i), { target: { value: confirm } });
};

describe('Signup', () => {
  it('renders the platform title', () => {
    renderSignup();
    expect(screen.getByText(/Zoo Study Platform/i)).toBeInTheDocument();
  });

  it('renders all form fields', () => {
    renderSignup();
    expect(screen.getByPlaceholderText(/John Doe/i)).toBeInTheDocument();
    expect(screen.getByPlaceholderText(/your.email/i)).toBeInTheDocument();
    expect(screen.getByPlaceholderText(/At least 6 characters/i)).toBeInTheDocument();
    expect(screen.getByPlaceholderText(/Re-enter password/i)).toBeInTheDocument();
  });

  it('renders Sign Up button', () => {
    renderSignup();
    expect(screen.getByRole('button', { name: /sign up/i })).toBeInTheDocument();
  });

  it('renders Log In link', () => {
    renderSignup();
    expect(screen.getByText('Log In')).toBeInTheDocument();
  });

  it('navigates to /login when Log In is clicked', () => {
    renderSignup();
    fireEvent.click(screen.getByText('Log In'));
    expect(mockNavigate).toHaveBeenCalledWith('/login');
  });

  it('shows error when passwords do not match', async () => {
    renderSignup();
    fillForm({ password: 'pass123', confirm: 'different' });
    fireEvent.submit(screen.getByRole('button', { name: /sign up/i }).closest('form'));

    await waitFor(() => {
      expect(screen.getByText(/Passwords do not match/i)).toBeInTheDocument();
    });
    expect(signUp).not.toHaveBeenCalled();
  });

  it('shows error when password is too short', async () => {
    renderSignup();
    fillForm({ password: 'abc', confirm: 'abc' });
    fireEvent.submit(screen.getByRole('button', { name: /sign up/i }).closest('form'));

    await waitFor(() => {
      expect(screen.getByText(/at least 6 characters/i)).toBeInTheDocument();
    });
    expect(signUp).not.toHaveBeenCalled();
  });

  it('calls signUp with correct args on valid submit', async () => {
    renderSignup();
    fillForm();
    fireEvent.submit(screen.getByRole('button', { name: /sign up/i }).closest('form'));

    await waitFor(() => {
      expect(signUp).toHaveBeenCalledWith('a@b.com', 'pass123', 'Alice');
    });
  });

  it('navigates to /dashboard on successful signup', async () => {
    renderSignup();
    fillForm();
    fireEvent.submit(screen.getByRole('button', { name: /sign up/i }).closest('form'));

    await waitFor(() => {
      expect(mockNavigate).toHaveBeenCalledWith('/dashboard');
    });
  });

  it('shows error message on failed signup', async () => {
    signUp.mockResolvedValue({ success: false, error: 'Email already in use' });
    renderSignup();
    fillForm();
    fireEvent.submit(screen.getByRole('button', { name: /sign up/i }).closest('form'));

    await waitFor(() => {
      expect(screen.getByText('Email already in use')).toBeInTheDocument();
    });
  });

  it('does not navigate on failed signup', async () => {
    signUp.mockResolvedValue({ success: false, error: 'Error' });
    renderSignup();
    fillForm();
    fireEvent.submit(screen.getByRole('button', { name: /sign up/i }).closest('form'));

    await waitFor(() => {
      expect(signUp).toHaveBeenCalled();
    });
    expect(mockNavigate).not.toHaveBeenCalled();
  });
});
