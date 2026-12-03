import { useState } from 'react';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Accordion from './Accordion.jsx';

const items = [
  { id: 'a', title: 'Alpha', meta: '2 lessons · 1 of 2 complete', content: <a href="/a">Alpha lesson</a> },
  { id: 'b', title: 'Beta', meta: '3 lessons · 0 of 3 complete', content: <a href="/b">Beta lesson</a> },
  { id: 'c', title: 'Gamma', meta: 'No lessons yet', content: <p>Nothing yet</p> },
];

// The accordion is controlled; this wrapper owns the open state like the Module page does.
function Harness({ initiallyOpen = [] }) {
  const [openIds, setOpenIds] = useState(new Set(initiallyOpen));
  const toggle = (id) =>
    setOpenIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  return <Accordion items={items} openIds={openIds} onToggle={toggle} />;
}

const header = (name) => screen.getByRole('button', { name: new RegExp(name) });

describe('Accordion', () => {
  it('renders each header as a button inside a heading, wired to a labelled region', () => {
    render(<Harness initiallyOpen={['a']} />);
    const button = header('Alpha');
    expect(button.closest('h3')).not.toBeNull();

    const panel = document.getElementById(button.getAttribute('aria-controls'));
    expect(panel).toHaveAttribute('role', 'region');
    expect(panel).toHaveAttribute('aria-labelledby', button.id);
    expect(within(panel).getByText('Alpha lesson')).toBeInTheDocument();
  });

  it('shows the topic name, lesson count and progress in the header', () => {
    render(<Harness />);
    expect(header('Alpha')).toHaveTextContent('Alpha');
    expect(header('Alpha')).toHaveTextContent('2 lessons · 1 of 2 complete');
  });

  it('hides the chevron icon from screen readers', () => {
    render(<Harness />);
    expect(header('Alpha').querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
  });

  it('toggles open and closed on click and updates aria-expanded', async () => {
    const user = userEvent.setup();
    render(<Harness />);
    const button = header('Beta');
    const panel = document.getElementById(button.getAttribute('aria-controls'));

    expect(button).toHaveAttribute('aria-expanded', 'false');
    expect(panel).toHaveAttribute('inert');           // closed: not focusable, not announced

    await user.click(button);
    expect(button).toHaveAttribute('aria-expanded', 'true');
    expect(panel).not.toHaveAttribute('inert');
    expect(panel).toHaveAttribute('data-state', 'open');

    await user.click(button);
    expect(button).toHaveAttribute('aria-expanded', 'false');
    expect(panel).toHaveAttribute('inert');
  });

  it('opens and closes with Enter and Space after tabbing to a header', async () => {
    const user = userEvent.setup();
    render(<Harness />);

    await user.tab();
    expect(header('Alpha')).toHaveFocus();

    await user.keyboard('{Enter}');
    expect(header('Alpha')).toHaveAttribute('aria-expanded', 'true');

    await user.keyboard(' ');
    expect(header('Alpha')).toHaveAttribute('aria-expanded', 'false');
  });

  it('moves focus between headers with the arrow keys, Home and End', async () => {
    const user = userEvent.setup();
    render(<Harness />);
    header('Alpha').focus();

    await user.keyboard('{ArrowDown}');
    expect(header('Beta')).toHaveFocus();

    await user.keyboard('{End}');
    expect(header('Gamma')).toHaveFocus();

    await user.keyboard('{ArrowDown}');            // wraps around to the first
    expect(header('Alpha')).toHaveFocus();

    await user.keyboard('{ArrowUp}');              // and back to the last
    expect(header('Gamma')).toHaveFocus();

    await user.keyboard('{Home}');
    expect(header('Alpha')).toHaveFocus();

    // Arrow keys only move focus; they never toggle anything.
    expect(header('Alpha')).toHaveAttribute('aria-expanded', 'false');
  });

  it('keeps several panels open independently', async () => {
    const user = userEvent.setup();
    render(<Harness initiallyOpen={['a']} />);
    await user.click(header('Gamma'));
    expect(header('Alpha')).toHaveAttribute('aria-expanded', 'true');
    expect(header('Gamma')).toHaveAttribute('aria-expanded', 'true');
    expect(header('Beta')).toHaveAttribute('aria-expanded', 'false');
  });
});
