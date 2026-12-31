import React from "react";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { clamp } from "@clampy-js/clampy";
import Clampy from "./";

const mockedClamp = /** @type {import('vitest').Mock} */ (clamp);

describe("Clampy", () => {
  it("is a default export", () => {
    expect(Clampy).toBeTruthy();
  });

  it("passes the public clamp props to Clampy", async () => {
    const host = document.createElement("div");
    document.body.appendChild(host);
    const root = createRoot(host);

    await act(async () => {
      root.render(
        <Clampy
          clampSize="2"
          truncationChar="..."
          splitOnChars={[" "]}
          data-testid="content"
        >
          A long sentence to clamp.
        </Clampy>
      );
    });

    expect(mockedClamp).toHaveBeenCalled();
    const [, options] = mockedClamp.mock.calls.at(-1);
    expect(options).toMatchObject({
      clamp: "2",
      truncationChar: "...",
      splitOnChars: [" "],
      useNativeClamp: false
    });
    expect(options).not.toHaveProperty("search");
    expect(options).not.toHaveProperty("reportDidClamp");
    expect(host.querySelector("[data-testid=content]").textContent).toBe(
      "A long sentence to clamp."
    );

    await act(async () => root.unmount());
    host.remove();
  });

  it("only reports didClamp when opted in and keeps options off the DOM", async () => {
    const host = document.body.appendChild(document.createElement("div"));
    const root = createRoot(host);
    const values = [];
    const onDidClamp = (value) => values.push(value);
    mockedClamp.mockReturnValue({ didClamp: false });

    try {
      await act(async () => root.render(<Clampy onDidClamp={onDidClamp}>Text</Clampy>));
      expect(values).toEqual([]);

      await act(async () => root.render(
        <Clampy search="binary" reportDidClamp onDidClamp={onDidClamp}>Text</Clampy>
      ));

      expect(mockedClamp.mock.calls.at(-1)[1]).toMatchObject({ search: "binary", reportDidClamp: true });
      expect(values.length).toBeGreaterThan(0);
      expect(values.every((value) => value === false)).toBe(true);
      expect(host.firstElementChild.hasAttribute("search")).toBe(false);
      expect(host.firstElementChild.hasAttribute("reportDidClamp")).toBe(false);
    } finally {
      await act(async () => root.unmount());
      mockedClamp.mockReset();
      host.remove();
    }
  });
});
