jest.mock('../firebase', () => ({
  auth: { currentUser: { uid: 'u1', displayName: 'Alice' } },
}));

jest.mock('react-router-dom', () => ({
  ...jest.requireActual('react-router-dom'),
  useParams: jest.fn(),
  useNavigate: jest.fn(),
}));

jest.mock('../services/groups', () => ({
  getGroupById: jest.fn(),
  leaveGroup: jest.fn(),
  editGroup: jest.fn(),
  deleteGroup: jest.fn(),
}));

jest.mock('../components/Header', () => () => <div data-testid="header" />);
jest.mock('../components/Sidebar', () => () => <div data-testid="sidebar" />);
jest.mock('../components/ChatBox', () => ({ groupId }) => (
  <div data-testid="chatbox">{groupId}</div>
));
jest.mock('../components/FileManagement', () => ({ groupId }) => (
  <div data-testid="file-management">{groupId}</div>
));
jest.mock('../components/InviteFriendsModal', () => ({ isOpen, onClose }) =>
  isOpen ? (
    <div data-testid="invite-modal">
      <button onClick={onClose}>Close</button>
    </div>
  ) : null,
);
jest.mock('../components/DeadlineCountdown', () => () => (
  <div data-testid="deadline-countdown" />
));
jest.mock('../components/AvailabilityScheduler', () => () => (
  <div data-testid="availability-scheduler" />
));

import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { useParams, useNavigate } from 'react-router-dom';
import { getGroupById, leaveGroup, editGroup, deleteGroup } from '../services/groups';
import GroupDetail from './GroupDetail';

const mockGroup = {
  id: 'g1',
  name: 'CS Study Group',
  subject: 'Computer Science',
  description: 'A CS study group',
  memberCount: 2,
  createdByName: 'Alice',
  createdBy: 'u1',
  members: ['u1', 'u2'],
  memberNames: ['Alice', 'Bob'],
  private: false,
};

let mockNavigate;

const renderGroupDetail = () =>
  render(
    <MemoryRouter>
      <GroupDetail />
    </MemoryRouter>,
  );

beforeEach(() => {
  jest.clearAllMocks();
  useParams.mockReturnValue({ groupId: 'g1' });
  mockNavigate = jest.fn();
  useNavigate.mockReturnValue(mockNavigate);
  getGroupById.mockResolvedValue({ success: true, group: mockGroup });
  leaveGroup.mockResolvedValue({ success: true });
  editGroup.mockResolvedValue({ success: true });
  deleteGroup.mockResolvedValue({ success: true });
});

// ─── 1. Shows loading initially ───────────────────────────────────────────────
test('shows loading state initially', () => {
  // Keep the promise pending so loading stays true
  getGroupById.mockReturnValue(new Promise(() => {}));
  renderGroupDetail();
  expect(screen.getByText(/loading group/i)).toBeInTheDocument();
});

// ─── 2. Shows group name after loading ────────────────────────────────────────
test('shows group name after loading', async () => {
  renderGroupDetail();
  await waitFor(() => expect(screen.getByText('CS Study Group')).toBeInTheDocument());
});

// ─── 3. Shows group subject badge ─────────────────────────────────────────────
test('shows group subject badge', async () => {
  renderGroupDetail();
  await waitFor(() => expect(screen.getByText('Computer Science')).toBeInTheDocument());
});

// ─── 4. Shows member count ────────────────────────────────────────────────────
test('shows member count', async () => {
  renderGroupDetail();
  await waitFor(() => expect(screen.getByText(/2 members/)).toBeInTheDocument());
});

// ─── 5. Shows member names list ───────────────────────────────────────────────
test('shows member names list', async () => {
  renderGroupDetail();
  await waitFor(() => {
    expect(screen.getByText('Alice')).toBeInTheDocument();
    expect(screen.getByText('Bob')).toBeInTheDocument();
  });
});

// ─── 6. Shows creator badge on creator member ─────────────────────────────────
test('shows creator badge on creator member', async () => {
  renderGroupDetail();
  await waitFor(() => expect(screen.getByText('Creator')).toBeInTheDocument());
});

// ─── 7. Shows "You" badge on current user ─────────────────────────────────────
test('shows You badge on current user', async () => {
  renderGroupDetail();
  await waitFor(() => expect(screen.getByText('You')).toBeInTheDocument());
});

// ─── 8. Navigates to /groups when back button clicked ─────────────────────────
test('navigates to /groups when back button clicked', async () => {
  renderGroupDetail();
  await waitFor(() => screen.getByText('CS Study Group'));
  fireEvent.click(screen.getByText(/back to groups/i));
  expect(mockNavigate).toHaveBeenCalledWith('/groups');
});

