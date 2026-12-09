import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { TextField } from "./text-field";

describe("TextField", () => {
  it("labels the input and describes it with the hint", () => {
    render(<TextField label="Email" hint="Work address" />);
    const input = screen.getByLabelText("Email");
    const describedBy = input.getAttribute("aria-describedby");
    expect(describedBy).toBeTruthy();
    expect(document.getElementById(describedBy!)?.textContent).toBe("Work address");
    expect(input.hasAttribute("aria-invalid")).toBe(false);
  });

  it("shows the error instead of the hint and marks the input invalid", () => {
    render(<TextField label="Email" hint="Work address" error="Required" />);
    const input = screen.getByLabelText("Email");
    expect(input.getAttribute("aria-invalid")).toBe("true");
    expect(document.getElementById(input.getAttribute("aria-describedby")!)?.textContent).toBe(
      "Required",
    );
    expect(screen.queryByText("Work address")).toBeNull();
  });

  it("still shows the hint when the error is an empty string", () => {
    render(<TextField label="Email" hint="Work address" error="" />);
    expect(screen.getByText("Work address")).toBeTruthy();
    expect(screen.getByLabelText("Email").hasAttribute("aria-invalid")).toBe(false);
  });

  it("keeps the caller's own aria-describedby alongside the message", () => {
    render(<TextField label="Email" hint="Work address" aria-describedby="extra" />);
    const ids = screen.getByLabelText("Email").getAttribute("aria-describedby")!.split(" ");
    expect(ids).toHaveLength(2);
    expect(ids[0]).toBe("extra");
  });

  it("marks a required field on the input and visually, without changing its name", () => {
    render(<TextField label="Email" required />);
    const input = screen.getByRole("textbox", { name: "Email" }) as HTMLInputElement;
    expect(input.required).toBe(true);
    const label = screen.getByText("Email");
    expect(label.textContent).toBe("Email");
    expect(label.className).toContain("after:content-['*'_/_'']");
  });
});
