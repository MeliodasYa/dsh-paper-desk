/**
 * arXiv ID parser, Atom XML metadata extractor, BibTeX builder, and optional ar5iv/arXiv HTML section fetcher.
 */
import { parseDocumentSections } from "./parser.mjs";

export function parseArxivId(input) {
  const s = String(input || "").trim();
  if (!s) return null;
  // Matches 2501.01234, 2501.01234v2, https://arxiv.org/abs/2501.01234, https://arxiv.org/pdf/2501.01234.pdf
  const newStyle = /(?:arxiv\.org\/(?:abs|pdf|html)\/)?(\d{4}\.\d{4,5}(?:v\d+)?)(?:\.pdf)?/i.exec(s);
  if (newStyle) return newStyle[1];
  // Legacy style e.g. cs/0501001
  const oldStyle = /(?:arxiv\.org\/(?:abs|pdf|html)\/)?([a-z-]+\/\d{7}(?:v\d+)?)(?:\.pdf)?/i.exec(s);
  if (oldStyle) return oldStyle[1];
  return null;
}

function decodeXml(str) {
  return String(str || "")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, " ")
    .trim();
}

export function parseArxivAtomXml(xml, fallbackId = "") {
  const entryMatch = /<entry>([\s\S]*?)<\/entry>/i.exec(String(xml || ""));
  if (!entryMatch) throw new Error("No paper entry found in arXiv Atom response");
  const entry = entryMatch[1];

  const tagText = (tag) => {
    const m = new RegExp(`<${tag}[^>]*>([\\s\\S]*?)<\\/${tag}>`, "i").exec(entry);
    return m ? decodeXml(m[1]) : "";
  };

  const title = tagText("title");
  if (!title) throw new Error("Missing paper title in arXiv XML");

  const authors = [];
  for (const am of entry.matchAll(/<author>\s*<name>([\s\S]*?)<\/name>[\s\S]*?<\/author>/gi)) {
    const name = decodeXml(am[1]);
    if (name) authors.push(name);
  }

  const categories = [];
  for (const cm of entry.matchAll(/<category[^>]*term="([^"]+)"/gi)) {
    categories.push(cm[1]);
  }

  const idUrl = tagText("id");
  const id = parseArxivId(idUrl) || fallbackId;
  const abstract = tagText("summary");
  const published = tagText("published").slice(0, 10);
  const updated = tagText("updated").slice(0, 10);

  return {
    id,
    arxivId: id,
    title,
    authors,
    abstract,
    published,
    updated,
    categories,
    absUrl: id ? `https://arxiv.org/abs/${id}` : idUrl,
    pdfUrl: id ? `https://arxiv.org/pdf/${id}.pdf` : "",
  };
}

export function buildBibtex(paper) {
  const firstAuthor = (paper.authors?.[0] || "unknown").split(/\s+/).pop().toLowerCase().replace(/[^a-z0-9]/g, "");
  const year = (paper.published || String(new Date().getFullYear())).slice(0, 4);
  const firstWord = (paper.title || "paper").toLowerCase().replace(/[^a-z0-9\s]/g, "").trim().split(/\s+/)[0] || "paper";
  const key = `${firstAuthor}${year}${firstWord}`;
  const authorsStr = (paper.authors || ["Unknown"]).join(" and ");

  if (paper.arxivId) {
    return `@article{${key},\n  title={${paper.title}},\n  author={${authorsStr}},\n  journal={arXiv preprint arXiv:${paper.arxivId}},\n  year={${year}},\n  url={${paper.absUrl || `https://arxiv.org/abs/${paper.arxivId}`}}\n}`;
  }
  return `@misc{${key},\n  title={${paper.title}},\n  author={${authorsStr}},\n  year={${year}}\n}`;
}

export async function fetchArxivPaper(input, fetchImpl = fetch) {
  const id = parseArxivId(input);
  if (!id) throw new Error("Invalid arXiv ID or URL");

  const apiUrl = `https://export.arxiv.org/api/query?id_list=${encodeURIComponent(id)}`;
  const res = await fetchImpl(apiUrl, { headers: { "User-Agent": "dsh-paper-desk/0.1.0" } });
  if (!res.ok) throw new Error(`arXiv API returned HTTP ${res.status}`);
  const xml = await res.text();
  const meta = parseArxivAtomXml(xml, id);

  // Try fetching full HTML version from arxiv.org/html/<id> when available
  let parsed = null;
  try {
    const htmlRes = await fetchImpl(`https://arxiv.org/html/${encodeURIComponent(id)}`, {
      headers: { "User-Agent": "dsh-paper-desk/0.1.0" },
    });
    if (htmlRes.ok) {
      const html = await htmlRes.text();
      if (html && html.includes("<p")) {
        const doc = parseDocumentSections(html, "html");
        if (doc.paragraphCount >= 3) parsed = doc;
      }
    }
  } catch {
    /* fallback to abstract only */
  }

  if (!parsed) {
    parsed = parseDocumentSections(`# Abstract\n\n${meta.abstract}\n`, "markdown");
  }

  return {
    ...meta,
    sourceType: "arxiv",
    bibtex: buildBibtex(meta),
    sections: parsed.sections,
    citations: parsed.citations,
    paragraphCount: parsed.paragraphCount,
  };
}
