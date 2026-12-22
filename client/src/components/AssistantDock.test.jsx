import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import AssistantDock from './AssistantDock.jsx';
import ErrorCoach from './ErrorCoach.jsx';
import { endpoints } from '../api/client.js';
import { react, takePending, wins, completion, newlyFinished } from '../lib/assistant.js';
import { explainError } from '../lib/errorCoach.js';
import { clampPosition, footerFloor, tallFit } from '../lib/dockLayout.js';

// three.js does not run in jsdom: replace the 3D part with a marker.
vi.mock('./Avatar3D.jsx', () => ({
  default: ({ face }) => <div data-testid="avatar">{face?.name ?? 'neutral'}</div>,
}));
vi.mock('../context/CurriculumContext.jsx', () => ({ useCurriculum: () => ({ modules: [] }) }));

function mockMedia(matching = []) {
  window.matchMedia = (query) => ({ matches: matching.includes(query), addEventListener() {}, removeEventListener() {} });
}

const renderDock = (onSearch = () => {}) => render(<MemoryRouter><AssistantDock onSearch={onSearch} /></MemoryRouter>);

beforeEach(() => {
  localStorage.clear();
  takePending();
  mockMedia();
});
afterEach(() => {
  delete window.matchMedia;
  vi.restoreAllMocks();
});

describe('<AssistantDock>', () => {
  it('does not load the avatar on a phone or with reduced motion, but still announces reactions', () => {
    for (const q of ['(max-width: 767px)', '(prefers-reduced-motion: reduce)']) {
      mockMedia([q]);
      const { unmount } = renderDock();
      act(() => react('test'));
      expect(screen.getByRole('status')).toHaveTextContent('You passed the test.');
      expect(screen.queryByTestId('avatar')).not.toBeInTheDocument();
      unmount();
    }
  });

  it('shows the matching face, and remembers when the avatar is switched off', async () => {
    renderDock();
    await screen.findByTestId('avatar');
    act(() => react('error'));
    expect(screen.getByTestId('avatar')).toHaveTextContent('sad');

    await userEvent.click(screen.getByRole('button', { name: 'Assistant' }));
    await userEvent.click(screen.getByRole('switch', { name: 'Avatar' }));
    expect(screen.queryByTestId('avatar')).not.toBeInTheDocument();
    expect(localStorage.getItem('mern-sprint:study-buddy')).toBe('off');
  });

  it('shows a reaction sent just before it appeared (login)', async () => {
    react('login');
    renderDock();
    expect(screen.getByRole('status')).toHaveTextContent('Welcome back');
    expect(await screen.findByTestId('avatar')).toHaveTextContent('happy');
  });

  it('answers "what is due today" in text', async () => {
    vi.spyOn(endpoints, 'plan').mockResolvedValue({ today: 3, days: [] });
    vi.spyOn(endpoints, 'review').mockResolvedValue({ due: [{}], upcoming: [] });
    renderDock();
    await userEvent.click(screen.getByRole('button', { name: 'Assistant' }));
    await userEvent.click(screen.getByRole('button', { name: /due today/i }));
    expect(screen.getByRole('status')).toHaveTextContent('Day 3: no lessons left for today; 1 review due.');
  });

  it('closes with Escape and opens the search', async () => {
    const onSearch = vi.fn();
    renderDock(onSearch);
    const toggle = screen.getByRole('button', { name: 'Assistant' });
    await userEvent.click(toggle);
    await userEvent.keyboard('{Escape}');
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await userEvent.click(toggle);
    await userEvent.click(screen.getByRole('button', { name: 'Search lessons' }));
    expect(onSearch).toHaveBeenCalled();
  });
});

describe('reaction rules', () => {
  it('a bigger reaction is not replaced by a smaller one straight away', () => {
    expect(wins('lesson', { name: 'test', at: 1000 }, 2000)).toBe(false);
    expect(wins('lesson', { name: 'test', at: 1000 }, 9000)).toBe(true);
    expect(wins('module', { name: 'test', at: 1000 }, 2000)).toBe(true);
  });

  it('spots a newly finished lesson or module', () => {
    const mod = (a, b) => [{ module: { slug: 'm' }, topics: [{ lessons: [{ slug: 'a', status: a }, { slug: 'b', status: b }] }] }];
    const start = completion(mod('in_progress', 'not_started'));
    expect(newlyFinished(start, completion(mod('complete', 'not_started')))).toBe('lesson');
    expect(newlyFinished(start, completion(mod('complete', 'complete')))).toBe('module');
    expect(newlyFinished(start, start)).toBeNull();
  });
});

