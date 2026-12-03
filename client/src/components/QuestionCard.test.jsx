import { useState } from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import QuestionCard from './QuestionCard.jsx';

function Harness({ question, onValue }) {
  const [value, setValue] = useState();
  return <QuestionCard question={question} value={value} onChange={(v) => { setValue(v); onValue(v); }} />;
}

it('mcq: picking an option reports its index', async () => {
  const onValue = vi.fn();
  render(<Harness question={{ key: 'q1', type: 'mcq', prompt: 'Pick', options: ['a', 'b'] }} onValue={onValue} />);
  await userEvent.click(screen.getByLabelText('b'));
  expect(onValue).toHaveBeenLastCalledWith(1);
});

it('multi: toggles indexes on and off', async () => {
  const onValue = vi.fn();
  render(<Harness question={{ key: 'q2', type: 'multi', prompt: 'Pick', options: ['a', 'b', 'c'] }} onValue={onValue} />);
  await userEvent.click(screen.getByLabelText('c'));
  await userEvent.click(screen.getByLabelText('a'));
  expect(onValue).toHaveBeenLastCalledWith([0, 2]);
  await userEvent.click(screen.getByLabelText('c'));
  expect(onValue).toHaveBeenLastCalledWith([0]);
});

it('short: typing reports the text', async () => {
  const onValue = vi.fn();
  render(<Harness question={{ key: 'q3', type: 'short', prompt: 'Say' }} onValue={onValue} />);
  await userEvent.type(screen.getByLabelText('Your answer'), 'key');
  expect(onValue).toHaveBeenLastCalledWith('key');
});
