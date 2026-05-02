import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import Sidebar from './Sidebar';

const renderSidebar = (initialPath = '/dashboard') =>
  render(
    <MemoryRouter initialEntries={[initialPath]}>
      <Sidebar />
    </MemoryRouter>
  );

describe('Sidebar', () => {
  it('renders all navigation items', () => {
    renderSidebar();
    expect(screen.getByText('Dashboard')).toBeInTheDocument();
    expect(screen.getByText('Study Groups')).toBeInTheDocument();
    expect(screen.getByText('Friends')).toBeInTheDocument();
  });

  it('renders the Features heading', () => {
    renderSidebar();
    expect(screen.getByText('Features')).toBeInTheDocument();
  });

  it('applies active class to Dashboard when on /dashboard', () => {
    renderSidebar('/dashboard');
    const dashboardItem = screen.getByText('Dashboard').closest('.sidebar-item');
    expect(dashboardItem).toHaveClass('active');
  });

  it('applies active class to Friends when on /friends', () => {
    renderSidebar('/friends');
    const friendsItem = screen.getByText('Friends').closest('.sidebar-item');
    expect(friendsItem).toHaveClass('active');
  });

  it('applies active class to Study Groups when on /groups', () => {
    renderSidebar('/groups');
    const groupsItem = screen.getByText('Study Groups').closest('.sidebar-item');
    expect(groupsItem).toHaveClass('active');
  });

  it('renders icons for each menu item', () => {
    renderSidebar();
    expect(screen.getByText('🏠')).toBeInTheDocument();
    expect(screen.getByText('📚')).toBeInTheDocument();
    expect(screen.getByText('👥')).toBeInTheDocument();
  });

  it('nav items are clickable', () => {
    renderSidebar();
    const dashboardItem = screen.getByText('Dashboard').closest('.sidebar-item');
    expect(() => fireEvent.click(dashboardItem)).not.toThrow();
  });
});
