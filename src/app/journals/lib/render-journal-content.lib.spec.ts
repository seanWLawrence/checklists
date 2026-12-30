import { expect, test } from "vitest";
import { renderJournalContent } from "./render-journal-content.lib";

test("restores bullets for legacy journal sections, with Markdown formatting", () => {
  const html = renderJournalContent("## Highlights\nOne **good** thing\n• Another thing\n\n## Dreams\nA dream");
  expect(html).toContain("<ul>\n<li>One <strong>good</strong> thing</li>\n<li>Another thing</li>\n</ul>");
  expect(html).toContain("<li>A dream</li>");
});

test("keeps explicit lists, fenced code, and freeform text without duplicate bullets", () => {
  const html = renderJournalContent("A standalone paragraph\n\n## Ideas\n- Existing bullet\n  - Nested bullet\n\n1. Ordered item\n\n```\nconst x = 1;\n```");
  expect(html).toContain("<p>A standalone paragraph</p>");
  expect(html).toContain("<li>Existing bullet");
  expect(html).toContain("<li>Nested bullet</li>");
  expect(html).toContain("<ol>\n<li>Ordered item</li>\n</ol>");
  expect(html).toContain("<pre><code>const x = 1;");
  expect(html).not.toContain("<li>- Existing bullet");
});

test("does not render raw HTML", () => {
  expect(renderJournalContent("## Notes\n<script>alert(1)</script>")).not.toContain("<script>");
});
