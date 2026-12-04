// Turns a React lesson's `practice.tests` into hidden files that run inside the Sandpack sandbox.
// Each test is the body of an async function. It can use `App` (the learner's component)
// and the helpers below. The sandbox has only React, so the helpers use the plain DOM.

const HELPERS = `import { createElement } from 'react';
import { createRoot } from 'react-dom/client';

let mounted = null;

export const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// The sandbox's page can have different browser classes from the test runner's globals,
// so events and observers are always created from the page that owns the element.
const page = () => document.defaultView || window;

export function unmount() {
  if (!mounted) return;
  mounted.root.unmount();
  mounted.box.remove();
  mounted = null;
}

export async function render(Component) {
  unmount();
  const box = document.createElement('div');
  document.body.appendChild(box);
  mounted = { box, root: createRoot(box) };
  mounted.root.render(createElement(Component));
  await sleep(40);
  return box;
}

// Retries until the check stops throwing, so slow renders don't fail a correct answer.
export async function waitFor(check, ms = 1000) {
  const stopAt = Date.now() + ms;
  for (;;) {
    try {
      return check();
    } catch (error) {
      if (Date.now() > stopAt) throw error;
      await sleep(20);
    }
  }
}

export const all = (selector) => Array.from(document.body.querySelectorAll(selector));
export const text = () => document.body.textContent;
const nameOf = (el) => (el.getAttribute('aria-label') || el.textContent).trim();

export function button(name) {
  const found = all('button').find((el) => nameOf(el) === name);
  if (!found) throw new Error('No button named "' + name + '"');
  return found;
}

export function field(label) {
  const direct = all('input').find((el) => el.getAttribute('aria-label') === label);
  if (direct) return direct;
  const wrap = all('label').find((el) => el.textContent.trim().startsWith(label));
  if (wrap && wrap.control) return wrap.control;
  throw new Error('No input labelled "' + label + '"');
}

export async function click(el) {
  el.click();
  await sleep(40);
}

// React ignores a plain value assignment, so use the browser's own setter, then fire "input".
export async function type(el, value) {
  const setter = Object.getOwnPropertyDescriptor(page().HTMLInputElement.prototype, 'value').set;
  setter.call(el, value);
  el.dispatchEvent(new (page().Event)('input', { bubbles: true }));
  await sleep(40);
}

export async function press(el, key) {
  el.dispatchEvent(new (page().KeyboardEvent)('keydown', { key, bubbles: true }));
  await sleep(40);
}

// Remembers every piece of text that appears, even if it disappears again straight away.
export function watchText() {
  let log = '';
  const note = (records) => {
    for (const r of records) {
      r.addedNodes.forEach((n) => { log += ' ' + n.textContent; });
      if (r.type === 'characterData') log += ' ' + r.target.textContent + ' ' + r.oldValue;
    }
  };
  const observer = new (page().MutationObserver)(note);
  observer.observe(document.body, { subtree: true, childList: true, characterData: true, characterDataOldValue: true });
  return (part) => {
    note(observer.takeRecords());
    return log.includes(part);
  };
}
`;

const HELPER_NAMES = 'sleep, render, unmount, waitFor, all, text, button, field, click, type, press, watchText';

export function buildTestFiles(tests = []) {
  if (!tests.length) return {};
  const cases = tests
    .map((t) => `  test(${JSON.stringify(t.name)}, async () => {\n    try {\n${t.code}\n    } finally {\n      unmount();\n    }\n  });`)
    .join('\n');
  return {
    '/lessonTest.js': { code: HELPERS, hidden: true },
    '/App.test.js': {
      code: `import App from './App';\nimport { ${HELPER_NAMES} } from './lessonTest';\n\ndescribe('Exercise', () => {\n${cases}\n});\n`,
      hidden: true,
    },
  };
}
