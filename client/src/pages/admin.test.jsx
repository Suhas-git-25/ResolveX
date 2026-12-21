import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import AdminDashboard from './AdminDashboard.jsx';
import AdminIssueManagement from './AdminIssueManagement.jsx';
import IssueStatusSelector from '../components/admin/IssueStatusSelector.jsx';
import IssuePrioritySelector from '../components/admin/IssuePrioritySelector.jsx';
import IssueAssignment from '../components/admin/IssueAssignment.jsx';
import { AdminRoute } from '../components/AuthRoutes.jsx';

const mockUseAuth = vi.fn(() => ({
  status: 'authenticated',
  user: { id: 'admin-1', name: 'Ada Admin', role: 'admin' },
}));

vi.mock('../auth/AuthContext.jsx', () => ({
  useAuth: () => mockUseAuth(),
}));

const mockGetAdminDashboard = vi.fn();
const mockListAdminIssues = vi.fn();
const mockUpdateAdminIssueStatus = vi.fn();
const mockUpdateAdminIssuePriority = vi.fn();
const mockAssignAdminIssue = vi.fn();
const mockUpdateAdminIssueDepartment = vi.fn();

vi.mock('../services/adminApi.js', () => ({
  getAdminDashboard: (...args) => mockGetAdminDashboard(...args),
  listAdminIssues: (...args) => mockListAdminIssues(...args),
  updateAdminIssueStatus: (...args) => mockUpdateAdminIssueStatus(...args),
  updateAdminIssuePriority: (...args) => mockUpdateAdminIssuePriority(...args),
  assignAdminIssue: (...args) => mockAssignAdminIssue(...args),
  updateAdminIssueDepartment: (...args) => mockUpdateAdminIssueDepartment(...args),
}));

const sampleDashboard = {
  summary: {
    total: 8,
    open: 2,
    underReview: 2,
    inProgress: 1,
    resolved: 2,
    rejected: 1,
    highAndUrgent: 3,
  },
  breakdowns: {
    byStatus: { open: 2, under_review: 2, in_progress: 1, resolved: 2, rejected: 1 },
    byPriority: { low: 2, medium: 3, high: 2, urgent: 1 },
    byCategory: { infrastructure: 2, network: 2, cleanliness: 1, electrical: 1, water: 1, safety: 1, other: 0 },
  },
  recentlyReported: [
    {
      _id: 'iss-1',
      title: 'Broken elevator in Hall A',
      category: 'infrastructure',
      status: 'open',
      priority: 'urgent',
      reporter: { name: 'Sam Reporter' },
      createdAt: '2026-01-10T10:00:00.000Z',
    },
  ],
  recentlyResolved: [
    {
      _id: 'iss-2',
      title: 'Restored Wi-Fi on 3rd floor',
      category: 'network',
      status: 'resolved',
      priority: 'high',
      reporter: { name: 'Pat User' },
      resolvedAt: '2026-01-11T10:00:00.000Z',
    },
  ],
};

