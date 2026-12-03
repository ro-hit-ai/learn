// Register jest-dom matchers (toBeInTheDocument, toHaveAttribute, ...) on the same `expect`
// instance the tests use. Importing '@testing-library/jest-dom/vitest' was flaky here: it
// sometimes extended a different instance, so the matchers were missing at random.
import { expect, afterEach } from 'vitest';
import { cleanup } from '@testing-library/react';
import * as matchers from '@testing-library/jest-dom/matchers';

expect.extend(matchers);
afterEach(() => {
  cleanup();
  sessionStorage.clear();
});
