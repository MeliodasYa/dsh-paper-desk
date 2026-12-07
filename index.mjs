/**
 * dsh-paper-desk — Host Entry (Cordis plugin).
 */
import { ownerAdmission, sendJson } from "./server/auth.mjs";
import { createPaperDeskService } from "./server/service.mjs";

export const name = "dsh-paper-desk";

const API_PREFIX = "/dsh-paper-desk/api";

export function apply(ctx) {
  const service = createPaperDeskService({ ctx });

  ctx.inject?.(["tools"], (toolCtx) => {
    const tools = toolCtx?.tools;
    if (!tools?.register) return;

    tools.register({
      name: "paper_fetch_arxiv",
      description: "Import an arXiv paper (by ID or URL) into Paper Desk and return its structured metadata and outline.",
      parameters: {
        type: "object",
        properties: {
          input: { type: "string", description: "arXiv ID or URL, e.g. 2401.00001 or https://arxiv.org/abs/2401.00001" },
        },
        required: ["input"],
      },
      output: {
        schema: { type: "string" },
        render: (_args, value) => [{ type: "text", text: String(value) }],
      },
      async execute(args = {}) {
        const paper = await service.library.importArxiv(args.input);
        return JSON.stringify({
          id: paper.id,
          title: paper.title,
          authors: paper.authors,
          published: paper.published,
          outline: paper.sections.map((s) => ({ id: s.id, title: s.title, paragraphs: s.paragraphs.length })),
        }, null, 2);
      },
    });

    tools.register({
      name: "paper_list_library",
      description: "List papers currently saved in Paper Desk along with reading progress and annotation counts.",
      parameters: { type: "object", properties: {} },
      output: {
        schema: { type: "string" },
        render: (_args, value) => [{ type: "text", text: String(value) }],
      },
      async execute() {
        return JSON.stringify(service.library.listPapers(), null, 2);
      },
    });

    tools.register({
      name: "paper_save_note",
      description: "Save a structured reading note anchored to a paper and optional paragraph ID in Paper Desk.",
      parameters: {
        type: "object",
        properties: {
          paperId: { type: "string", description: "Paper ID (e.g. arxiv:2401.00001)" },
          paragraphId: { type: "string", description: "Optional paragraph anchor ID (e.g. p-3)" },
          tag: { type: "string", enum: ["Method", "Result", "Limitation", "Question"] },
          quote: { type: "string", description: "Short excerpt being annotated" },
          text: { type: "string", description: "Annotation or bilingual takeaway" },
        },
        required: ["paperId", "text"],
      },
      output: {
        schema: { type: "string" },
        render: (_args, value) => [{ type: "text", text: String(value) }],
      },
      async execute(args = {}) {
        const note = service.library.saveNote(args);
        return JSON.stringify(note, null, 2);
      },
    });
  });

  ctx.inject?.(["connection", "webServer"], (webCtx) => {
    const registerFn = () =>
      webCtx.webServer.register({
        kind: "prefix",
        path: API_PREFIX,
        auth: "required",
        handler: async (req, res, peer) => {
          const admission = ownerAdmission(webCtx.connection, req, peer);
          if (!admission.ok) {
            sendJson(res, admission.status, { ok: false, error: "unauthorized" });
            return;
          }
          let url;
          try {
            url = new URL(req.url || "/", "http://localhost");
          } catch {
            sendJson(res, 400, { ok: false, error: "invalid-url" });
            return;
          }
          const route = url.pathname.slice(API_PREFIX.length) || "/";
          try {
            await service.handleHttp(req, res, { route, url, method: req.method || "GET" });
          } catch (error) {
            ctx.logger?.warn?.(`[dsh-paper-desk] API error: ${String(error?.message || error)}`);
            sendJson(res, 500, { ok: false, error: "internal", message: String(error?.message || error) });
          }
        },
      });
    if (typeof webCtx.effect === "function") {
      webCtx.effect(registerFn, "dsh-paper-desk: API routes");
    } else {
      registerFn();
    }
  });
}

export default { name, apply };
