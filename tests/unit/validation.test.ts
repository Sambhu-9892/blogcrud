import { describe, expect, it } from "vitest";
import { fieldErrors, postInputSchema, splitTags } from "@/lib/validation";

const validPost = {
  title: "A Quiet Test",
  slug: "a-quiet-test",
  excerpt: "A sufficiently long excerpt for validation.",
  content: "<p>This is enough content to pass validation.</p>",
  featuredImage: "",
  featuredImageKey: "",
  status: "DRAFT",
  categoryIds: [],
  tags: ["Design", "design", "Field Notes"],
};

describe("post validation", () => {
  it("accepts a valid post and normalizes optional fields", () => {
    const parsed = postInputSchema.parse(validPost);
    expect(parsed.featuredImage).toBeNull();
    expect(parsed.featuredImageKey).toBeNull();
    expect(parsed.tags).toEqual(["Design", "Field Notes"]);
  });

  it("rejects unsafe slug shapes and short content", () => {
    const result = postInputSchema.safeParse({
      ...validPost,
      slug: "Not A Slug",
      content: "<p>short</p>",
    });
    expect(result.success).toBe(false);
    if (!result.success) {
      const errors = fieldErrors(result.error);
      expect(errors.slug).toContain("lowercase letters");
      expect(errors.content).toContain("at least 10");
    }
  });

  it("splits comma-separated tag input", () => {
    expect(splitTags(" one, two ,, three ")).toEqual(["one", "two", "three"]);
  });
});
