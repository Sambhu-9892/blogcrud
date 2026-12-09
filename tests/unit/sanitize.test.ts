import { describe, expect, it } from "vitest";
import { plainTextFromHtml, sanitizeRichText, sanitizedTextLength } from "@/lib/sanitize";

describe("rich text sanitization", () => {
  it("removes scripts, event handlers, and unsafe URLs", () => {
    const dirty =
      '<p onclick="alert(1)">Hello <script>alert(1)</script><a href="javascript:alert(1)">link</a></p><img src=x onerror="alert(1)">';
    const clean = sanitizeRichText(dirty);
    expect(clean).not.toContain("script");
    expect(clean).not.toContain("onclick");
    expect(clean).not.toContain("onerror");
    expect(clean).not.toContain("javascript:");
    expect(clean).toContain("Hello");
  });

  it("keeps allowed formatting and hardens external links", () => {
    const clean = sanitizeRichText(
      '<h2>Heading</h2><p><strong>Bold</strong> <em>italic</em> <a href="https://example.com">external</a></p>',
    );
    expect(clean).toContain("<h2>Heading</h2>");
    expect(clean).toContain("<strong>Bold</strong>");
    expect(clean).toContain('target="_blank"');
    expect(clean).toContain('rel="noopener noreferrer nofollow"');
  });

  it("counts only visible text", () => {
    expect(plainTextFromHtml("<p>Hello <strong>world</strong></p>")).toBe("Hello world");
    expect(sanitizedTextLength("<p>Hello&nbsp;world</p>")).toBe(11);
  });
});
