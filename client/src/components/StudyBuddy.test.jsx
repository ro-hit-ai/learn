import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import StudyBuddy from './StudyBuddy.jsx';
import { onTalking } from '../lib/assistant.js';
import { defaultAvatarOn, loadAvatarOn, tipOfTheDay } from '../lib/studyBuddy.js';

function mockMedia(matching = []) {
  window.matchMedia = (query) => ({
    matches: matching.includes(query),
    addEventListener() {},
    removeEventListener() {},
  });
}

function mockSpeech() {
  const spoken = [];
  window.SpeechSynthesisUtterance = function Utterance(text) {
    this.text = text;
  };
  window.speechSynthesis = { speak: vi.fn((u) => spoken.push(u)), cancel: vi.fn() };
  return spoken;
}

beforeEach(() => {
  localStorage.clear();
  mockMedia();
});

afterEach(() => {
  delete window.matchMedia;
  delete window.speechSynthesis;
  delete window.SpeechSynthesisUtterance;
});

describe('study buddy setting', () => {
  it('is on by default on a desktop screen', () => {
    expect(defaultAvatarOn()).toBe(true);
  });

  it('is off by default on small screens, touch screens and with reduced motion', () => {
    for (const q of ['(max-width: 767px)', '(pointer: coarse)', '(prefers-reduced-motion: reduce)']) {
      mockMedia([q]);
      expect(defaultAvatarOn()).toBe(false);
    }
  });

  it('a saved choice wins over the default', () => {
    mockMedia(['(prefers-reduced-motion: reduce)']);
    localStorage.setItem('mern-sprint:study-buddy', 'on');
    expect(loadAvatarOn()).toBe(true);
  });

  it('picks the same tip for the whole day', () => {
    const tips = ['a', 'b', 'c'];
    expect(tipOfTheDay(tips, new Date('2026-01-01T01:00:00Z'))).toBe(tipOfTheDay(tips, new Date('2026-01-01T22:00:00Z')));
  });
});

describe('<StudyBuddy>', () => {
  it('shows the tip and next step as plain text', () => {
    render(<StudyBuddy tip="Save first, then emit." nextStep="Restart the server." extra="Small steps." />);
    expect(screen.getByRole('region', { name: 'Study tip' })).toBeInTheDocument();
    expect(screen.getByText('Save first, then emit.')).toBeInTheDocument();
    expect(screen.getByText('Restart the server.')).toBeInTheDocument();
    expect(screen.getByText('Small steps.')).toBeInTheDocument();
  });

  it('hides Read aloud when the browser has no speech synthesis', () => {
    render(<StudyBuddy tip="Tip" />);
    expect(screen.queryByRole('button', { name: /read aloud/i })).not.toBeInTheDocument();
  });

  it('reads the tip aloud, tells the assistant, and can stop', async () => {
    const spoken = mockSpeech();
    const talking = vi.fn();
    const stop = onTalking(talking);
    render(<StudyBuddy tip="Save first." nextStep="Restart it." />);
    await userEvent.click(screen.getByRole('button', { name: /read aloud/i }));
    expect(spoken[0].text).toBe('Save first. Next step: Restart it.');
    expect(talking).toHaveBeenLastCalledWith(true);

    act(() => spoken[0].onend());
    expect(talking).toHaveBeenLastCalledWith(false);

    await userEvent.click(screen.getByRole('button', { name: /read aloud/i }));
    await userEvent.click(screen.getByRole('button', { name: /stop reading/i }));
    expect(window.speechSynthesis.cancel).toHaveBeenCalled();
    expect(talking).toHaveBeenLastCalledWith(false);
    stop();
  });

  it('renders nothing without a tip', () => {
    const { container } = render(<StudyBuddy tip="" />);
    expect(container).toBeEmptyDOMElement();
  });
});
