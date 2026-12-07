import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach } from "vitest";

if (typeof globalThis.ResizeObserver === "undefined") {
  class ResizeObserverMock implements ResizeObserver {
    observe(): void {}
    unobserve(): void {}
    disconnect(): void {}
  }

  globalThis.ResizeObserver = ResizeObserverMock;
}

class DOMMatrixReadOnlyMock {
  readonly m22 = 1;

  constructor(_transform?: string) {}
}

globalThis.DOMMatrixReadOnly =
  DOMMatrixReadOnlyMock as unknown as typeof DOMMatrixReadOnly;

if (typeof Element.prototype.scrollIntoView !== "function") {
  Element.prototype.scrollIntoView = () => {};
}

afterEach(() => {
  cleanup();
});
