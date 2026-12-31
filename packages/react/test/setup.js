import { afterEach, vi } from "vitest";

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

vi.mock("@clampy-js/clampy", () => ({
  clamp: vi.fn()
}));

vi.mock("element-resize-detector", () => ({
  default: () => ({
    listenTo: vi.fn(),
    removeAllListeners: vi.fn()
  })
}));

afterEach(() => {
  document.body.innerHTML = "";
});