// ─── 9. Navigates to /groups when group not found ─────────────────────────────
test('navigates to /groups when group not found', async () => {
  getGroupById.mockResolvedValue({ success: false });
  renderGroupDetail();
  await waitFor(() => expect(mockNavigate).toHaveBeenCalledWith('/groups'));
});

// ─── 10. Renders AvailabilityScheduler in members tab ─────────────────────────
test('renders AvailabilityScheduler in members tab', async () => {
  renderGroupDetail();
  await waitFor(() =>
    expect(screen.getByTestId('availability-scheduler')).toBeInTheDocument(),
  );
});

// ─── 11. Opens invite modal when Invite Friends clicked ───────────────────────
test('opens invite modal when Invite Friends clicked', async () => {
  renderGroupDetail();
  await waitFor(() => screen.getByText('CS Study Group'));
  fireEvent.click(screen.getByText(/invite friends/i));
  expect(screen.getByTestId('invite-modal')).toBeInTheDocument();
});

// ─── 12. Closes invite modal ──────────────────────────────────────────────────
test('closes invite modal when Close clicked', async () => {
  renderGroupDetail();
  await waitFor(() => screen.getByText('CS Study Group'));
  fireEvent.click(screen.getByText(/invite friends/i));
  expect(screen.getByTestId('invite-modal')).toBeInTheDocument();
  fireEvent.click(screen.getByText('Close'));
  expect(screen.queryByTestId('invite-modal')).not.toBeInTheDocument();
});

// ─── 13. Switches to Chat tab and shows ChatBox ───────────────────────────────
test('switches to Chat tab and shows ChatBox', async () => {
  renderGroupDetail();
  await waitFor(() => screen.getByText('CS Study Group'));
  fireEvent.click(screen.getByText(/💬 Chat/));
  expect(screen.getByTestId('chatbox')).toBeInTheDocument();
  expect(screen.getByTestId('chatbox').textContent).toBe('g1');
});

// ─── 14. Switches to Files tab and shows FileManagement for member ────────────
test('switches to Files tab and shows FileManagement for member', async () => {
  renderGroupDetail();
  await waitFor(() => screen.getByText('CS Study Group'));
  fireEvent.click(screen.getByText(/📁 Files/));
  expect(screen.getByTestId('file-management')).toBeInTheDocument();
  expect(screen.getByTestId('file-management').textContent).toBe('g1');
});

// ─── 15. Shows "Join the group to access files" for non-member ────────────────
test('shows join message on Files tab for non-member', async () => {
  const nonMemberGroup = {
    ...mockGroup,
    members: ['u2', 'u3'],
    memberNames: ['Bob', 'Charlie'],
    createdBy: 'u2',
  };
  getGroupById.mockResolvedValue({ success: true, group: nonMemberGroup });
  renderGroupDetail();
  await waitFor(() => screen.getByText('CS Study Group'));
  fireEvent.click(screen.getByText(/📁 Files/));
  expect(screen.getByText(/join the group to access files/i)).toBeInTheDocument();
  expect(screen.queryByTestId('file-management')).not.toBeInTheDocument();
});

// ─── 16. Creator sees Edit Group button ───────────────────────────────────────
test('creator sees Edit Group button', async () => {
  renderGroupDetail();
  await waitFor(() => screen.getByText('CS Study Group'));
  expect(screen.getByText(/edit group/i)).toBeInTheDocument();
});

// ─── 17. Opens edit modal when Edit Group clicked ─────────────────────────────
test('opens edit modal when Edit Group clicked', async () => {
  renderGroupDetail();
  await waitFor(() => screen.getByText('CS Study Group'));
  fireEvent.click(screen.getByText(/edit group/i));
  expect(screen.getByText('Edit Group Details')).toBeInTheDocument();
});

// ─── 18. Edit modal has name, subject, description inputs ─────────────────────
test('edit modal has name, subject, description inputs pre-filled', async () => {
  renderGroupDetail();
  await waitFor(() => screen.getByText('CS Study Group'));
  fireEvent.click(screen.getByText(/edit group/i));

  expect(screen.getByDisplayValue('CS Study Group')).toBeInTheDocument();
  expect(screen.getByDisplayValue('Computer Science')).toBeInTheDocument();
  expect(screen.getByDisplayValue('A CS study group')).toBeInTheDocument();
});

// ─── 19. Submits edit form and calls editGroup ────────────────────────────────
test('submits edit form and calls editGroup with correct data', async () => {
  renderGroupDetail();
  await waitFor(() => screen.getByText('CS Study Group'));
  fireEvent.click(screen.getByText(/edit group/i));

  const nameInput = screen.getByDisplayValue('CS Study Group');
  fireEvent.change(nameInput, { target: { value: 'Updated Group' } });

  fireEvent.click(screen.getByText('Save Changes'));

  await waitFor(() =>
    expect(editGroup).toHaveBeenCalledWith('g1', {
      name: 'Updated Group',
      subject: 'Computer Science',
      description: 'A CS study group',
      private: false,
    }),
  );
});

