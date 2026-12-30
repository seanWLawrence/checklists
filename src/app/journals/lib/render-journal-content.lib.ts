import MarkdownIt from "markdown-it";

const markdown = new MarkdownIt({ html: false, breaks: true });

// Older structured transcripts store each bullet as a plain line beneath a
// level-two section heading. Restore that display convention without changing
// saved text, explicit Markdown lists, code, or freeform text outside sections.
export function renderJournalContent(content: string): string {
  const normalized = content.replace(/\r\n?/g, "\n");
  const lines = normalized.split("\n");
  let inLegacySection = false;

  for (const token of markdown.parse(normalized, {})) {
    if (token.type === "heading_open" && token.level === 0) {
      inLegacySection = token.tag === "h2";
    }
    if (inLegacySection && token.type === "paragraph_open" && token.level === 0 && token.map) {
      const [start, end] = token.map;
      for (let index = start; index < end; index++) {
        if (lines[index].trim()) lines[index] = "- " + lines[index].trim().replace(/^•\s+/, "");
      }
    }
  }

  return markdown.render(lines.join("\n"));
}