describe('error coach', () => {
  it.each([
    ['ReferenceError: total is not defined', 'Unknown name'],
    ["TypeError: Cannot read properties of undefined (reading 'name')", 'Reading from nothing'],
    ['TypeError: items.pluck is not a function', 'Called something that is not a function'],
    ["ReferenceError: Cannot access 'x' before initialization", 'Used before it was declared'],
    ['SyntaxError: Unexpected token )', 'JavaScript could not read the code'],
    ['Stopped after 3s without progress. Do you have an infinite loop?', 'Your code did not finish'],
    ['Error: something odd', 'Your code threw an error'],
  ])('explains %s', (message, title) => {
    expect(explainError(message).title).toBe(title);
  });

  it('shows meaning and hint, and nothing without an error', () => {
    const { rerender, container } = render(<ErrorCoach message="ReferenceError: total is not defined" onClose={() => {}} />);
    expect(screen.getByRole('region', { name: 'Error coach: Unknown name' })).toHaveTextContent('Hint:');
    rerender(<ErrorCoach message={null} onClose={() => {}} />);
    expect(container).toBeEmptyDOMElement();
  });
});

describe('closing the panel', () => {
  it('closes on a click outside the dock, but not on a click inside it', async () => {
    render(<MemoryRouter><p>page text</p><AssistantDock onSearch={() => {}} /></MemoryRouter>);
    await userEvent.click(screen.getByRole('button', { name: 'Assistant' }));
    await userEvent.click(screen.getByRole('group', { name: 'Assistant quick actions' }));
    expect(screen.getByRole('group', { name: 'Assistant quick actions' })).toBeInTheDocument();
    await userEvent.click(screen.getByText('page text'));
    expect(screen.queryByRole('group', { name: 'Assistant quick actions' })).not.toBeInTheDocument();
  });
});

describe('moving and sizing', () => {
  const open = async () => {
    await userEvent.click(screen.getByRole('button', { name: 'Assistant' }));
    return screen.getByRole('group', { name: 'Assistant quick actions' });
  };

  it('moves and resizes with the keyboard, remembers it, and Home resets', async () => {
    const first = renderDock();
    await open();
    const move = screen.getByRole('button', { name: /move the assistant/i });
    move.focus();
    await userEvent.keyboard('{ArrowLeft}{ArrowUp}');
    screen.getByRole('button', { name: /resize the assistant/i }).focus();
    await userEvent.keyboard('{ArrowLeft}');
    expect(JSON.parse(localStorage.getItem('mern-sprint:assistant-layout-3'))).toEqual({
      right: 28, bottom: 28, size: { width: 240, height: 190 },
    });
    first.unmount();

    renderDock();
    await open();
    screen.getByRole('button', { name: /move the assistant/i }).focus();
    await userEvent.keyboard('{Home}');
    expect(JSON.parse(localStorage.getItem('mern-sprint:assistant-layout-3'))).toEqual({ size: { width: 224, height: 190 } });
  });

  it('can be minimised', async () => {
    renderDock();
    await open();
    await userEvent.click(screen.getByRole('button', { name: 'Minimise the assistant' }));
    expect(screen.queryByRole('group', { name: 'Assistant quick actions' })).not.toBeInTheDocument();
    expect(screen.queryByTestId('avatar')).not.toBeInTheDocument();
  });
});

describe('dock position rules', () => {
  const view = { width: 1000, height: 800 };
  const box = { width: 256, height: 300 };

  it('stays on the screen', () => {
    expect(clampPosition({ right: 5000, bottom: -40 }, box, view)).toEqual({ right: 736, bottom: 8 });
  });

  it('puts a tall picture beside the buttons on a short screen, so it keeps its height', () => {
    const tall = { width: 224, height: 404 };
    expect(tallFit(tall, 900, 1536)).toEqual({ height: 404, beside: false });
    expect(tallFit(tall, 640, 1536)).toEqual({ height: 404, beside: true });
    expect(tallFit(tall, 400, 1536)).toEqual({ height: 280, beside: true });
    expect(tallFit(tall, 640, 400)).toEqual({ height: 215, beside: false }); // a phone has no room beside
    expect(tallFit(tall, null, 1536)).toEqual({ height: 404, beside: false });
  });

  it('stays above the footer bar', () => {
    const floor = footerFloor(view.height, { top: 740, bottom: 790, height: 50 });
    expect(floor).toBe(68);
    expect(clampPosition({ right: 12, bottom: 12 }, box, view, floor).bottom).toBe(68);
    expect(footerFloor(view.height, { top: 900, bottom: 950, height: 50 })).toBe(8);
  });
});