// ─── 20. Shows success message after edit ─────────────────────────────────────
test('shows success message after successful edit', async () => {
  renderGroupDetail();
  await waitFor(() => screen.getByText('CS Study Group'));
  fireEvent.click(screen.getByText(/edit group/i));
  fireEvent.click(screen.getByText('Save Changes'));

  await waitFor(() =>
    expect(screen.getByText(/group information updated/i)).toBeInTheDocument(),
  );
});

// ─── 21. Closes edit modal after successful edit ──────────────────────────────
test('closes edit modal after successful edit', async () => {
  renderGroupDetail();
  await waitFor(() => screen.getByText('CS Study Group'));
  fireEvent.click(screen.getByText(/edit group/i));
  expect(screen.getByText('Edit Group Details')).toBeInTheDocument();

  fireEvent.click(screen.getByText('Save Changes'));

  await waitFor(() =>
    expect(screen.queryByText('Edit Group Details')).not.toBeInTheDocument(),
  );
});

// ─── 22. Delete group first click shows confirm message ───────────────────────
test('first delete click shows confirmation message', async () => {
  renderGroupDetail();
  await waitFor(() => screen.getByText('CS Study Group'));
  fireEvent.click(screen.getByText(/delete group/i));

  await waitFor(() =>
    expect(
      screen.getByText(/click delete again to confirm/i),
    ).toBeInTheDocument(),
  );
  expect(screen.getByText('Confirm Delete')).toBeInTheDocument();
});

// ─── 23. Second delete click calls deleteGroup and navigates to /groups ───────
test('second delete click calls deleteGroup and navigates to /groups', async () => {
  renderGroupDetail();
  await waitFor(() => screen.getByText('CS Study Group'));

  fireEvent.click(screen.getByText(/delete group/i));
  await waitFor(() => screen.getByText('Confirm Delete'));

  fireEvent.click(screen.getByText('Confirm Delete'));

  await waitFor(() => {
    expect(deleteGroup).toHaveBeenCalledWith('g1');
    expect(mockNavigate).toHaveBeenCalledWith('/groups');
  });
});

// ─── 24. Leave group first click shows confirm message ────────────────────────
test('leave group first click shows confirmation message for non-creator member', async () => {
  const nonCreatorGroup = {
    ...mockGroup,
    createdBy: 'u2',
    createdByName: 'Bob',
  };
  getGroupById.mockResolvedValue({ success: true, group: nonCreatorGroup });
  renderGroupDetail();
  await waitFor(() => screen.getByText('CS Study Group'));

  fireEvent.click(screen.getByText(/leave group/i));

  await waitFor(() =>
    expect(
      screen.getByText(/click leave again to confirm/i),
    ).toBeInTheDocument(),
  );
  expect(screen.getByText('Confirm Leave')).toBeInTheDocument();
});

// ─── 25. Second leave click calls leaveGroup and navigates ────────────────────
test('second leave click calls leaveGroup and navigates to /groups', async () => {
  const nonCreatorGroup = {
    ...mockGroup,
    createdBy: 'u2',
    createdByName: 'Bob',
  };
  getGroupById.mockResolvedValue({ success: true, group: nonCreatorGroup });
  renderGroupDetail();
  await waitFor(() => screen.getByText('CS Study Group'));

  fireEvent.click(screen.getByText(/leave group/i));
  await waitFor(() => screen.getByText('Confirm Leave'));

  fireEvent.click(screen.getByText('Confirm Leave'));

  await waitFor(() => {
    expect(leaveGroup).toHaveBeenCalledWith('g1', 'u1');
    expect(mockNavigate).toHaveBeenCalledWith('/groups');
  });
});

// ─── 26. Private badge shown when group.private = true ────────────────────────
test('shows Private badge when group is private', async () => {
  const privateGroup = { ...mockGroup, private: true };
  getGroupById.mockResolvedValue({ success: true, group: privateGroup });
  renderGroupDetail();
  await waitFor(() => expect(screen.getByText('Private')).toBeInTheDocument());
});

// ─── 27. Non-member sees "You are not a member" badge ─────────────────────────
test('non-member sees You are not a member badge', async () => {
  const nonMemberGroup = {
    ...mockGroup,
    members: ['u2', 'u3'],
    memberNames: ['Bob', 'Charlie'],
    createdBy: 'u2',
  };
  getGroupById.mockResolvedValue({ success: true, group: nonMemberGroup });
  renderGroupDetail();
  await waitFor(() =>
    expect(screen.getByText(/you are not a member/i)).toBeInTheDocument(),
  );
});
