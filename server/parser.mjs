/**
 * Structured document parser for Markdown, TXT, and HTML research papers.
 * Produces stable section/paragraph anchor IDs (p-1, p-2...) and extracts inline citations & math blocks.
 */

function stripHtmlTags(html) {
  return String(html || "")
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, " ")
    .trim();
}

export function extractCitations(text) {
  const found = new Set();
  const str = String(text || "");
  for (const m of str.matchAll(/\[(\d+(?:\s*[-–,]\s*\d+)*)\]/g)) {
    found.add(`[${m[1]}]`);
  }
  for (const m of str.matchAll(/\(([A-Z][A-Za-z-]+(?:\s+et\s+al\.)?(?:,\s*|\s+)\d{4}[a-z]?)\)/g)) {
    found.add(`(${m[1]})`);
  }
  return Array.from(found).slice(0, 80);
}

export function parseDocumentSections(content, format = "markdown") {
  const raw = String(content || "").replace(/\r\n/g, "\n");
  const sections = [];
  let pCounter = 0;

  if (format === "html") {
    const tokens = raw.matchAll(/<(h[1-4]|p|li|blockquote)[^>]*>([\s\S]*?)<\/\1>/gi);
    let current = { id: "sec-0", title: "Overview", level: 1, paragraphs: [] };
    for (const m of tokens) {
      const tag = m[1].toLowerCase();
      const text = stripHtmlTags(m[2]);
      if (!text) continue;
      if (tag.startsWith("h")) {
        if (current.paragraphs.length > 0 || sections.length > 0) {
          sections.push(current);
        }
        current = {
          id: `sec-${sections.length + 1}`,
          title: text,
          level: Number(tag.slice(1)) || 2,
          paragraphs: [],
        };
      } else {
        pCounter += 1;
        current.paragraphs.push({
          id: `p-${pCounter}`,
          text,
          hasMath: /\$\$?[^$]+\$\$?|\\\[|\\\(/.test(text),
        });
      }
    }
    if (current.paragraphs.length > 0 || sections.length === 0) {
      sections.push(current);
    }
  } else {
    const lines = raw.split("\n");
    let current = { id: "sec-0", title: "Abstract & Overview", level: 1, paragraphs: [] };
    let buffer = [];

    const flushBuffer = () => {
      const text = buffer.join(" ").replace(/\s+/g, " ").trim();
      buffer = [];
      if (!text) return;
      pCounter += 1;
      current.paragraphs.push({
        id: `p-${pCounter}`,
        text,
        hasMath: /\$\$?[^$]+\$\$?|\\\[|\\\(/.test(text),
      });
    };

    for (const line of lines) {
      const hMatch = /^(#{1,4})\s+(.+)$/.exec(line.trim());
      if (hMatch) {
        flushBuffer();
        if (current.paragraphs.length > 0) {
          sections.push(current);
        }
        current = {
          id: `sec-${sections.length + 1}`,
          title: hMatch[2].trim(),
          level: hMatch[1].length,
          paragraphs: [],
        };
      } else if (line.trim() === "") {
        flushBuffer();
      } else {
        buffer.push(line.trim());
      }
    }
    flushBuffer();
    if (current.paragraphs.length > 0 || sections.length === 0) {
      sections.push(current);
    }
  }

  return {
    sections,
    citations: extractCitations(sections.flatMap((s) => s.paragraphs.map((p) => p.text)).join("\n")),
    paragraphCount: pCounter,
  };
}
