import { describe, expect, it } from "vitest";
import { isValidSlug, slugFromTitle, slugify } from "@/lib/slug";

describe("slug helpers", () => {
  it("normalizes accents, punctuation, and spacing", () => {
    expect(slugify("  Crème Brûlée & Café—Notes  ")).toBe("creme-brulee-cafe-notes");
    expect(slugify("Don't Panic!")).toBe("dont-panic");
  });

  it("collapses separators and removes edge hyphens", () => {
    expect(slugify("--Hello___World--")).toBe("hello-world");
    expect(slugify("a".repeat(120))).toHaveLength(96);
  });

  it("falls back to post for titles without slug characters", () => {
    expect(slugFromTitle("—")).toBe("post");
    expect(slugFromTitle("Design")).toBe("design");
  });

  it("validates allowed slug shapes", () => {
    expect(isValidSlug("field-notes-2")).toBe(true);
    expect(isValidSlug("Field-Notes")).toBe(false);
    expect(isValidSlug("double--hyphen")).toBe(false);
    expect(isValidSlug("-leading")).toBe(false);
    expect(isValidSlug("trailing-")).toBe(false);
  });
});