describe('Phase 4 Admin UI', () => {
  it('1 & 2. AdminDashboard renders loading state then backend-fetched statistics and charts', async () => {
    let resolveDashboard;
    mockGetAdminDashboard.mockReturnValue(new Promise(resolve => { resolveDashboard = resolve; }));

    render(
      <MemoryRouter initialEntries={['/admin']}>
        <AdminDashboard />
      </MemoryRouter>,
    );

    expect(screen.getByRole('status')).toHaveTextContent(/loading dashboard statistics/i);
    resolveDashboard(sampleDashboard);

    await waitFor(() => {
      const totalCard = screen.getByText('Total Reported').closest('article');
      expect(within(totalCard).getByText('8')).toBeInTheDocument();
      const urgentCard = screen.getByText('High & Urgent').closest('article');
      expect(within(urgentCard).getByText('3')).toBeInTheDocument();
    });
    expect(screen.getByRole('img', { name: /status distribution chart/i })).toBeInTheDocument();
    expect(screen.getByText('Broken elevator in Hall A')).toBeInTheDocument();
    expect(screen.getByText('Restored Wi-Fi on 3rd floor')).toBeInTheDocument();
    expect(mockGetAdminDashboard).toHaveBeenCalledTimes(1);
  });

  it('7. AdminDashboard displays error state and allows retrying', async () => {
    mockGetAdminDashboard.mockRejectedValueOnce(new Error('Database unavailable'));
    mockGetAdminDashboard.mockResolvedValueOnce(sampleDashboard);

    render(
      <MemoryRouter initialEntries={['/admin']}>
        <AdminDashboard />
      </MemoryRouter>,
    );

    expect(await screen.findByRole('alert')).toHaveTextContent('Database unavailable');
    fireEvent.click(screen.getByRole('button', { name: /try again/i }));
    expect(await screen.findByText('Broken elevator in Hall A')).toBeInTheDocument();
  });

  it('3. AdminRoute blocks normal users and redirects them away from /admin', () => {
    mockUseAuth.mockReturnValue({
      status: 'authenticated',
      user: { id: 'user-1', name: 'Regular User', role: 'user' },
    });

    render(
      <MemoryRouter initialEntries={['/admin']}>
        <Routes>
          <Route path="/" element={<div>Public Home</div>} />
          <Route element={<AdminRoute />}>
            <Route path="/admin" element={<div>Secret Admin Console</div>} />
          </Route>
        </Routes>
      </MemoryRouter>,
    );

    expect(screen.queryByText('Secret Admin Console')).not.toBeInTheDocument();
    expect(screen.getByText('Public Home')).toBeInTheDocument();
    mockUseAuth.mockReturnValue({
      status: 'authenticated',
      user: { id: 'admin-1', name: 'Ada Admin', role: 'admin' },
    });
  });

  it('4. AdminIssueManagement sends selected filters and sort order to backend', async () => {
    mockListAdminIssues.mockResolvedValue({
      issues: [
        {
          _id: 'iss-10',
          title: 'Campus gate lamp flickering',
          location: 'North Gate',
          category: 'electrical',
          status: 'open',
          priority: 'high',
          department: 'Facilities',
          reporter: { name: 'Sam' },
          assignedTo: null,
          createdAt: '2026-01-05T10:00:00.000Z',
        },
      ],
      pagination: { page: 1, limit: 10, total: 1, pages: 1 },
    });

    render(
      <MemoryRouter initialEntries={['/admin/issues']}>
        <AdminIssueManagement />
      </MemoryRouter>,
    );

    expect(await screen.findByText('Campus gate lamp flickering')).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText('Priority'), { target: { value: 'high' } });
    fireEvent.change(screen.getByLabelText('Sort by'), { target: { value: 'priority' } });

    await waitFor(() => {
      const lastCall = mockListAdminIssues.mock.calls.at(-1)[0];
      expect(lastCall.priority).toBe('high');
      expect(lastCall.sort).toBe('priority');
    });
  });

  it('5. IssueStatusSelector and IssuePrioritySelector update state through backend APIs', async () => {
    const issue = { _id: 'iss-20', status: 'open', priority: 'medium' };
    const onUpdated = vi.fn();
    mockUpdateAdminIssueStatus.mockResolvedValue({ ...issue, status: 'under_review' });
    mockUpdateAdminIssuePriority.mockResolvedValue({ ...issue, priority: 'high' });

    render(
      <>
        <IssueStatusSelector issue={issue} onUpdated={onUpdated} />
        <IssuePrioritySelector issue={issue} onUpdated={onUpdated} />
      </>,
    );

    fireEvent.click(screen.getByRole('button', { name: /update status/i }));
    await waitFor(() => {
      expect(mockUpdateAdminIssueStatus).toHaveBeenCalledWith('iss-20', 'under_review');
      expect(onUpdated).toHaveBeenCalledWith(expect.objectContaining({ status: 'under_review' }));
    });

    fireEvent.change(screen.getByLabelText(/priority level/i), { target: { value: 'high' } });
    fireEvent.click(screen.getByRole('button', { name: /update priority/i }));
    await waitFor(() => {
      expect(mockUpdateAdminIssuePriority).toHaveBeenCalledWith('iss-20', 'high');
      expect(onUpdated).toHaveBeenCalledWith(expect.objectContaining({ priority: 'high' }));
    });
  });

  it('6. IssueAssignment confirms and reflects assignee and department updates', async () => {
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    const issue = { _id: 'iss-30', assignedTo: null, department: null };
    const users = [{ _id: 'u-1', name: 'Jordan Staff', email: 'jordan@example.com', role: 'admin' }];
    const onUpdated = vi.fn();
    mockAssignAdminIssue.mockResolvedValue({
      ...issue,
      assignedTo: { _id: 'u-1', name: 'Jordan Staff', role: 'admin' },
    });

    render(<IssueAssignment issue={issue} users={users} onUpdated={onUpdated} />);

    fireEvent.change(screen.getByLabelText(/assigned user/i), { target: { value: 'u-1' } });
    fireEvent.click(screen.getByRole('button', { name: /save assignment/i }));

    await waitFor(() => {
      expect(window.confirm).toHaveBeenCalled();
      expect(mockAssignAdminIssue).toHaveBeenCalledWith('iss-30', { assignedTo: 'u-1' });
      expect(onUpdated).toHaveBeenCalledWith(
        expect.objectContaining({ assignedTo: expect.objectContaining({ name: 'Jordan Staff' }) }),
      );
    });
    expect(await screen.findByRole('status')).toHaveTextContent('Assigned to Jordan Staff.');
  });
});
