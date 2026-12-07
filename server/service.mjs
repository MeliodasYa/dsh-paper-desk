/**
 * HTTP API service for dsh-paper-desk.
 */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { readJsonBody, sendJson } from "./auth.mjs";
import { createPaperLibrary } from "./library.mjs";

export function resolveDataDir(customDir) {
  if (customDir) return customDir;
  const dshHome = process.env.DSH_HOME || path.join(os.homedir(), ".dsh");
  return path.join(dshHome, "dsh-paper-desk");
}

export function createPaperDeskService({ dataDir, fetchImpl } = {}) {
  const dir = resolveDataDir(dataDir);
  fs.mkdirSync(dir, { recursive: true });
  const library = createPaperLibrary({ dataDir: dir, fetchImpl });

  async function handleHttp(req, res, { route, url, method }) {
    if (method === "GET" && (route === "/library" || route === "/")) {
      sendJson(res, 200, { ok: true, items: library.listPapers() });
      return;
    }

    if (method === "GET" && route === "/paper") {
      const id = url.searchParams.get("id") || "";
      const paper = library.getPaper(id);
      sendJson(res, paper ? 200 : 404, paper ? { ok: true, paper } : { ok: false, error: "not-found" });
      return;
    }

    if (method === "DELETE" && route === "/paper") {
      const id = url.searchParams.get("id") || "";
      const deleted = library.deletePaper(id);
      sendJson(res, deleted ? 200 : 404, { ok: deleted });
      return;
    }

    if (method === "POST" && route === "/import/arxiv") {
      const body = await readJsonBody(req);
      const paper = await library.importArxiv(body.input);
      sendJson(res, 200, { ok: true, paper });
      return;
    }

    if (method === "POST" && route === "/import/file") {
      const body = await readJsonBody(req);
      const paper = library.importFile(body.filePath);
      sendJson(res, 200, { ok: true, paper });
      return;
    }

    if (method === "POST" && route === "/import/text") {
      const body = await readJsonBody(req);
      const paper = library.importText({
        title: body.title,
        content: body.content,
        authors: body.authors,
        format: body.format || "markdown",
      });
      sendJson(res, 200, { ok: true, paper });
      return;
    }

    if (method === "POST" && route === "/note") {
      const body = await readJsonBody(req);
      if (body.action === "delete") {
        const ok = library.deleteNote(body.paperId, body.noteId);
        sendJson(res, ok ? 200 : 404, { ok });
        return;
      }
      const note = library.saveNote(body);
      sendJson(res, 200, { ok: true, note });
      return;
    }

    if (method === "POST" && route === "/progress") {
      const body = await readJsonBody(req);
      const progress = library.updateProgress(body.paperId, body.progress);
      sendJson(res, progress !== null ? 200 : 404, { ok: progress !== null, progress });
      return;
    }

    if (method === "GET" && route === "/export") {
      const id = url.searchParams.get("id") || "";
      const format = url.searchParams.get("format") || "markdown";
      const content = library.exportPaper(id, format);
      sendJson(res, content !== null ? 200 : 404, content !== null ? { ok: true, format, content } : { ok: false, error: "not-found" });
      return;
    }

    sendJson(res, 404, { ok: false, error: "not-found", route });
  }

  return { dataDir: dir, library, handleHttp };
}
