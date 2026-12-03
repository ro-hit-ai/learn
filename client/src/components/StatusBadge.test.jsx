import { render, screen } from '@testing-library/react';
import StatusBadge from './StatusBadge.jsx';

it('shows a readable label for each status', () => {
  render(<><StatusBadge status="complete" /><StatusBadge status="in_progress" /><StatusBadge status="weird" /></>);
  expect(screen.getByText('Complete')).toBeInTheDocument();
  expect(screen.getByText('In progress')).toBeInTheDocument();
  expect(screen.getByText('Not started')).toBeInTheDocument();
});
