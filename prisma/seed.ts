import "dotenv/config";
import { prisma } from "../lib/prisma-node";
import { createAdminUser } from "../lib/admin/create-admin-user";
import { sanitizeRichText } from "../lib/sanitize";

const DEFAULT_CATEGORIES = [
  { name: "Craft", slug: "craft", description: "The practice and patience of making things well." },
  { name: "Design", slug: "design", description: "Form, function, and the details that shape experience." },
  { name: "Technology", slug: "technology", description: "Tools, systems, and their place in a thoughtful life." },
  { name: "Field Notes", slug: "field-notes", description: "Observations from the desk, the street, and elsewhere." },
];

const DEMO_POSTS = [
  {
    title: "The Quiet Discipline of Editing",
    slug: "the-quiet-discipline-of-editing",
    excerpt:
      "Good editing is less about removing mistakes and more about finding the shape the piece was always trying to take.",
    categorySlug: "craft",
    tags: ["editing", "writing", "process"],
    content: sanitizeRichText(`
      <p>There is a moment, somewhere between the first draft and the final one, when a piece of writing stops being a pile of sentences and becomes a thing with a shape. Editing is the work of finding that moment.</p>
      <h2>Read it out loud</h2>
      <p>The ear catches what the eye forgives. A sentence that looks reasonable on the page can stumble when spoken. Read the draft aloud, slowly, and listen for the places where you run out of breath or lose the thread.</p>
      <blockquote><p>The best edit is often invisible. The reader simply feels that the writer trusted them.</p></blockquote>
      <h2>Cut with care</h2>
      <p>Removing a paragraph is not failure. It is a decision about attention. Every line asks the reader to spend a little of it, so make each line earn its place.</p>
      <ul><li>Keep the sentences that carry the idea forward.</li><li>Cut the ones that only prove you thought of it.</li><li>Read the ending twice before you change it.</li></ul>
    `),
  },
  {
    title: "A Desk Is a Small Architecture",
    slug: "a-desk-is-a-small-architecture",
    excerpt:
      "The objects we keep within reach quietly decide how we think, what we notice, and how long we are willing to stay.",
    categorySlug: "design",
    tags: ["workspace", "attention", "design"],
    content: sanitizeRichText(`
      <p>A desk is not a surface. It is a small architecture of attention. What sits within arm's reach becomes part of the thinking.</p>
      <h2>Make room for the unfinished</h2>
      <p>Every sustained project needs a place to remain unfinished overnight. A notebook left open, a page with a pencil across it, a screen that has not been closed — these are invitations to return.</p>
      <p>The goal is not minimalism for its own sake. It is a room that remembers what you were doing.</p>
    `),
  },
  {
    title: "Notes on Building Slowly",
    slug: "notes-on-building-slowly",
    excerpt:
      "Speed is useful for experiments. Patience is useful for the things you intend to keep. Knowing which one you are doing is most of the work.",
    categorySlug: "technology",
    tags: ["software", "craft", "process"],
    content: sanitizeRichText(`
      <p>Some software should be built quickly. It is a question, a test, a way of learning what the real problem is. Other software should be built slowly, because it is meant to hold something that matters for years.</p>
      <h2>The question behind the speed</h2>
      <p>When a tool is rushed, it often hides a decision. Slow building is one way to bring the decision into the open, where it can be argued with.</p>
      <pre><code>Make it work.
Make it clear.
Only then make it fast.</code></pre>
      <p>None of this requires ceremony. It requires noticing which parts of the work are load-bearing.</p>
    `),
  },
];

async function seedDemoPosts(authorId: string) {
  for (const [index, demo] of DEMO_POSTS.entries()) {
    const category = await prisma.category.findUnique({ where: { slug: demo.categorySlug } });
    const publishedAt = new Date(Date.now() - (index + 1) * 24 * 60 * 60 * 1000);
    const post = await prisma.post.upsert({
      where: { slug: demo.slug },
      update: {},
      create: {
        title: demo.title,
        slug: demo.slug,
        excerpt: demo.excerpt,
        content: demo.content,
        status: "PUBLISHED",
        publishedAt,
        authorId,
        ...(category ? { categories: { create: [{ categoryId: category.id }] } } : {}),
      },
    });
    for (const tagName of demo.tags) {
      const tag = await prisma.tag.upsert({
        where: { slug: tagName },
        update: {},
        create: { name: tagName, slug: tagName },
      });
      await prisma.postTag.upsert({
        where: { postId_tagId: { postId: post.id, tagId: tag.id } },
        update: {},
        create: { postId: post.id, tagId: tag.id },
      });
    }
  }
  console.log(`✓ Demo content available for ${DEMO_POSTS.length} published stories.`);
}

async function main() {
  for (const category of DEFAULT_CATEGORIES) {
    await prisma.category.upsert({
      where: { slug: category.slug },
      update: {},
      create: category,
    });
  }
  console.log("✓ Default categories are in place.");

  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  const name = process.env.ADMIN_NAME?.trim() || "Editor";

  if (email && password) {
    try {
      const result = await createAdminUser({
        name,
        email,
        password,
        updateExisting: process.env.ADMIN_UPDATE_EXISTING === "true",
      });
      console.log(result.created ? `✓ Admin account created for ${email}.` : `✓ Admin account updated for ${email}.`);
    } catch (error) {
      console.error(`! Admin account was not created: ${error instanceof Error ? error.message : "unknown error"}`);
    }
  } else {
    console.warn("! ADMIN_EMAIL and ADMIN_PASSWORD were not set. Run `npm run admin:create` to create the first admin.");
  }

  if (process.env.SEED_DEMO === "true") {
    const author = await prisma.user.findFirst({ where: { role: "ADMIN" } });
    if (author) {
      await seedDemoPosts(author.id);
    } else {
      console.warn("! Demo posts need an admin author. Create an admin first.");
    }
  }
}

main()
  .catch((error) => {
    console.error("Seed failed", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
