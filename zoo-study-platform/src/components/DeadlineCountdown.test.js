import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';

jest.mock('../firebase', () => ({
  auth: {
    currentUser: { uid: 'u1', displayName: 'Alice' },
  },
}));
jest.mock('../services/deadlines', () => ({
  addDeadline: jest.fn(),
  getDeadlines: jest.fn(),
  deleteDeadline: jest.fn(),
}));

import { addDeadline, getDeadlines, deleteDeadline } from '../services/deadlines';
import DeadlineCountdown from './DeadlineCountdown';

const futureDate = new Date(Date.now() + 10 * 24 * 60 * 60 * 1000); // 10 days from now
const soonDate = new Date(Date.now() + 2 * 24 * 60 * 60 * 1000);   // 2 days from now
const pastDate = new Date(Date.now() - 24 * 60 * 60 * 1000);         // 1 day ago

const mockDeadlines = [
  { id: 'd1', title: 'Final Exam', date: futureDate },
];

beforeEach(() => {
  jest.clearAllMocks();
  getDeadlines.mockResolvedValue({ success: true, deadlines: mockDeadlines });
  addDeadline.mockResolvedValue({ success: true, id: 'd2' });
  deleteDeadline.mockResolvedValue({ success: true });
});

describe('DeadlineCountdown', () => {
  it('renders nothing when no deadlines and user is not creator', async () => {
    getDeadlines.mockResolvedValue({ success: true, deadlines: [] });

    const { container } = render(<DeadlineCountdown groupId="g1" isCreator={false} />);

    await waitFor(() => {
      expect(container).toBeEmptyDOMElement();
    });
  });

  it('renders deadlines section heading', async () => {
    render(<DeadlineCountdown groupId="g1" isCreator={false} />);

    await waitFor(() => {
      expect(screen.getByText(/Deadlines & Exams/i)).toBeInTheDocument();
    });
  });

  it('renders deadline title', async () => {
    render(<DeadlineCountdown groupId="g1" isCreator={false} />);

    await waitFor(() => {
      expect(screen.getByText('Final Exam')).toBeInTheDocument();
    });
  });

  it('shows Add button for creator', async () => {
    render(<DeadlineCountdown groupId="g1" isCreator={true} />);

    await waitFor(() => {
      expect(screen.getByText('+ Add')).toBeInTheDocument();
    });
  });

  it('does not show Add button for non-creator', async () => {
    render(<DeadlineCountdown groupId="g1" isCreator={false} />);

    await waitFor(() => {
      expect(screen.queryByText('+ Add')).not.toBeInTheDocument();
    });
  });

  it('toggles form visibility when Add button clicked', async () => {
    render(<DeadlineCountdown groupId="g1" isCreator={true} />);

    await waitFor(() => screen.getByText('+ Add'));
    fireEvent.click(screen.getByText('+ Add'));

    expect(screen.getByText('Cancel')).toBeInTheDocument();
    expect(screen.getByPlaceholderText(/Final Exam/i)).toBeInTheDocument();
  });

  it('adds a deadline when form is submitted', async () => {
    render(<DeadlineCountdown groupId="g1" isCreator={true} />);

    await waitFor(() => screen.getByText('+ Add'));
    fireEvent.click(screen.getByText('+ Add'));

    fireEvent.change(screen.getByPlaceholderText(/Final Exam/i), {
      target: { value: 'Midterm' },
    });
    fireEvent.change(screen.getByDisplayValue(''), {
      target: { value: '2025-12-01T10:00' },
    });

    fireEvent.click(screen.getByText('Add Deadline'));

    await waitFor(() => {
      expect(addDeadline).toHaveBeenCalledWith('g1', 'Midterm', '2025-12-01T10:00', 'u1', 'Alice');
    });
  });

  it('does not submit when title or date is empty', async () => {
    render(<DeadlineCountdown groupId="g1" isCreator={true} />);

    await waitFor(() => screen.getByText('+ Add'));
    fireEvent.click(screen.getByText('+ Add'));

    const addBtn = screen.getByText('Add Deadline');
    expect(addBtn).toBeDisabled();
  });

  it('shows delete button for creator', async () => {
    render(<DeadlineCountdown groupId="g1" isCreator={true} />);

    await waitFor(() => {
      expect(screen.getByTitle('Remove deadline')).toBeInTheDocument();
    });
  });

  it('deletes deadline when delete button clicked', async () => {
    render(<DeadlineCountdown groupId="g1" isCreator={true} />);

    await waitFor(() => screen.getByTitle('Remove deadline'));
    fireEvent.click(screen.getByTitle('Remove deadline'));

    await waitFor(() => {
      expect(deleteDeadline).toHaveBeenCalledWith('g1', 'd1');
    });
  });

  it('shows urgent state for deadlines within 3 days', async () => {
    getDeadlines.mockResolvedValue({
      success: true,
      deadlines: [{ id: 'd1', title: 'Urgent Exam', date: soonDate }],
    });

    render(<DeadlineCountdown groupId="g1" isCreator={false} />);

    await waitFor(() => {
      const card = screen.getByText('Urgent Exam').closest('.deadline-card');
      expect(card).toHaveClass('urgent');
    });
  });

  it('shows passed state for past deadlines', async () => {
    getDeadlines.mockResolvedValue({
      success: true,
      deadlines: [{ id: 'd1', title: 'Old Exam', date: pastDate }],
    });

    render(<DeadlineCountdown groupId="g1" isCreator={false} />);

    await waitFor(() => {
      expect(screen.getByText('Passed')).toBeInTheDocument();
    });
  });

  it('shows empty state message for creator with no deadlines', async () => {
    getDeadlines.mockResolvedValue({ success: true, deadlines: [] });

    render(<DeadlineCountdown groupId="g1" isCreator={true} />);

    await waitFor(() => {
      expect(screen.getByText(/No deadlines yet/i)).toBeInTheDocument();
    });
  });
});
