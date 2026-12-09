import { afterEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { ShellSidebar } from "./shell-sidebar";
import type { ShellSidebarSection } from "./shell-sidebar";

const LONG_LABEL = "A page name far too long to fit the sidebar width";

// `useStoredFlag` caches per key for the module's lifetime, so each test that toggles a
// group uses its own id.
function sections(groupLabel = "Projects", groupId = "projects"): ShellSidebarSection[] {
  return [
    {
      label: "",
      items: [
        { label: LONG_LABEL, caption: "Area", onSelect: vi.fn() },
        {
          id: groupId,
          label: groupLabel,
          children: [{ id: "alpha", label: "Alpha", onSelect: vi.fn() }],
        },
      ],
    },
  ];
}

afterEach(() => {
  window.localStorage.clear();
});

describe("ShellSidebar", () => {
  it("gives every row its full text as a tooltip", () => {
    render(<ShellSidebar ariaLabel="Pages" sections={sections()} />);

    expect(screen.getByRole("button", { name: new RegExp(LONG_LABEL) }).title).toBe(
      `${LONG_LABEL} - Area`,
    );
  });

  it("ties a group toggle to the list it opens", () => {
    render(<ShellSidebar ariaLabel="Pages" sections={sections()} />);

    const toggle = screen.getByRole("button", { name: "Projects" });
    const list = document.getElementById(toggle.getAttribute("aria-controls") ?? "");

    expect(list?.getAttribute("aria-label")).toBe("Projects");
    expect(toggle.getAttribute("aria-expanded")).toBe("false");
    expect(list?.hasAttribute("inert")).toBe(true);

    fireEvent.click(toggle);
    expect(toggle.getAttribute("aria-expanded")).toBe("true");
    expect(list?.hasAttribute("inert")).toBe(false);
  });

  it("remembers a group opened by hand under its id, so a new locale keeps it", () => {
    const { unmount } = render(
      <ShellSidebar ariaLabel="Pages" sections={sections("Projects", "stored")} />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Projects" }));
    unmount();

    expect(window.localStorage.getItem("archetype.sidebar.group.stored")).toBe("1");

    render(<ShellSidebar ariaLabel="Trang" sections={sections("Dự án", "stored")} />);
    expect(screen.getByRole("button", { name: "Dự án" }).getAttribute("aria-expanded")).toBe(
      "true",
    );
  });

  it("disables a disabled row natively, without a redundant aria-disabled", () => {
    render(
      <ShellSidebar
        ariaLabel="Pages"
        sections={[{ label: "", items: [{ label: "Soon", disabled: true, onSelect: vi.fn() }] }]}
      />,
    );

    const row = screen.getByRole("button", { name: "Soon" }) as HTMLButtonElement;
    expect(row.disabled).toBe(true);
    expect(row.hasAttribute("aria-disabled")).toBe(false);
  });
});
