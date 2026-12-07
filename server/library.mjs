/**
 * Local paper library, reading progress, paragraph-anchored notes, and Markdown/BibTeX exporter.
 */
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { buildBibtex, fetchArxivPaper } from "./arxiv.mjs";
import { parseDocumentSections } from "./parser.mjs";

export function createPaperLibrary({ dataDir, fetchImpl = fetch }) {
  fs.mkdirSync(dataDir, { recursive: true });
  const libPath = path.join(dataDir, "library.json");

  function loadAll() {
    try {
      if (fs.existsSync(libPath)) {
        const data = JSON.parse(fs.readFileSync(libPath, "utf8"));
        if (Array.isArray(data?.papers)) return data;
      }
    } catch {
      /* fallback */
    }
    return { papers: [] };
  }

  function saveAll(data) {
    fs.writeFileSync(libPath, JSON.stringify(data, null, 2), "utf8");
  }

  function upsertPaper(paper) {
    const db = loadAll();
    const idx = db.papers.findIndex((p) => p.id === paper.id);
    const now = Date.now();
    const record = {
      progress: 0,
      notes: [],
      createdAt: now,
      ...(idx >= 0 ? db.papers[idx] : {}),
      ...paper,
      updatedAt: now,
    };
    if (!record.bibtex) record.bibtex = buildBibtex(record);
    if (idx >= 0) db.papers[idx] = record;
    else db.papers.unshift(record);
    saveAll(db);
    return record;
  }

  async function importArxiv(input) {
    const paper = await fetchArxivPaper(input, fetchImpl);
    return upsertPaper({ ...paper, id: `arxiv:${paper.arxivId}` });
  }

  function importText({ title, content, authors = [], format = "markdown", sourcePath = "" }) {
    const parsed = parseDocumentSections(content, format);
    const cleanTitle = String(title || "Untitled Paper").trim();
    const id = `doc_${crypto.createHash("sha1").update(cleanTitle + sourcePath).digest("hex").slice(0, 12)}`;
    return upsertPaper({
      id,
      title: cleanTitle,
      authors: Array.isArray(authors) ? authors : [String(authors || "")].filter(Boolean),
      abstract: parsed.sections[0]?.paragraphs[0]?.text || "",
      published: new Date().toISOString().slice(0, 10),
      sourceType: sourcePath ? "file" : "text",
      sourcePath,
      sections: parsed.sections,
      citations: parsed.citations,
      paragraphCount: parsed.paragraphCount,
    });
  }

  function importFile(filePath) {
    const abs = path.resolve(String(filePath || ""));
    if (!fs.existsSync(abs)) throw new Error(`File not found: ${abs}`);
    const ext = path.extname(abs).toLowerCase();
    if (![".md", ".markdown", ".txt", ".html", ".htm"].includes(ext)) {
      throw new Error("Supported formats: .md, .markdown, .txt, .html");
    }
    const raw = fs.readFileSync(abs, "utf8");
    const format = ext === ".html" || ext === ".htm" ? "html" : "markdown";
    const h1 = /^#\s+(.+)$/m.exec(raw)?.[1]?.trim();
    const title = h1 || path.basename(abs, ext);
    return importText({ title, content: raw, format, sourcePath: abs });
  }

  function listPapers() {
    return loadAll().papers.map((p) => ({
      id: p.id,
      arxivId: p.arxivId || null,
      title: p.title,
      authors: p.authors || [],
      published: p.published || "",
      sourceType: p.sourceType,
      progress: p.progress || 0,
      noteCount: (p.notes || []).length,
      paragraphCount: p.paragraphCount || 0,
      updatedAt: p.updatedAt,
    }));
  }

  function getPaper(id) {
    return loadAll().papers.find((p) => p.id === id) || null;
  }

  function deletePaper(id) {
    const db = loadAll();
    const before = db.papers.length;
    db.papers = db.papers.filter((p) => p.id !== id);
    saveAll(db);
    return db.papers.length < before;
  }

  function saveNote({ paperId, sectionId = "", paragraphId = "", quote = "", tag = "Method", text }) {
    const db = loadAll();
    const paper = db.papers.find((p) => p.id === paperId);
    if (!paper) throw new Error("Paper not found");
    const note = {
      id: `note_${Date.now().toString(36)}_${crypto.randomBytes(3).toString("hex")}`,
      sectionId,
      paragraphId,
      quote: String(quote || "").slice(0, 600),
      tag: ["Method", "Result", "Limitation", "Question"].includes(tag) ? tag : "Method",
      text: String(text || "").trim(),
      createdAt: Date.now(),
    };
    paper.notes = paper.notes || [];
    paper.notes.unshift(note);
    paper.updatedAt = Date.now();
    saveAll(db);
    return note;
  }

  function deleteNote(paperId, noteId) {
    const db = loadAll();
    const paper = db.papers.find((p) => p.id === paperId);
    if (!paper) return false;
    paper.notes = (paper.notes || []).filter((n) => n.id !== noteId);
    saveAll(db);
    return true;
  }

  function updateProgress(paperId, progress) {
    const db = loadAll();
    const paper = db.papers.find((p) => p.id === paperId);
    if (!paper) return null;
    paper.progress = Math.max(0, Math.min(100, Number(progress) || 0));
    paper.updatedAt = Date.now();
    saveAll(db);
    return paper.progress;
  }

  function exportPaper(paperId, format = "markdown") {
    const paper = getPaper(paperId);
    if (!paper) return null;
    if (format === "bibtex") return paper.bibtex || buildBibtex(paper);

    const lines = [
      `# ${paper.title}`,
      "",
      paper.authors?.length ? `- **Authors**: ${paper.authors.join(", ")}` : "",
      paper.published ? `- **Date**: ${paper.published}` : "",
      paper.absUrl ? `- **URL**: ${paper.absUrl}` : "",
      "",
      "## BibTeX",
      "```bibtex",
      paper.bibtex || buildBibtex(paper),
      "```",
      "",
      "## Reading Notes",
    ].filter((l) => l !== null);

    if (!paper.notes?.length) {
      lines.push("_No annotations yet._");
    } else {
      for (const n of paper.notes) {
        lines.push(`### [${n.tag}] ${n.paragraphId || n.sectionId || "General"}`);
        if (n.quote) lines.push(`> ${n.quote}`);
        if (n.text) lines.push(n.text);
        lines.push("");
      }
    }
    return lines.join("\n");
  }

  return {
    importArxiv,
    importText,
    importFile,
    listPapers,
    getPaper,
    deletePaper,
    saveNote,
    deleteNote,
    updateProgress,
    exportPaper,
  };
}
