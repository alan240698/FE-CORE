import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { Link } from "./link";

describe("Link", () => {
  it("opens an external link in a new tab without opener or referrer", () => {
    render(
      <Link href="https://example.com" external>
        Docs
      </Link>,
    );
    const link = screen.getByRole("link", { name: "Docs" });
    expect(link.getAttribute("target")).toBe("_blank");
    expect(link.getAttribute("rel")).toBe("noopener noreferrer");
  });

  it("adds noopener noreferrer to a caller's own target=_blank, keeping its rel", () => {
    render(
      <Link href="https://example.com" target="_blank" rel="nofollow noopener">
        Docs
      </Link>,
    );
    expect(screen.getByRole("link", { name: "Docs" }).getAttribute("rel")).toBe(
      "nofollow noopener noreferrer",
    );
  });

  it("leaves rel alone when the link stays in the same tab", () => {
    render(
      <Link href="/help" rel="help">
        Help
      </Link>,
    );
    expect(screen.getByRole("link", { name: "Help" }).getAttribute("rel")).toBe("help");
  });

  it.each(["javascript:alert(1)", " JavaScript:alert(1)", "java\tscript:alert(1)", "vbscript:x"])(
    "drops a script-running href (%j)",
    (href) => {
      render(<Link href={href}>Bad</Link>);
      expect(screen.getByText("Bad").hasAttribute("href")).toBe(false);
    },
  );

  it.each(["/tickets", "https://example.com/a?b=1", "mailto:it@example.com", "#top"])(
    "keeps a safe href (%j)",
    (href) => {
      render(<Link href={href}>Ok</Link>);
      expect(screen.getByText("Ok").getAttribute("href")).toBe(href);
    },
  );

  it("has no href and is aria-disabled when disabled", () => {
    render(
      <Link href="/tickets" disabled>
        Tickets
      </Link>,
    );
    const link = screen.getByText("Tickets");
    expect(link.hasAttribute("href")).toBe(false);
    expect(link.getAttribute("aria-disabled")).toBe("true");
  });
});
