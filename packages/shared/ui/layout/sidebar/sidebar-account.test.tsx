import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { SidebarAccount } from "./sidebar-account";

describe("SidebarAccount", () => {
  it("keeps an astral first character whole in the avatar fallback", () => {
    render(<SidebarAccount name="𝒜lice" />);

    expect(screen.getByText("𝒜")).toBeTruthy();
  });

  it("gives the truncated name and subtitle a tooltip", () => {
    render(<SidebarAccount name="Nguyễn Văn A" subtitle="Engineering" />);

    expect(screen.getByText("Nguyễn Văn A").getAttribute("title")).toBe("Nguyễn Văn A");
    expect(screen.getByText("Engineering").getAttribute("title")).toBe("Engineering");
  });
});
