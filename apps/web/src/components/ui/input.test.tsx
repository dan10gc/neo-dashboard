import { describe, expect, it, vi } from "vitest";
import { page, userEvent } from "vitest/browser";
import { render } from "vitest-browser-react";

import { Input } from "./input";

describe("Input", () => {
  it("should render input with placeholder", async () => {
    await render(<Input placeholder="Enter text" />);

    const input = page.getByPlaceholder("Enter text");
    await expect.element(input).toBeInTheDocument();
  });

  it("should handle user input", async () => {
    const handleChange = vi.fn();

    await render(<Input placeholder="Type here" onChange={handleChange} />);

    const input = page.getByPlaceholder("Type here");
    await userEvent.type(input, "Hello World");

    await expect.element(input).toHaveValue("Hello World");
    expect(handleChange).toHaveBeenCalled();
  });
});
