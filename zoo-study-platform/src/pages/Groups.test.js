import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';

jest.mock('../firebase', () => ({
  auth: { currentUser: { uid: 'u1', displayName: 'Alice' } },
}));
jest.mock('../services/groups', () => ({
  getAllGroups: jest.fn(),
  getUserGroups: jest.fn(),
  createGroup: jest.fn(),
  joinGroup: jest.fn(),
}));
jest.mock('react-router-dom', () => ({
  ...jest.requireActual('react-router-dom'),
  useNavigate: jest.fn(),
}));
jest.mock('../components/Header', () => () => <div data-testid="header" />);
jest.mock('../components/Sidebar', () => () => <div data-testid="sidebar" />);

import { getAllGroups, getUserGroups, createGroup, joinGroup } from '../services/groups';
import { useNavigate } from 'react-router-dom';
import Groups from './Groups';

const mockGroup = {
  id: 'g1',
  name: 'CS Study Group',
  subject: 'Computer Science',
  description: 'A CS study group',
  memberCount: 3,
  createdByName: 'Alice',
  createdAt: { seconds: 1000 },
};

const mockMyGroup = {
  id: 'g2',
  name: 'My Math Group',
  subject: 'Mathematics',
  description: 'My math group',
  memberCount: 2,
  createdByName: 'Alice',
  createdAt: { seconds: 2000 },
};

let mockNavigate;

beforeEach(() => {
  jest.clearAllMocks();
  mockNavigate = jest.fn();
  useNavigate.mockReturnValue(mockNavigate);
  getAllGroups.mockResolvedValue({ success: true, groups: [mockGroup] });
  getUserGroups.mockResolvedValue({ success: true, groups: [mockMyGroup] });
  createGroup.mockResolvedValue({ success: true, groupId: 'g3' });
  joinGroup.mockResolvedValue({ success: true });
});

const renderGroups = () => render(<MemoryRouter><Groups /></MemoryRouter>);

