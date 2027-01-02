import * as matchers from "@testing-library/jest-dom/matchers";
import { configure } from "@testing-library/react";
import { afterAll, afterEach, beforeAll, expect } from "vitest";

import indexHtml from "../../index.html?raw";

import { worker } from "./mocks/browser";

import "../index.css";

declare global {
  var IS_REACT_ACT_ENVIRONMENT: boolean | undefined;
}

// Tests have their own page, so give it the app's theme class
document.documentElement.className = new DOMParser().parseFromString(
  indexHtml,
  "text/html"
).documentElement.className;

// Extend Vitest's expect with @testing-library/jest-dom matchers
expect.extend(matchers);

// Loading and drawing a section for the first time can take longer than the
// default second on a slow machine, such as CI
configure({ asyncUtilTimeout: 10_000 });

// Tests click and type in a real browser, which React can't see inside `act`. Testing
// Library still turns this on for its own `render`, `act` and `fireEvent`
beforeAll(() => {
  globalThis.IS_REACT_ACT_ENVIRONMENT = false;
});

// Establish API mocking before all tests.
beforeAll(async () => {
  await worker.start({ quiet: true });
});

// Reset any request handlers that we may add during the tests,
// so they don't affect other tests.
afterEach(() => worker.resetHandlers());

// Clean up after the tests are finished.
afterAll(() => worker.stop());
