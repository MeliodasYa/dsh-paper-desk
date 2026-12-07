import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

import plugin, { apply } from "../index.mjs";
import { ownerAdmission } from "../server/auth.mjs";
import { buildBibtex, parseArxivAtomXml, parseArxivId } from "../server/arxiv.mjs";
import { parseDocumentSections } from "../server/parser.mjs";
import { createPaperLibrary } from "../server/library.mjs";

const SAMPLE_ATOM_XML = `<?xml version="1.0" encoding="UTF-8"?>
<feed xmlns="http://www.w3.org/2005/Atom">
  <entry>
    <id>http://arxiv.org/abs/2401.04088v1</id>
    <published>2024-01-12T12:00:00Z</published>
    <updated>2024-01-12T12:00:00Z</updated>
    <title>Sparse Mixture-of-Experts Routing</title>
    <summary>We study sparse top-k expert routing [1, 2] with strong scaling results (Smith et al., 2024).</summary>
    <author><name>Alice Chen</name></author>
    <author><name>Bob Lin</name></author>
    <category term="cs.LG"/>
  </entry>
</feed>`;

test("parseArxivId and Atom XML extraction", () => {
  assert.equal(parseArxivId("https://arxiv.org/abs/2401.04088v1"), "2401.04088v1");
  assert.equal(parseArxivId("https://arxiv.org/pdf/1706.03762.pdf"), "1706.03762");
  assert.equal(parseArxivId("2401.12345"), "2401.12345");

  const meta = parseArxivAtomXml(SAMPLE_ATOM_XML);
  assert.equal(meta.title, "Sparse Mixture-of-Experts Routing");
  assert.deepEqual(meta.authors, ["Alice Chen", "Bob Lin"]);
  assert.equal(meta.published, "2024-01-12");
  const bib = buildBibtex(meta);
  assert.ok(bib.includes("@article{chen2024sparse"));
});

test("markdown parser, local library import, anchored notes, and export", async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "pd-lib-"));
  const mdFile = path.join(dir, "sample.md");
  fs.writeFileSync(mdFile, [
    "# Sample Research Paper",
    "",
    "## 1. Introduction",
    "Transformers rely on attention [1] and $O(N^2)$ scaling.",
    "",
    "## 2. Method",
    "We optimize cross-modal projections (Vaswani et al., 2017).",
  ].join("\n"), "utf8");

  const fakeFetch = async (url) => {
    if (url.includes("export.arxiv.org")) {
      return { ok: true, status: 200, text: async () => SAMPLE_ATOM_XML };
    }
    return { ok: false, status: 404, text: async () => "" };
  };

  const lib = createPaperLibrary({ dataDir: dir, fetchImpl: fakeFetch });
  const arxivPaper = await lib.importArxiv("2401.04088v1");
  assert.equal(arxivPaper.id, "arxiv:2401.04088v1");

  const localPaper = lib.importFile(mdFile);
  assert.equal(localPaper.sections.length, 2);
  assert.ok(localPaper.citations.includes("[1]"));
  assert.ok(localPaper.citations.includes("(Vaswani et al., 2017)"));

  const note = lib.saveNote({
    paperId: localPaper.id,
    paragraphId: "p-2",
    tag: "Method",
    quote: "We optimize cross-modal projections",
    text: "Key insight for parameter efficiency.",
  });
  assert.ok(note.id.startsWith("note_"));

  const mdExport = lib.exportPaper(localPaper.id, "markdown");
  assert.ok(mdExport.includes("### [Method] p-2"));
  assert.ok(mdExport.includes("Key insight for parameter efficiency."));
});

test("ownerAdmission, Cordis tools registration, and client.js smoke check", () => {
  assert.equal(ownerAdmission(null, {}, { principal: { kind: "owner" } }).ok, true);
  assert.equal(ownerAdmission(null, {}, { principal: { kind: "guest" } }).status, 403);

  const tools = [];
  apply({
    inject(deps, fn) {
      if (deps.includes("tools")) fn({ tools: { register: (t) => tools.push(t) } });
    },
  });
  assert.equal(plugin.name, "dsh-paper-desk");
  assert.deepEqual(tools.map((t) => t.name), ["paper_fetch_arxiv", "paper_list_library", "paper_save_note"]);

  let loaded = null;
  globalThis.window = { __ModuleLoader__: { load(def) { loaded = def; } } };
  new Function(fs.readFileSync(path.resolve(import.meta.dirname, "../client.js"), "utf8"))();
  assert.equal(loaded.id, "dsh-paper-desk");
  const fakeReact = {
    Component: class {},
    Fragment: Symbol("Fragment"),
    createElement: () => ({}),
    useState: (v) => [v, () => {}],
    useEffect: () => {},
    useCallback: (f) => f,
    useMemo: (f) => f(),
  };
  const mod = loaded.factory(() => fakeReact);
  const slots = [];
  mod.apply({
    locale: { current: "zh-CN" },
    slots: { inject: (n, fn) => { slots.push(n); fn(); }, register: () => ({}) },
    sidebarRightTabs: { register: () => ({}) },
    effect: (fn) => fn(),
  });
  assert.ok(slots.includes("sidebar.right.pane.tab"));
  delete globalThis.window;
});
