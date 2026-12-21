import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import ErrorBoundary from '../components/ErrorBoundary.jsx';
import CreateIssue from '../pages/CreateIssue.jsx';

const mockCreateIssue = vi.fn();
vi.mock('../services/issueApi.js', () => ({
  createIssue: (...args) => mockCreateIssue(...args),
}));

function BrokenComponent() {
  throw new Error('Boom');
}

describe('Phase 5 UI/UX polish & validation', () => {
  it('ErrorBoundary catches render errors and displays a safe fallback', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    render(
      <ErrorBoundary>
        <BrokenComponent />
      </ErrorBoundary>,
    );
    expect(screen.getByRole('alert')).toHaveTextContent(/something went wrong/i);
    expect(screen.getByRole('button', { name: /reload page/i })).toBeInTheDocument();
  });

  it('CreateIssue rejects whitespace-only title and prevents API submission', () => {
    render(
      <MemoryRouter>
        <CreateIssue />
      </MemoryRouter>,
    );

    fireEvent.change(screen.getByLabelText(/title/i), { target: { value: '          ' } });
    fireEvent.change(screen.getByLabelText(/description/i), { target: { value: 'A sufficiently detailed valid description text.' } });
    fireEvent.change(screen.getByLabelText(/category/i), { target: { value: 'network' } });
    fireEvent.change(screen.getByLabelText(/location/i), { target: { value: 'Main Lab' } });
    fireEvent.click(screen.getByRole('button', { name: /submit report/i }));

    expect(screen.getByRole('alert')).toHaveTextContent(/title must be between 8 and 120/i);
    expect(mockCreateIssue).not.toHaveBeenCalled();
  });
});