describe('Groups', () => {
  it('renders header and sidebar', async () => {
    renderGroups();
    expect(screen.getByTestId('header')).toBeInTheDocument();
    expect(screen.getByTestId('sidebar')).toBeInTheDocument();
  });

  it('renders Study Groups heading', async () => {
    renderGroups();
    expect(screen.getByText('Study Groups')).toBeInTheDocument();
  });

  it('shows loading initially', () => {
    renderGroups();
    expect(screen.getByText('Loading groups...')).toBeInTheDocument();
  });

  it('shows groups after loading', async () => {
    renderGroups();
    await waitFor(() => {
      expect(screen.getByText('CS Study Group')).toBeInTheDocument();
    });
  });

  it('renders All Groups and My Groups tabs', async () => {
    renderGroups();
    await waitFor(() => {
      expect(screen.getByText(/All Groups/i)).toBeInTheDocument();
      expect(screen.getByText(/My Groups/i)).toBeInTheDocument();
    });
  });

  it('navigates to group detail when group card is clicked', async () => {
    renderGroups();
    await waitFor(() => screen.getByText('CS Study Group'));
    fireEvent.click(screen.getByText('CS Study Group').closest('.group-card'));
    expect(mockNavigate).toHaveBeenCalledWith('/groups/g1');
  });

  it('shows Join Group button for groups user is not in', async () => {
    renderGroups();
    await waitFor(() => {
      expect(screen.getByText('Join Group')).toBeInTheDocument();
    });
  });

  it('calls joinGroup when Join Group button is clicked', async () => {
    renderGroups();
    await waitFor(() => screen.getByText('Join Group'));
    fireEvent.click(screen.getByText('Join Group'));
    await waitFor(() => {
      expect(joinGroup).toHaveBeenCalledWith('g1', 'u1', 'Alice');
    });
  });

  it('shows success message after joining a group', async () => {
    renderGroups();
    await waitFor(() => screen.getByText('Join Group'));
    fireEvent.click(screen.getByText('Join Group'));
    await waitFor(() => {
      expect(screen.getByText(/Successfully joined/i)).toBeInTheDocument();
    });
  });

  it('shows error message when joining fails', async () => {
    joinGroup.mockResolvedValue({ success: false, error: 'Already a member' });
    renderGroups();
    await waitFor(() => screen.getByText('Join Group'));
    fireEvent.click(screen.getByText('Join Group'));
    await waitFor(() => {
      expect(screen.getByText(/Already a member/i)).toBeInTheDocument();
    });
  });

  it('shows + Create Group button', async () => {
    renderGroups();
    expect(screen.getByText('+ Create Group')).toBeInTheDocument();
  });

  it('opens create modal when Create Group is clicked', async () => {
    renderGroups();
    fireEvent.click(screen.getByText('+ Create Group'));
    expect(screen.getByText('Create New Study Group')).toBeInTheDocument();
  });

  it('closes create modal when close button is clicked', async () => {
    renderGroups();
    fireEvent.click(screen.getByText('+ Create Group'));
    fireEvent.click(screen.getByText('×'));
    expect(screen.queryByText('Create New Study Group')).not.toBeInTheDocument();
  });

  it('closes create modal when overlay is clicked', async () => {
    renderGroups();
    fireEvent.click(screen.getByText('+ Create Group'));
    const overlay = document.querySelector('.modal-overlay');
    fireEvent.click(overlay);
    expect(screen.queryByText('Create New Study Group')).not.toBeInTheDocument();
  });

  it('submits create group form with correct data', async () => {
    renderGroups();
    fireEvent.click(screen.getByText('+ Create Group'));

    fireEvent.change(screen.getByPlaceholderText(/CS401/i), {
      target: { value: 'New Group' },
    });
    fireEvent.change(screen.getByPlaceholderText(/Computer Science 401/i), {
      target: { value: 'CS' },
    });
    fireEvent.change(screen.getByPlaceholderText(/What is this group about/i), {
      target: { value: 'A test group' },
    });
    fireEvent.submit(screen.getByText('Create Group').closest('form'));

    await waitFor(() => {
      expect(createGroup).toHaveBeenCalledWith(
        { name: 'New Group', subject: 'CS', description: 'A test group' },
        'u1',
        'Alice'
      );
    });
  });

  it('closes modal after successful group creation', async () => {
    renderGroups();
    fireEvent.click(screen.getByText('+ Create Group'));

    fireEvent.change(screen.getByPlaceholderText(/CS401/i), { target: { value: 'New Group' } });
    fireEvent.change(screen.getByPlaceholderText(/Computer Science 401/i), { target: { value: 'CS' } });
    fireEvent.change(screen.getByPlaceholderText(/What is this group about/i), { target: { value: 'Desc' } });
    fireEvent.submit(screen.getByText('Create Group').closest('form'));

    await waitFor(() => {
      expect(screen.queryByText('Create New Study Group')).not.toBeInTheDocument();
    });
  });

  it('shows error when group creation fails', async () => {
    createGroup.mockResolvedValue({ success: false, error: 'Name already taken' });
    renderGroups();
    fireEvent.click(screen.getByText('+ Create Group'));

    fireEvent.change(screen.getByPlaceholderText(/CS401/i), { target: { value: 'New Group' } });
    fireEvent.change(screen.getByPlaceholderText(/Computer Science 401/i), { target: { value: 'CS' } });
    fireEvent.change(screen.getByPlaceholderText(/What is this group about/i), { target: { value: 'Desc' } });
    fireEvent.submit(screen.getByText('Create Group').closest('form'));

    await waitFor(() => {
      expect(screen.getByText('Name already taken')).toBeInTheDocument();
    });
  });

  it('toggles search panel when Search button is clicked', async () => {
    renderGroups();
    const searchBtn = screen.getByText(/🔍 Search/i);
    fireEvent.click(searchBtn);
    expect(screen.getByPlaceholderText(/Search groups/i)).toBeInTheDocument();
  });

  it('filters groups by search query', async () => {
    getAllGroups.mockResolvedValue({
      success: true,
      groups: [
        mockGroup,
        { ...mockGroup, id: 'g2', name: 'Math Study', subject: 'Math', description: 'Math group' },
      ],
    });
    renderGroups();
    await waitFor(() => screen.getByText('CS Study Group'));

    fireEvent.click(screen.getByText(/🔍 Search/i));
    fireEvent.change(screen.getByPlaceholderText(/Search groups/i), {
      target: { value: 'math' },
    });

    await waitFor(() => {
      expect(screen.queryByText('CS Study Group')).not.toBeInTheDocument();
      expect(screen.getByText('Math Study')).toBeInTheDocument();
    });
  });

  it('switches to My Groups tab', async () => {
    renderGroups();
    await waitFor(() => screen.getByText(/My Groups/i));
    fireEvent.click(screen.getByText(/My Groups/i));
    await waitFor(() => {
      expect(screen.getByText('My Math Group')).toBeInTheDocument();
    });
  });

  it('shows Joined button for groups user is already in', async () => {
    getAllGroups.mockResolvedValue({ success: true, groups: [mockMyGroup] });
    getUserGroups.mockResolvedValue({ success: true, groups: [mockMyGroup] });
    renderGroups();
    await waitFor(() => {
      expect(screen.getByText('✓ Joined')).toBeInTheDocument();
    });
  });

  it('shows empty state when no groups', async () => {
    getAllGroups.mockResolvedValue({ success: true, groups: [] });
    getUserGroups.mockResolvedValue({ success: true, groups: [] });
    renderGroups();
    await waitFor(() => {
      expect(screen.getByText(/No groups yet/i)).toBeInTheDocument();
    });
  });

  it('shows empty state for My Groups tab with no groups', async () => {
    getUserGroups.mockResolvedValue({ success: true, groups: [] });
    renderGroups();
    await waitFor(() => screen.getByText(/My Groups/i));
    fireEvent.click(screen.getByText(/My Groups/i));
    await waitFor(() => {
      expect(screen.getByText(/haven't joined any groups/i)).toBeInTheDocument();
    });
  });
});