describe("suggestions and voice", () => {
  const zira = { name: "Microsoft Zira - English (United States)", lang: "en-US" };
  const david = { name: "Microsoft David - English (United States)", lang: "en-US" };
  let spoken;

  beforeEach(() => {
    spoken = [];
    window.SpeechSynthesisUtterance = function Utterance(text) { this.text = text; };
    window.speechSynthesis = { speak: vi.fn((u) => spoken.push(u)), cancel: vi.fn(), getVoices: () => [david, zira] };
    vi.spyOn(endpoints, "plan").mockResolvedValue({ today: 1, days: [] });
    vi.spyOn(endpoints, "review").mockResolvedValue({
      due: [{ id: "1", tag: "closures", lessons: [{ slug: "closures", title: "Closures" }] }],
    });
  });
  afterEach(() => {
    delete window.speechSynthesis;
    delete window.SpeechSynthesisUtterance;
  });

  const openPanel = () => userEvent.click(screen.getByRole("button", { name: "Assistant" }));

  it("shows one suggestion at a time as text, with a link, and moves on", async () => {
    renderDock();
    await openPanel();
    const bubble = await screen.findByRole("region", { name: "Suggestion" });
    expect(bubble).toHaveTextContent("You have 1 review card due.");
    expect(screen.getByRole("link", { name: "Open reviews" })).toHaveAttribute("href", "/review");

    await userEvent.click(screen.getByRole("button", { name: "Next suggestion" }));
    expect(bubble).toHaveTextContent("Weak topic from an assessment: closures.");
    expect(screen.getByRole("link", { name: "Open lesson" })).toHaveAttribute("href", "/lessons/closures");
    expect(bubble).toHaveTextContent("2 of 2");
  });

  it("reads the suggestion aloud in a female voice, and the avatar is told it is talking", async () => {
    renderDock();
    await openPanel();
    await screen.findByRole("region", { name: "Suggestion" });
    await userEvent.click(screen.getByRole("button", { name: "Read aloud" }));
    expect(spoken[0].text).toMatch(/^You have 1 review card due/);
    expect(spoken[0].voice).toBe(zira);
    expect(screen.getByRole("button", { name: "Stop" })).toBeInTheDocument();
    act(() => spoken[0].onend());
    expect(screen.getByRole("button", { name: "Read aloud" })).toBeInTheDocument();
  });

  it("lets you choose the voice and the speed, and remembers both", async () => {
    renderDock();
    await openPanel();
    await userEvent.click(screen.getByRole("button", { name: "Voice" }));
    const select = screen.getByLabelText("Voice");
    expect(select).toHaveDisplayValue("Automatic: Microsoft Zira - English (United States)");
    await userEvent.selectOptions(select, david.name);
    fireEvent.change(screen.getByLabelText(/Speed/), { target: { value: "1.3" } });
    expect(JSON.parse(localStorage.getItem("mern-sprint:assistant-settings"))).toMatchObject({ voice: david.name, rate: 1.3 });
    await userEvent.click(screen.getByRole("button", { name: "Read aloud" }));
    expect(spoken.at(-1).voice).toBe(david);
    expect(spoken.at(-1).rate).toBe(1.3);
  });

  it("can turn suggestions off", async () => {
    renderDock();
    await openPanel();
    await screen.findByRole("region", { name: "Suggestion" });
    await userEvent.click(screen.getByRole("button", { name: "Voice" }));
    await userEvent.click(screen.getByRole("switch", { name: "Suggestions" }));
    expect(screen.queryByRole("region", { name: "Suggestion" })).not.toBeInTheDocument();
    expect(JSON.parse(localStorage.getItem("mern-sprint:assistant-settings")).suggestions).toBe(false);
  });
});
