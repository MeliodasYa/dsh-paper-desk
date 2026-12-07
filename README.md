# dsh-paper-desk

<p align="center">
  <img src="./assets/icon-180.png" width="96" height="96" alt="dsh-paper-desk icon" />
</p>

<h3 align="center">Bilingual Academic Paper &amp; Research Reading Workbench for DeepSeek Harness (DSH)</h3>

<p align="center">
  <a href="./LICENSE"><img src="https://img.shields.io/badge/license-MIT-blue.svg" alt="MIT License" /></a>
  <img src="https://img.shields.io/badge/DSH-Plugin-5856D6.svg" alt="DSH Plugin" />
  <img src="https://img.shields.io/badge/dependencies-0-34C759.svg" alt="Zero Dependencies" />
</p>

<p align="center">
  <img src="./assets/preview.svg" alt="dsh-paper-desk editorial reader preview" width="100%" />
</p>

---

## English

**`dsh-paper-desk`** turns **DeepSeek Harness (DSH)** into a structured academic reading & annotation desk:

- **One-Click arXiv & Local Import**: Paste any arXiv ID/URL (`2502.10412`, `https://arxiv.org/abs/...`) or import local `.md` / `.txt` / `.html` papers. Extracts metadata, authors, citations, math markers, and structured sections (using `arxiv.org/html` when available, with clean abstract fallback).
- **Paragraph-Anchored Notes**: Click any paragraph (`p-1`, `p-2`, …) to attach structured takeaways tagged `Method`, `Result`, `Limitation`, or `Question`.
- **Token-Saving "Ask DSH" Excerpt Routing**: Instead of stuffing an entire 30-page paper into chat context, click **Ask DSH** on a single paragraph to send only that quoted passage + section anchor into the active DSH chat draft.
- **BibTeX & Markdown Export**: Copy ready-to-paste BibTeX or export all anchored reading notes as clean Markdown.
- **3 Native Agent Tools**: Exposes `paper_fetch_arxiv`, `paper_list_library`, and `paper_save_note` so DSH can help organize your reading list directly.

### Installation

```bash
dsh plugin --profile web add github:MeliodasYa/dsh-paper-desk
```

**Or tell your DSH assistant:**
> Install the plugin `github:MeliodasYa/dsh-paper-desk` into my current profile.

### Architecture

| Component | Path / Endpoint | Description |
| :--- | :--- | :--- |
| Host Plugin | `index.mjs` | Registers `paper_fetch_arxiv`, `paper_list_library`, `paper_save_note`; mounts `/dsh-paper-desk/api` |
| arXiv Connector | `server/arxiv.mjs` | arXiv ID parser, Atom XML extractor, HTML full-text parser, BibTeX builder |
| Document Parser | `server/parser.mjs` | Markdown/HTML sectionizer with stable paragraph anchors (`p-*`) & citation extractor |
| Library Store | `server/library.mjs` | Local JSON library under `$DSH_HOME/dsh-paper-desk/library.json`, notes & exports |
| Client UI | `client.js` | Editorial reader in Full Page & Right Sidebar (`Light`/`Dark`, EN/中文) |

---

## 简体中文

**`dsh-paper-desk`** 是面向 **DeepSeek Harness (DSH)** 的 **双语学术论文精读与引用批注工作台**：

- **一键导入 arXiv 与本地文档**：支持直接输入 arXiv 编号/链接或导入本地 `.md` / `.txt` / `.html` 文档，自动拆解章节大纲、数学公式标记与行内引用。
- **段落级锚点笔记**：每个段落自动生成稳定编号（`p-1`、`p-2`…），支持按 **方法 / 结论 / 局限 / 疑问** 四类标签记批注。
- **划段提问（大幅省 Token）**：读论文遇到卡点时，点该段 **向 DSH 提问**，只把这一段原文与章节锚点填入当前对话输入框，无需把整篇论文塞进上下文。
- **一键导出 BibTeX / Markdown 笔记**：内置文献库持久化，随时复制 BibTeX 或导出带原文引用的精读笔记。

### 安装方式

```bash
dsh plugin --profile web add github:MeliodasYa/dsh-paper-desk
```

### 本地验证

```bash
npm run check
```

## License

MIT © 2026 MeliodasYa
