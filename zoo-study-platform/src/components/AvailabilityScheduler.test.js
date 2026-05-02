import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';

jest.mock('../firebase', () => ({
  auth: {
    currentUser: { uid: 'u1', displayName: 'Alice' },
  },
}));
jest.mock('../services/availability', () => ({
  saveAvailability: jest.fn(),
  getGroupAvailability: jest.fn(),
}));

import { saveAvailability, getGroupAvailability } from '../services/availability';
import AvailabilityScheduler from './AvailabilityScheduler';

beforeEach(() => {
  jest.clearAllMocks();
  jest.useFakeTimers();
  getGroupAvailability.mockResolvedValue({ success: true, availability: [] });
  saveAvailability.mockResolvedValue({ success: true });
});

afterEach(() => {
  jest.useRealTimers();
});

describe('AvailabilityScheduler', () => {
  it('renders the heading', async () => {
    render(<AvailabilityScheduler groupId="g1" memberCount={3} />);
    await waitFor(() => {
      expect(screen.getByText(/Weekly Availability/i)).toBeInTheDocument();
    });
  });

  it('renders all days of the week', async () => {
    render(<AvailabilityScheduler groupId="g1" memberCount={3} />);
    await waitFor(() => {
      ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].forEach((day) => {
        expect(screen.getByText(day)).toBeInTheDocument();
      });
    });
  });

  it('renders all time periods', async () => {
    render(<AvailabilityScheduler groupId="g1" memberCount={3} />);
    await waitFor(() => {
      expect(screen.getByText('Morning')).toBeInTheDocument();
      expect(screen.getByText('Afternoon')).toBeInTheDocument();
      expect(screen.getByText('Evening')).toBeInTheDocument();
    });
  });

  it('renders Save button disabled initially', async () => {
    render(<AvailabilityScheduler groupId="g1" memberCount={3} />);
    await waitFor(() => {
      expect(screen.getByText('Save')).toBeDisabled();
    });
  });

  it('enables Save button after toggling a slot', async () => {
    render(<AvailabilityScheduler groupId="g1" memberCount={3} />);

    await waitFor(() => screen.getByText('Save'));
    const slots = screen.getAllByTitle(/member/i);
    fireEvent.click(slots[0]);

    expect(screen.getByText('Save')).not.toBeDisabled();
  });

  it('toggles slot selection on click', async () => {
    render(<AvailabilityScheduler groupId="g1" memberCount={3} />);

    await waitFor(() => screen.getByText('Save'));
    const slots = screen.getAllByTitle(/member/i);
    fireEvent.click(slots[0]);
    expect(slots[0]).toHaveClass('av-selected');

    fireEvent.click(slots[0]);
    expect(slots[0]).not.toHaveClass('av-selected');
  });

  it('calls saveAvailability on Save click', async () => {
    render(<AvailabilityScheduler groupId="g1" memberCount={3} />);

    await waitFor(() => screen.getByText('Save'));
    const slots = screen.getAllByTitle(/member/i);
    fireEvent.click(slots[0]);

    fireEvent.click(screen.getByText('Save'));

    await waitFor(() => {
      expect(saveAvailability).toHaveBeenCalledWith('g1', 'u1', 'Alice', expect.any(Array));
    });
  });

  it('shows Saved confirmation after saving', async () => {
    render(<AvailabilityScheduler groupId="g1" memberCount={3} />);

    await waitFor(() => screen.getByText('Save'));
    const slots = screen.getAllByTitle(/member/i);
    fireEvent.click(slots[0]);
    fireEvent.click(screen.getByText('Save'));

    await waitFor(() => {
      expect(screen.getByText(/Saved/i)).toBeInTheDocument();
    });
  });

  it('restores user slots from existing availability', async () => {
    getGroupAvailability.mockResolvedValue({
      success: true,
      availability: [
        { userId: 'u1', userName: 'Alice', slots: ['mon-morning'] },
      ],
    });

    render(<AvailabilityScheduler groupId="g1" memberCount={3} />);

    await waitFor(() => {
      const slots = screen.getAllByTitle(/member/i);
      const monMorning = slots.find((s) => s.title === '1 member free');
      expect(monMorning).toBeDefined();
    });
  });

  it('shows count when other members have marked availability', async () => {
    getGroupAvailability.mockResolvedValue({
      success: true,
      availability: [
        { userId: 'u2', userName: 'Bob', slots: ['mon-morning'] },
      ],
    });

    render(<AvailabilityScheduler groupId="g1" memberCount={3} />);

    await waitFor(() => {
      expect(screen.getByText('1')).toBeInTheDocument();
    });
  });

  it('renders the legend', async () => {
    render(<AvailabilityScheduler groupId="g1" memberCount={3} />);
    await waitFor(() => {
      expect(screen.getByText(/^\s*you.re free\s*$/i)).toBeInTheDocument();
    });
  });

  it('loads availability for the given groupId', async () => {
    render(<AvailabilityScheduler groupId="g1" memberCount={3} />);
    await waitFor(() => {
      expect(getGroupAvailability).toHaveBeenCalledWith('g1');
    });
  });
});
