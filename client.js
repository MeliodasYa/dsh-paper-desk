/**
 * dsh-paper-desk — Browser UI (Apple Editorial Research Reader, zero external deps).
 */
window.__ModuleLoader__.load({
  id: "dsh-paper-desk",
  factory: (require) => {
    const React = require("react");
    const { useState, useEffect, useCallback, useMemo } = React;
    const h = React.createElement;

    const PANEL_ID = "dsh-paper-desk-panel";
    const SIDE_ID = "dsh-paper-desk-side";
    const API_BASE = "/dsh-paper-desk/api";
    const STYLE_ID = "dsh-paper-desk-style";

    const I18N = {
      en: {
        title: "Paper Desk",
        subtitle: "Bilingual Research Reader, Paragraph Anchors & BibTeX Notes",
        importArxiv: "Import arXiv",
        importFile: "Import Local File",
        arxivPlaceholder: "arXiv ID or URL (e.g. 2401.00001)...",
        filePlaceholder: "Local .md / .txt / .html file path...",
        importBtn: "Import",
        library: "Library",
        outline: "Outline",
        notes: "Notes",
        askDsh: "Ask DSH",
        annotate: "Annotate",
        copyBibtex: "Copy BibTeX",
        exportMd: "Export Notes",
        progress: "Progress",
        saveNote: "Save Note",
        notePlaceholder: "Write bilingual summary or critique...",
        emptyLib: "Import an arXiv paper or local Markdown document to begin structured reading.",
        emptyNotes: "Click any paragraph to anchor a reading note or send only that excerpt to DSH.",
        copied: "Copied to clipboard",
        sentToChat: "Excerpt sent to chat draft",
        allTags: "All",
        Method: "Method",
        Result: "Result",
        Limitation: "Limitation",
        Question: "Question",
      },
      zh: {
        title: "Paper Desk 论文精读台",
        subtitle: "arXiv 导入 · 段落级批注 · 划段提问 · BibTeX/Markdown 导出",
        importArxiv: "导入 arXiv",
        importFile: "导入本地文档",
        arxivPlaceholder: "输入 arXiv ID 或链接（如 2401.00001）...",
        filePlaceholder: "输入本地 .md / .txt / .html 文件路径...",
        importBtn: "导入",
        library: "文献库",
        outline: "目录大纲",
        notes: "精读笔记",
        askDsh: "向 DSH 提问",
        annotate: "记批注",
        copyBibtex: "复制 BibTeX",
        exportMd: "导出笔记",
        progress: "阅读进度",
        saveNote: "保存笔记",
        notePlaceholder: "写下核心推导、方法拆解或双语批注...",
        emptyLib: "在上方输入 arXiv 编号或本地论文路径，即可开启分屏结构化精读。",
        emptyNotes: "点击任意段落即可锚定记笔记，或只把该段发给 DSH 追问，大幅节省上下文 Token。",
        copied: "已复制到剪贴板",
        sentToChat: "已把该段引用填入对话草稿",
        allTags: "全部",
        Method: "方法",
        Result: "结论",
        Limitation: "局限",
        Question: "疑问",
      },
    };

    const CSS = `
.pd-root {
  --pd-bg: #f5f5f7; --pd-surface: #ffffff; --pd-surface-2: rgba(255,255,255,0.78);
  --pd-fill: rgba(118,118,128,0.12); --pd-border: rgba(60,60,67,0.12);
  --pd-text: #1d1d1f; --pd-text-2: rgba(29,29,31,0.68); --pd-text-3: rgba(29,29,31,0.45);
  --pd-indigo: #5856d6; --pd-indigo-tint: rgba(88,86,214,0.12);
  --pd-blue: #0071e3; --pd-blue-tint: rgba(0,113,227,0.12);
  --pd-amber: #b26a00; --pd-amber-tint: rgba(255,204,0,0.22);
  --pd-font: -apple-system, BlinkMacSystemFont, "SF Pro Display", "SF Pro Text", "PingFang SC", sans-serif;
  font-family: var(--pd-font); color: var(--pd-text); background: var(--pd-bg);
  height: 100%; display: flex; flex-direction: column; overflow: hidden;
  -webkit-font-smoothing: antialiased;
}
html.dark .pd-root, [data-theme="dark"] .pd-root, [data-color-mode="dark"] .pd-root {
  --pd-bg: #000000; --pd-surface: #1c1c1e; --pd-surface-2: rgba(28,28,30,0.78);
  --pd-fill: rgba(118,118,128,0.24); --pd-border: rgba(255,255,255,0.12);
  --pd-text: #f5f5f7; --pd-text-2: rgba(245,245,247,0.72); --pd-text-3: rgba(245,245,247,0.45);
  --pd-indigo: #5e5ce6; --pd-indigo-tint: rgba(94,92,230,0.20);
  --pd-blue: #0a84ff; --pd-blue-tint: rgba(10,132,255,0.18);
  --pd-amber: #ffd60a; --pd-amber-tint: rgba(255,214,10,0.18);
}
@media (prefers-color-scheme: dark) {
  .pd-root {
    --pd-bg: #000000; --pd-surface: #1c1c1e; --pd-surface-2: rgba(28,28,30,0.78);
    --pd-fill: rgba(118,118,128,0.24); --pd-border: rgba(255,255,255,0.12);
    --pd-text: #f5f5f7; --pd-text-2: rgba(245,245,247,0.72); --pd-text-3: rgba(245,245,247,0.45);
    --pd-indigo: #5e5ce6; --pd-indigo-tint: rgba(94,92,230,0.20);
    --pd-blue: #0a84ff; --pd-blue-tint: rgba(10,132,255,0.18);
    --pd-amber: #ffd60a; --pd-amber-tint: rgba(255,214,10,0.18);
  }
}
.pd-num { font-variant-numeric: tabular-nums; }
.pd-bar {
  display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 12px 16px;
  background: var(--pd-surface-2); backdrop-filter: blur(20px) saturate(180%); -webkit-backdrop-filter: blur(20px) saturate(180%);
  border-bottom: 1px solid var(--pd-border); flex-wrap: wrap;
}
.pd-import { display: flex; gap: 8px; padding: 10px 16px; border-bottom: 1px solid var(--pd-border); align-items: center; flex-wrap: wrap; }
.pd-seg { display: inline-flex; padding: 2px; gap: 2px; background: var(--pd-fill); border-radius: 10px; }
.pd-seg button { border: 0; background: transparent; color: var(--pd-text-2); font-size: 12px; font-weight: 500; padding: 4px 10px; border-radius: 8px; cursor: pointer; }
.pd-seg button[aria-selected="true"] { background: var(--pd-surface); color: var(--pd-text); box-shadow: 0 1px 3px rgba(0,0,0,0.12); }
.pd-input {
  background: var(--pd-fill); border: 1px solid transparent; border-radius: 10px;
  padding: 7px 11px; font-size: 13px; color: var(--pd-text); outline: none; flex: 1; min-width: 160px;
}
.pd-input:focus { background: var(--pd-surface); border-color: var(--pd-indigo); box-shadow: 0 0 0 3px var(--pd-indigo-tint); }
.pd-btn {
  border: 0; border-radius: 9999px; font-size: 12px; font-weight: 500; padding: 5px 12px; cursor: pointer;
  background: var(--pd-fill); color: var(--pd-text); display: inline-flex; align-items: center; gap: 5px;
}
.pd-btn-primary { background: var(--pd-indigo); color: #fff; }
.pd-layout { flex: 1; display: flex; overflow: hidden; min-height: 0; }
.pd-layout.compact { flex-direction: column; }
.pd-col-left { width: 240px; border-right: 1px solid var(--pd-border); overflow-y: auto; padding: 10px; flex-shrink: 0; display: flex; flex-direction: column; gap: 6px; }
.pd-layout.compact .pd-col-left { width: 100%; max-height: 150px; border-right: 0; border-bottom: 1px solid var(--pd-border); }
.pd-reader { flex: 1; overflow-y: auto; padding: 18px 22px; }
.pd-col-notes { width: 290px; border-left: 1px solid var(--pd-border); overflow-y: auto; padding: 12px; flex-shrink: 0; display: flex; flex-direction: column; gap: 10px; }
.pd-layout.compact .pd-col-notes { width: 100%; max-height: 220px; border-left: 0; border-top: 1px solid var(--pd-border); }
.pd-paper-item { padding: 8px 10px; border-radius: 10px; cursor: pointer; background: var(--pd-surface); border: 1px solid transparent; }
.pd-paper-item.active { border-color: var(--pd-indigo); background: var(--pd-indigo-tint); }
.pd-sec-title { font-size: 17px; font-weight: 600; letter-spacing: -0.02em; margin: 18px 0 10px; }
.pd-para {
  padding: 10px 12px; border-radius: 12px; margin-bottom: 8px; line-height: 1.65; font-size: 14px;
  background: var(--pd-surface); border: 1px solid var(--pd-border); transition: border-color 160ms ease;
}
.pd-para:hover { border-color: var(--pd-indigo); }
.pd-para.has-note { border-left: 3px solid var(--pd-indigo); }
.pd-para-actions { display: flex; justify-content: space-between; align-items: center; margin-top: 6px; gap: 8px; }
.pd-badge { display: inline-flex; padding: 2px 8px; border-radius: 9999px; font-size: 11px; font-weight: 500; background: var(--pd-indigo-tint); color: var(--pd-indigo); }
.pd-note-card { background: var(--pd-surface); border: 1px solid var(--pd-border); border-radius: 12px; padding: 10px 12px; }
`;

    function ensureStyle() {
      if (typeof document === "undefined" || document.getElementById(STYLE_ID)) return;
      const el = document.createElement("style");
      el.id = STYLE_ID;
      el.textContent = CSS;
      document.head.appendChild(el);
    }

    function BookIcon({ size = 18 }) {
      return h("svg", { width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.75, strokeLinecap: "round", strokeLinejoin: "round" },
        h("path", { d: "M4 19.5A2.5 2.5 0 0 1 6.5 17H20" }),
        h("path", { d: "M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" })
      );
    }

    async function apiFetch(path, opts = {}) {
      const res = await fetch(`${API_BASE}${path}`, {
        headers: { "Content-Type": "application/json", ...(opts.headers || {}) },
        ...opts,
      });
      return res.json();
    }

    class ErrorBoundary extends React.Component {
      constructor(props) { super(props); this.state = { error: null }; }
      static getDerivedStateFromError(error) { return { error }; }
      render() {
        if (this.state.error) return h("div", { className: "pd-root", style: { padding: 16 } }, String(this.state.error.message || this.state.error));
        return this.props.children;
      }
    }

    function PaperDeskPanel({ defaultLang = "zh", compact = false, onPlaceDraft }) {
      const [lang, setLang] = useState(defaultLang);
      const t = I18N[lang] || I18N.en;
      const [importKind, setImportKind] = useState("arxiv");
      const [importVal, setImportVal] = useState("");
      const [papers, setPapers] = useState([]);
      const [activePaper, setActivePaper] = useState(null);
      const [selectedPara, setSelectedPara] = useState(null);
      const [noteTag, setNoteTag] = useState("Method");
      const [noteText, setNoteText] = useState("");
      const [tagFilter, setTagFilter] = useState("all");
      const [toast, setToast] = useState("");

      useEffect(() => { ensureStyle(); }, []);

      const showToast = (msg) => {
        setToast(msg);
        setTimeout(() => setToast(""), 2400);
      };

      const loadLibrary = useCallback(async () => {
        try {
          const res = await apiFetch("/library");
          if (res?.ok) {
            setPapers(res.items || []);
            if (!activePaper && res.items?.length > 0) {
              const p = await apiFetch(`/paper?id=${encodeURIComponent(res.items[0].id)}`);
              if (p?.ok) setActivePaper(p.paper);
            }
          }
        } catch { /* ignore */ }
      }, [activePaper]);

      useEffect(() => { loadLibrary(); }, []);

      const openPaper = async (id) => {
        const res = await apiFetch(`/paper?id=${encodeURIComponent(id)}`);
        if (res?.ok) setActivePaper(res.paper);
      };

      const doImport = async (e) => {
        e.preventDefault();
        if (!importVal.trim()) return;
        const path = importKind === "arxiv" ? "/import/arxiv" : "/import/file";
        const payload = importKind === "arxiv" ? { input: importVal.trim() } : { filePath: importVal.trim() };
        const res = await apiFetch(path, { method: "POST", body: JSON.stringify(payload) });
        if (res?.ok && res.paper) {
          setImportVal("");
          setActivePaper(res.paper);
          loadLibrary();
        }
      };

      const submitNote = async (e) => {
        e.preventDefault();
        if (!activePaper || !noteText.trim()) return;
        const res = await apiFetch("/note", {
          method: "POST",
          body: JSON.stringify({
            paperId: activePaper.id,
            sectionId: selectedPara?.sectionId || "",
            paragraphId: selectedPara?.id || "",
            quote: selectedPara?.text || "",
            tag: noteTag,
            text: noteText.trim(),
          }),
        });
        if (res?.ok) {
          setNoteText("");
          setSelectedPara(null);
          openPaper(activePaper.id);
          loadLibrary();
        }
      };

      const askAboutPara = async (sec, para) => {
        if (!activePaper) return;
        const prompt = `Paper: "${activePaper.title}" (${activePaper.arxivId || activePaper.id})\nSection: ${sec.title} [${para.id}]\nExcerpt: "${para.text}"\n\nPlease explain the key intuition, mathematical/technical details, and implications of this passage.`;
        if (onPlaceDraft && (await onPlaceDraft(prompt))) {
          showToast(t.sentToChat);
          return;
        }
        try {
          await navigator.clipboard?.writeText?.(prompt);
          showToast(t.copied);
        } catch { /* ignore */ }
      };

      const copyExport = async (format) => {
        if (!activePaper) return;
        const res = await apiFetch(`/export?id=${encodeURIComponent(activePaper.id)}&format=${format}`);
        if (res?.ok) {
          try { await navigator.clipboard?.writeText?.(res.content); } catch { /* ignore */ }
          showToast(t.copied);
        }
      };

      const noteParaIds = useMemo(() => new Set((activePaper?.notes || []).map((n) => n.paragraphId).filter(Boolean)), [activePaper]);
      const filteredNotes = useMemo(() => {
        const list = activePaper?.notes || [];
        return tagFilter === "all" ? list : list.filter((n) => n.tag === tagFilter);
      }, [activePaper, tagFilter]);

      return h("div", { className: "pd-root" },
        h("div", { className: "pd-bar" },
          h("div", { style: { display: "flex", alignItems: "center", gap: 10 } },
            h("div", { style: { width: 32, height: 32, borderRadius: 9, background: "var(--pd-indigo-tint)", color: "var(--pd-indigo)", display: "inline-flex", alignItems: "center", justifyContent: "center" } }, h(BookIcon, { size: 17 })),
            h("div", null,
              h("div", { style: { fontSize: 15, fontWeight: 600 } }, t.title),
              !compact && h("div", { style: { fontSize: 11, color: "var(--pd-text-2)" } }, t.subtitle)
            )
          ),
          h("div", { style: { display: "flex", gap: 8, alignItems: "center" } },
            toast && h("span", { className: "pd-badge" }, toast),
            activePaper && h("button", { className: "pd-btn", onClick: () => copyExport("bibtex") }, t.copyBibtex),
            activePaper && h("button", { className: "pd-btn", onClick: () => copyExport("markdown") }, t.exportMd),
            h("button", { className: "pd-btn", onClick: () => setLang(lang === "zh" ? "en" : "zh") }, lang === "zh" ? "EN" : "中文")
          )
        ),
        h("form", { className: "pd-import", onSubmit: doImport },
          h("div", { className: "pd-seg" },
            h("button", { type: "button", "aria-selected": String(importKind === "arxiv"), onClick: () => setImportKind("arxiv") }, t.importArxiv),
            h("button", { type: "button", "aria-selected": String(importKind === "file"), onClick: () => setImportKind("file") }, t.importFile)
          ),
          h("input", {
            className: "pd-input",
            value: importVal,
            onChange: (e) => setImportVal(e.target.value),
            placeholder: importKind === "arxiv" ? t.arxivPlaceholder : t.filePlaceholder,
          }),
          h("button", { type: "submit", className: "pd-btn pd-btn-primary" }, t.importBtn)
        ),
        !activePaper
          ? h("div", { className: "pd-reader" }, h("div", { className: "pd-para", style: { textAlign: "center", padding: 32 } }, t.emptyLib))
          : h("div", { className: `pd-layout ${compact ? "compact" : ""}` },
              h("div", { className: "pd-col-left" },
                h("div", { style: { fontSize: 11, fontWeight: 600, color: "var(--pd-text-3)", padding: "2px 4px" } }, `${t.library} (${papers.length})`),
                papers.map((p) =>
                  h("div", {
                    key: p.id,
                    className: `pd-paper-item ${activePaper?.id === p.id ? "active" : ""}`,
                    onClick: () => openPaper(p.id),
                  },
                    h("div", { style: { fontSize: 12.5, fontWeight: 600, lineHeight: 1.35 } }, p.title),
                    h("div", { className: "pd-num", style: { fontSize: 11, color: "var(--pd-text-2)", marginTop: 3 } },
                      `${p.arxivId || p.sourceType} · ${p.noteCount} notes`
                    )
                  )
                )
              ),
              h("div", { className: "pd-reader" },
                h("h2", { style: { fontSize: 20, fontWeight: 700, letterSpacing: "-0.025em", margin: "0 0 6px" } }, activePaper.title),
                activePaper.authors?.length > 0 && h("div", { style: { fontSize: 12.5, color: "var(--pd-text-2)", marginBottom: 14 } },
                  activePaper.authors.join(", "), activePaper.published ? ` · ${activePaper.published}` : ""
                ),
                (activePaper.sections || []).map((sec) =>
                  h("div", { key: sec.id },
                    h("div", { className: "pd-sec-title" }, sec.title),
                    sec.paragraphs.map((para) =>
                      h("div", { key: para.id, className: `pd-para ${noteParaIds.has(para.id) ? "has-note" : ""}` },
                        h("div", null, para.text),
                        h("div", { className: "pd-para-actions" },
                          h("span", { className: "pd-num", style: { fontSize: 11, color: "var(--pd-text-3)" } }, para.id),
                          h("div", { style: { display: "flex", gap: 6 } },
                            h("button", { className: "pd-btn", onClick: () => setSelectedPara({ ...para, sectionId: sec.id }) }, t.annotate),
                            h("button", { className: "pd-btn pd-btn-primary", onClick: () => askAboutPara(sec, para) }, t.askDsh)
                          )
                        )
                      )
                    )
                  )
                )
              ),
              h("div", { className: "pd-col-notes" },
                h("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "center" } },
                  h("strong", { style: { fontSize: 13 } }, t.notes),
                  h("select", {
                    value: tagFilter,
                    onChange: (e) => setTagFilter(e.target.value),
                    style: { background: "var(--pd-fill)", border: 0, borderRadius: 8, padding: "3px 8px", fontSize: 12, color: "var(--pd-text)" },
                  },
                    ["all", "Method", "Result", "Limitation", "Question"].map((tg) =>
                      h("option", { key: tg, value: tg }, tg === "all" ? t.allTags : t[tg])
                    )
                  )
                ),
                h("form", { onSubmit: submitNote, style: { display: "flex", flexDirection: "column", gap: 6 } },
                  selectedPara && h("div", { className: "pd-badge", style: { alignSelf: "flex-start" } }, `${selectedPara.id}: ${selectedPara.text.slice(0, 36)}…`),
                  h("div", { className: "pd-seg" },
                    ["Method", "Result", "Limitation", "Question"].map((tg) =>
                      h("button", { key: tg, type: "button", "aria-selected": String(noteTag === tg), onClick: () => setNoteTag(tg) }, t[tg])
                    )
                  ),
                  h("textarea", {
                    className: "pd-input",
                    rows: 3,
                    value: noteText,
                    onChange: (e) => setNoteText(e.target.value),
                    placeholder: t.notePlaceholder,
                  }),
                  h("button", { type: "submit", className: "pd-btn pd-btn-primary" }, t.saveNote)
                ),
                filteredNotes.length === 0
                  ? h("div", { style: { fontSize: 12, color: "var(--pd-text-2)", padding: "8px 2px" } }, t.emptyNotes)
                  : filteredNotes.map((n) =>
                      h("div", { key: n.id, className: "pd-note-card" },
                        h("div", { style: { display: "flex", justifyContent: "space-between", marginBottom: 4 } },
                          h("span", { className: "pd-badge" }, t[n.tag] || n.tag),
                          h("span", { className: "pd-num", style: { fontSize: 11, color: "var(--pd-text-3)" } }, n.paragraphId || "")
                        ),
                        n.quote && h("div", { style: { fontSize: 11.5, color: "var(--pd-text-2)", borderLeft: "2px solid var(--pd-border)", paddingLeft: 8, marginBottom: 6 } }, n.quote.slice(0, 140)),
                        h("div", { style: { fontSize: 12.5, lineHeight: 1.5 } }, n.text)
                      )
                    )
              )
            )
      );
    }

    function apply(ctx) {
      const lang = String(ctx?.locale?.current || (typeof navigator !== "undefined" ? navigator.language : "zh")).toLowerCase().startsWith("zh") ? "zh" : "en";
      const onPlaceDraft = async (prompt) => {
        try {
          const activeId = ctx.uiWorkspace?.activeSessionId;
          const binding = activeId && ctx.sessions?.binding?.(activeId);
          if (binding && ctx.conversation?.input?.requestDraftInitialization) {
            ctx.conversation.input.requestDraftInitialization(binding, { prompt, whenDraftExists: "append" });
            return true;
          }
        } catch { /* ignore */ }
        return false;
      };
      const wrap = (compact) => () => h(ErrorBoundary, null, h(PaperDeskPanel, { defaultLang: lang, compact, onPlaceDraft }));

      try {
        ctx.slots?.inject?.("main", function* () {
          yield ctx.slots.register({ name: "main", key: PANEL_ID }, wrap(false));
        });
        ctx.slots?.inject?.("sidebar.panellist", () =>
          ctx.slots.register({ name: "sidebar.panellist", id: PANEL_ID, order: 42, label: () => "Paper Desk" }, () => h(BookIcon, { size: 18 }))
        );
      } catch { /* ignore */ }

      try {
        ctx.effect?.(() =>
          ctx.sidebarRightTabs?.register?.({
            id: SIDE_ID,
            kind: SIDE_ID,
            priority: "extension",
            title: () => "Paper Desk",
            guide: [{ id: "paperdesk", order: 32, title: () => "Paper Desk", description: () => "Bilingual Research Reading Workbench" }],
          }), "dsh-paper-desk: side tab"
        );
        ctx.slots?.inject?.("sidebar.right.pane.tab", () =>
          ctx.slots.register({ name: "sidebar.right.pane.tab", key: SIDE_ID }, wrap(true))
        );
        ctx.slots?.inject?.("conversation.session.header.utilities", () =>
          ctx.slots.register({ name: "conversation.session.header.utilities", id: "dsh-paper-desk-hdr", order: 14 }, () =>
            h("button", {
              title: "Open Paper Desk",
              onClick: () => ctx.sidebarRight?.open?.({ kind: SIDE_ID }) || ctx.layout?.openPanel?.(PANEL_ID),
              style: { border: 0, background: "transparent", cursor: "pointer", padding: 6, color: "inherit", display: "inline-flex", alignItems: "center" },
            }, h(BookIcon, { size: 16 }))
          )
        );
      } catch { /* ignore */ }
    }

    return { apply, inject: ["slots", "locale", "sidebarRightTabs", "sidebarRight", "layout", "sessions", "conversation", "uiWorkspace"] };
  },
});
