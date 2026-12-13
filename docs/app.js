/* Doc Chat — projets, discussions et RAG 100 % navigateur */

const TOP_K = 5;
const CHUNK_SIZE = 1000;

const PROVIDERS = {
  mistral: { label: "Mistral", base: "https://api.mistral.ai/v1", model: "mistral-small-latest", embeddings: "mistral-embed" },
  coarena: { label: "CoArena", base: "https://coarena.ai/api/v1", model: "gpt-6-luna", embeddings: null },
  groq: { label: "Groq", base: "https://api.groq.com/openai/v1", model: "openai/gpt-oss-120b", embeddings: null },
  openrouter: { label: "OpenRouter", base: "https://openrouter.ai/api/v1", model: "openrouter/free", embeddings: null },
  cantrustai: { label: "CanTrustAI", base: "https://api.cantrustai.xyz/v1", model: "z-ai/glm-5.3-flash", embeddings: null, cors: true },
};

function provider() {
  return localStorage.getItem("docchat_provider") || "mistral";
}

function providerConfig() {
  return PROVIDERS[provider()] || PROVIDERS.mistral;
}

const RETIRED_GROQ_MODELS = ["llama-3.3-70b-versatile", "llama-3.1-8b-instant"];

function model() {
  const stored = localStorage.getItem("docchat_model");
  if (stored && provider() === "groq" && RETIRED_GROQ_MODELS.includes(stored)) {
    return providerConfig().model;
  }
  return stored || providerConfig().model;
}

function menuIcon(paths) {
  return `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${paths}</svg>`;
}

const MENU_ICONS = {
  check: menuIcon('<polyline points="20 6 9 17 4 12"/>'),
  reload: menuIcon('<polyline points="23 4 23 10 17 10"/><polyline points="1 20 1 14 7 14"/><path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/>'),
  pen: menuIcon('<path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/>'),
  trash: menuIcon('<polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>'),
  pin: menuIcon('<line x1="12" y1="17" x2="12" y2="22"/><path d="M5 17h14v-1.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V6h1a2 2 0 0 0 0-4H8a2 2 0 0 0 0 4h1v4.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24Z"/>'),
  download: menuIcon('<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>'),
  sliders: menuIcon('<line x1="4" y1="21" x2="4" y2="14"/><line x1="4" y1="10" x2="4" y2="3"/><line x1="12" y1="21" x2="12" y2="12"/><line x1="12" y1="8" x2="12" y2="3"/><line x1="20" y1="21" x2="20" y2="16"/><line x1="20" y1="12" x2="20" y2="3"/><line x1="1" y1="14" x2="7" y2="14"/><line x1="9" y1="8" x2="15" y2="8"/><line x1="17" y1="16" x2="23" y2="16"/>'),
  clock: menuIcon('<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>'),
  type: menuIcon('<polyline points="4 7 4 4 20 4 20 7"/><line x1="9" y1="20" x2="15" y2="20"/><line x1="12" y1="4" x2="12" y2="20"/>'),
  filter: menuIcon('<polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"/>'),
  check: menuIcon('<polyline points="20 6 9 17 4 12"/>'),
  sparkles: menuIcon('<path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z"/><path d="M19 15l.9 2.1L22 18l-2.1.9L19 21l-.9-2.1L16 18l2.1-.9z"/>'),
  open: menuIcon('<path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/>'),
  copy: menuIcon('<rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>'),
  book: menuIcon('<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>'),
  eye: menuIcon('<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/>'),
};


function sourceTypeIcon(name, type) {
  const ext = (name.includes(".") ? name.split(".").pop() : "").toLowerCase();
  const docIcon = (text) => `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/>${text ? `<text x="12" y="17.5" text-anchor="middle" font-size="6.5" font-weight="700" fill="currentColor" stroke="none">${text}</text>` : ""}</svg>`;
  if (type === "web") {
    const domain = (name.split("/")[0] || "").replace(/^www\./, "");
    if (domain) return `<img class="favicon" src="https://www.google.com/s2/favicons?domain=${encodeURIComponent(domain)}&sz=32" width="16" height="16" alt="">`;
    return docIcon("");
  }
  if (type === "drive" && !ext) {
    return '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17.5 19a4.5 4.5 0 0 0 0-9 6 6 0 0 0-11.6 1.6A4 4 0 0 0 6 19z"/></svg>';
  }
  if (ext === "pdf") return docIcon("PDF");
  if (["doc", "docx", "odt"].includes(ext)) return docIcon("DOC");
  if (["xls", "xlsx", "csv", "ods"].includes(ext)) return docIcon("XLS");
  if (["ppt", "pptx", "odp"].includes(ext)) return docIcon("PPT");
  if (["txt", "md", "rtf"].includes(ext)) return '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>';
  return docIcon("");
}

const ACCENT_COLORS = ["#1c1b1a", "#b3261e", "#e8590c", "#2f9e44", "#1971c2", "#6741d9", "#d6336c", "#0b7285"];

const SVG_ATTRS = 'width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"';

const ICONS = [
  { name: "file", svg: `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>` },
  { name: "file-text", svg: `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>` },
  { name: "file-plus", svg: `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="12" y1="18" x2="12" y2="12"/><line x1="9" y1="15" x2="15" y2="15"/></svg>` },
  { name: "folder", svg: `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/></svg>` },
  { name: "folder-open", svg: `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 14l1.45-2.9A2 2 0 0 1 9.24 10H20a2 2 0 0 1 1.94 2.5l-1.55 6.01A2 2 0 0 1 18.45 20H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h7a2 2 0 0 1 2 2v2"/></svg>` },
  { name: "book", svg: `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>` },
  { name: "book-open", svg: `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/></svg>` },
  { name: "journal", svg: `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/><line x1="9" y1="2" x2="9" y2="22"/></svg>` },
  { name: "bookmark", svg: `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/></svg>` },
  { name: "pen", svg: `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>` },
  { name: "paperclip", svg: `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48"/></svg>` },
  { name: "clipboard", svg: `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><rect x="8" y="2" width="8" height="4" rx="1" ry="1"/></svg>` },
  { name: "archive", svg: `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="21 8 21 21 3 21 3 8"/><rect x="1" y="3" width="22" height="5" rx="1"/><line x1="10" y1="12" x2="14" y2="12"/></svg>` },
  { name: "mail", svg: `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 4h16a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z"/><polyline points="22,6 12,13 2,6"/></svg>` },
  { name: "calendar", svg: `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>` },
  { name: "calculator", svg: `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="2" width="16" height="20" rx="2"/><line x1="8" y1="6" x2="16" y2="6"/><path d="M8 10h.01"/><path d="M12 10h.01"/><path d="M16 10h.01"/><path d="M8 14h.01"/><path d="M12 14h.01"/><path d="M16 14h.01"/><path d="M8 18h.01"/><path d="M12 18h.01"/><path d="M16 18h.01"/></svg>` },
  { name: "graduation", svg: `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 10L12 5 2 10l10 5 10-5z"/><path d="M6 12.5V17c0 1.66 2.69 3 6 3s6-1.34 6-3v-4.5"/></svg>` },
  { name: "scale", svg: `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m16 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z"/><path d="m2 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z"/><path d="M7 21h10"/><path d="M12 3v18"/><path d="M3 7h2c2 0 5-1 7-2 2 1 5 2 7 2h2"/></svg>` },
  { name: "flask", svg: `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10 2v7.53a2 2 0 0 1-.21.9L4.72 20.55a1 1 0 0 0 .9 1.45h12.76a1 1 0 0 0 .9-1.45l-5.07-10.12A2 2 0 0 1 14 9.53V2"/><path d="M8.5 2h7"/><path d="M7 16h10"/></svg>` },
  { name: "code", svg: `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/></svg>` },
  { name: "terminal", svg: `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="4 17 10 11 4 5"/><line x1="12" y1="19" x2="20" y2="19"/></svg>` },
  { name: "database", svg: `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3"/><path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"/></svg>` },
  { name: "bar-chart", svg: `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="20" x2="12" y2="10"/><line x1="18" y1="20" x2="18" y2="4"/><line x1="6" y1="20" x2="6" y2="16"/></svg>` },
  { name: "pie-chart", svg: `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21.21 15.89A10 10 0 1 1 8 2.83"/><path d="M22 12A10 10 0 0 0 12 2v10z"/></svg>` },
  { name: "briefcase", svg: `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/></svg>` },
  { name: "receipt", svg: `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1Z"/><path d="M16 8h-6a2 2 0 1 0 0 4h4a2 2 0 1 1 0 4H8"/></svg>` },
  { name: "map", svg: `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="1 6 1 22 8 18 16 22 23 18 23 2 16 6 8 2 1 6"/><line x1="8" y1="2" x2="8" y2="18"/><line x1="16" y1="6" x2="16" y2="22"/></svg>` },
  { name: "globe", svg: `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M2 12h20"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>` },
  { name: "languages", svg: `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m5 8 6 6"/><path d="m4 14 6-6 2-3"/><path d="M2 5h12"/><path d="M7 2h1"/><path d="m22 22-5-10-5 10"/><path d="M14 18h6"/></svg>` },
  { name: "music", svg: `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/></svg>` },
  { name: "image", svg: `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>` },
  { name: "camera", svg: `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>` },
  { name: "mic", svg: `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="23"/></svg>` },
  { name: "newspaper", svg: `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 22h16a2 2 0 0 0 2-2V4a2 2 0 0 0-2-2H8a2 2 0 0 0-2 2v16a2 2 0 0 1-2 2Zm0 0a2 2 0 0 1-2-2v-9c0-1.1.9-2 2-2h2"/><path d="M18 14h-8"/><path d="M15 18h-5"/><path d="M10 6h8v4h-8V6Z"/></svg>` },
  { name: "key", svg: `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m21 2-2 2m-7.61 7.61a5.5 5.5 0 1 1-7.778 7.778 5.5 5.5 0 0 1 7.777-7.777zm0 0L15.5 7.5m0 0 3 3L22 7l-3-3m-3.5 3.5L19 4"/></svg>` },
  { name: "shield", svg: `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>` },
  { name: "tag", svg: `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"/><line x1="7" y1="7" x2="7.01" y2="7"/></svg>` },
  { name: "layers", svg: `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/></svg>` },
  { name: "star", svg: `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>` },
  { name: "lightbulb", svg: `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18h6"/><path d="M10 22h4"/><path d="M12 2a7 7 0 0 0-4 12.7c.6.5 1 1.4 1 2.3h6c0-.9.4-1.8 1-2.3A7 7 0 0 0 12 2z"/></svg>` },
];


/* ---------- emojis de projets ---------- */

const DEFAULT_EMOJI = "\u{1F4C1}";

const EMOJI_RANGES = [
  [0x1F300, 0x1F321], [0x1F324, 0x1F393], [0x1F396, 0x1F397], [0x1F399, 0x1F39B],
  [0x1F39E, 0x1F3F0], [0x1F3F3, 0x1F3F5], [0x1F3F7, 0x1F4FC], [0x1F4FF, 0x1F53D],
  [0x1F549, 0x1F54E], [0x1F550, 0x1F567], [0x1F56F, 0x1F570], [0x1F573, 0x1F57A],
  [0x1F587, 0x1F587], [0x1F58A, 0x1F58D], [0x1F590, 0x1F590], [0x1F595, 0x1F596],
  [0x1F5A4, 0x1F5A5], [0x1F5A8, 0x1F5A8], [0x1F5B1, 0x1F5B2], [0x1F5BC, 0x1F5BC],
  [0x1F5C2, 0x1F5C4], [0x1F5D1, 0x1F5D3], [0x1F5DC, 0x1F5DE], [0x1F5E1, 0x1F5E1],
  [0x1F5E3, 0x1F5E3], [0x1F5E8, 0x1F5E8], [0x1F5EF, 0x1F5EF], [0x1F5F3, 0x1F5F3],
  [0x1F5FA, 0x1F64F], [0x1F680, 0x1F6C5], [0x1F6CB, 0x1F6D2], [0x1F6D5, 0x1F6D7],
  [0x1F6DC, 0x1F6E5], [0x1F6E9, 0x1F6E9], [0x1F6EB, 0x1F6EC], [0x1F6F0, 0x1F6F0],
  [0x1F6F3, 0x1F6FC], [0x1F7E0, 0x1F7EB], [0x1F90C, 0x1F93A], [0x1F93C, 0x1F945],
  [0x1F947, 0x1F9FF], [0x1FA70, 0x1FA7C], [0x1FA80, 0x1FA89], [0x1FA8F, 0x1FAC6],
  [0x1FACE, 0x1FADC], [0x1FADF, 0x1FAE9], [0x1FAF0, 0x1FAF8],
  [0x2600, 0x2604], [0x260E, 0x260E], [0x2611, 0x2611], [0x2614, 0x2615],
  [0x2618, 0x2618], [0x261D, 0x261D], [0x2620, 0x2620], [0x2622, 0x2623],
  [0x2626, 0x2626], [0x262A, 0x262A], [0x262E, 0x262F], [0x2638, 0x263A],
  [0x2640, 0x2640], [0x2642, 0x2642], [0x2648, 0x2653], [0x265F, 0x2660],
  [0x2663, 0x2663], [0x2665, 0x2666], [0x2668, 0x2668], [0x267B, 0x267B],
  [0x267E, 0x267E], [0x267F, 0x267F], [0x2692, 0x2697], [0x2699, 0x2699],
  [0x269B, 0x269C], [0x26A0, 0x26A1], [0x26A7, 0x26A7], [0x26AA, 0x26AB],
  [0x26B0, 0x26B1], [0x26BD, 0x26BE], [0x26C4, 0x26C5], [0x26C8, 0x26C8],
  [0x26CE, 0x26CF], [0x26D1, 0x26D1], [0x26D3, 0x26D3], [0x26D4, 0x26D4],
  [0x26E9, 0x26EA], [0x26F0, 0x26F5], [0x26F7, 0x26FA], [0x26FD, 0x26FD],
  [0x2702, 0x2702], [0x2705, 0x2705], [0x2708, 0x270D], [0x270F, 0x270F],
  [0x2712, 0x2712], [0x2714, 0x2714], [0x2716, 0x2716], [0x271D, 0x271D],
  [0x2721, 0x2721], [0x2728, 0x2728], [0x2733, 0x2734], [0x2744, 0x2744],
  [0x2747, 0x2747], [0x274C, 0x274C], [0x274E, 0x274E], [0x2753, 0x2755],
  [0x2757, 0x2757], [0x2763, 0x2764], [0x2795, 0x2797], [0x27A1, 0x27A1],
  [0x27B0, 0x27B0], [0x27BF, 0x27BF], [0x2934, 0x2935], [0x2B05, 0x2B07],
  [0x2B1B, 0x2B1C], [0x2B50, 0x2B50], [0x2B55, 0x2B55],
  [0x3030, 0x3030], [0x303D, 0x303D], [0x3297, 0x3297], [0x3299, 0x3299],
];

const EMOJIS = (() => {
  const list = [];
  for (const [start, end] of EMOJI_RANGES) {
    for (let cp = start; cp <= end; cp++) {
      list.push(String.fromCodePoint(cp) + (cp < 0x1F000 ? "\u{FE0F}" : ""));
    }
  }
  return list;
})();

function projectEmoji(project) {
  const icon = project && project.icon;
  if (typeof icon === "string" && icon && !icon.startsWith("<svg")) return icon;
  return DEFAULT_EMOJI;
}

function uid() {
  return Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 8);
}

/* ---------- base locale (IndexedDB v2 : chunks, projets, discussions) ---------- */

let dbPromise = null;
const DEFAULT_PROJECT_ID = "default";

function db() {
  if (!dbPromise) {
    dbPromise = new Promise((resolve, reject) => {
      const request = indexedDB.open("docchat", 3);
      request.onupgradeneeded = () => {
        const database = request.result;
        if (!database.objectStoreNames.contains("chunks")) {
          database.createObjectStore("chunks", { keyPath: "id" });
        }
        if (!database.objectStoreNames.contains("discussions")) {
          database.createObjectStore("discussions", { keyPath: "id" });
        }
        if (!database.objectStoreNames.contains("projects")) {
          database.createObjectStore("projects", { keyPath: "id" });
          request.transaction.objectStore("projects").put({
            id: DEFAULT_PROJECT_ID,
            title: "Mon projet",
            icon: DEFAULT_EMOJI,
            bio: "",
            createdAt: Date.now(),
          });
        }
        if (!database.objectStoreNames.contains("trash")) {
          database.createObjectStore("trash", { keyPath: "id" });
        }
        if (request.oldVersion < 2) {
          const chunks = request.transaction.objectStore("chunks");
          const cursorRequest = chunks.openCursor();
          cursorRequest.onsuccess = () => {
            const cursor = cursorRequest.result;
            if (!cursor) return;
            const value = cursor.value;
            if (!value.projectId) value.projectId = DEFAULT_PROJECT_ID;
            cursor.update(value);
            cursor.continue();
          };
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }
  return dbPromise;
}

async function runTx(storeName, mode, action) {
  const database = await db();
  return new Promise((resolve, reject) => {
    const tx = database.transaction(storeName, mode);
    const request = action(tx.objectStore(storeName));
    tx.oncomplete = () => resolve(request && request.result);
    tx.onerror = () => reject(tx.error);
  });
}

const dbPut = (storeName, items) => runTx(storeName, "readwrite", (store) => {
  items.forEach((item) => store.put(item));
});

const dbAll = (storeName) => runTx(storeName, "readonly", (store) => store.getAll());

const dbGet = (storeName, id) => runTx(storeName, "readonly", (store) => store.get(id));

const dbDelete = (storeName, id) => runTx(storeName, "readwrite", (store) => store.delete(id));

async function dbDeleteBySource(sourceId) {
  return runTx("chunks", "readwrite", (store) => {
    const request = store.getAllKeys();
    request.onsuccess = () => {
      request.result
        .filter((key) => key.startsWith(`${sourceId}:`))
        .forEach((key) => store.delete(key));
    };
    return request;
  });
}

/* ---------- corbeille (suppression récupérable 30 jours) ---------- */

const TRASH_TTL_DAYS = 30;

async function moveToTrash(kind, data, extra = null) {
  await dbPut("trash", [{ id: `del-${uid()}`, kind, data, extra, deletedAt: Date.now() }]);
}

async function purgeTrash() {
  const cutoff = Date.now() - TRASH_TTL_DAYS * 864e5;
  for (const entry of await dbAll("trash")) {
    if ((entry.deletedAt || 0) < cutoff) await dbDelete("trash", entry.id);
  }
}

async function restoreFromTrash(entry) {
  if (entry.kind === "project") {
    await dbPut("projects", [entry.data]);
    for (const discussion of (entry.extra && entry.extra.discussions) || []) {
      await dbPut("discussions", [discussion]);
    }
    for (const chunk of (entry.extra && entry.extra.chunks) || []) {
      await dbPut("chunks", [chunk]);
    }
  } else if (entry.kind === "discussion") {
    await dbPut("discussions", [entry.data]);
  }
  await dbDelete("trash", entry.id);
}

/* ---------- parsing des documents ---------- */

const PARSERS = {
  ".pdf": parsePdf,
  ".docx": parseDocx,
  ".xlsx": parseXlsx,
  ".pptx": parsePptx,
  ".txt": parseText,
  ".md": parseText,
  ".csv": parseText,
  ".log": parseText,
};

function supported(name) {
  const ext = "." + name.split(".").pop().toLowerCase();
  return Object.keys(PARSERS).includes(ext);
}

async function parsePdf(file) {
  pdfjsLib.GlobalWorkerOptions.workerSrc =
    "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";
  const buffer = await file.arrayBuffer();
  const pdf = await pdfjsLib.getDocument({ data: buffer }).promise;
  const sections = [];
  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const content = await page.getTextContent();
    const text = content.items.map((item) => item.str).join(" ").trim();
    if (text) sections.push({ location: `page ${i}`, text });
  }
  return sections;
}

async function parseDocx(file) {
  const arrayBuffer = await file.arrayBuffer();
  const result = await mammoth.extractRawText({ arrayBuffer });
  const sections = [];
  result.value.split("\n\n").forEach((block, i) => {
    if (block.trim()) sections.push({ location: `paragraphe ${i + 1}`, text: block });
  });
  return sections;
}

async function parseXlsx(file) {
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: "array" });
  const sections = [];
  for (const name of workbook.SheetNames) {
    const rows = XLSX.utils.sheet_to_json(workbook.Sheets[name], { header: 1 });
    rows.forEach((row, i) => {
      const cells = row.filter((cell) => cell !== null && cell !== undefined).map(String);
      if (cells.length) sections.push({ location: `feuille « ${name} », ligne ${i + 1}`, text: cells.join(" | ") });
    });
  }
  return sections;
}

async function parsePptx(file) {
  const zip = await JSZip.loadAsync(await file.arrayBuffer());
  return parsePptxFromZip(zip);
}

async function parsePptxFromZip(zip) {
  const slideFiles = Object.keys(zip.files)
    .filter((name) => /^ppt\/slides\/slide\d+\.xml$/.test(name))
    .sort((a, b) => parseInt(a.match(/\d+/)[0]) - parseInt(b.match(/\d+/)[0]));
  const sections = [];
  for (let i = 0; i < slideFiles.length; i++) {
    const xml = await zip.files[slideFiles[i]].async("string");
    const lines = [...xml.matchAll(/<a:t>([^<]*)<\/a:t>/g)]
      .map((match) => match[1].trim())
      .filter(Boolean);
    if (lines.length) sections.push({ location: `diapositive ${i + 1}`, text: lines.join("\n") });
  }
  return sections;
}

async function parseText(file) {
  const text = await file.text();
  return sectionsFromText(text);
}

function sectionsFromText(text) {
  const sections = [];
  text.split("\n\n").forEach((block, i) => {
    if (block.trim()) sections.push({ location: `bloc ${i + 1}`, text: block });
  });
  return sections;
}

function chunkSections(sections) {
  const chunks = [];
  for (const section of sections) {
    const text = section.text.split(/\s+/).join(" ");
    if (text.length <= CHUNK_SIZE) {
      chunks.push({ location: section.location, text });
      continue;
    }
    const words = text.split(" ");
    let current = [];
    let size = 0;
    for (const word of words) {
      current.push(word);
      size += word.length + 1;
      if (size >= CHUNK_SIZE) {
        chunks.push({ location: section.location, text: current.join(" ") });
        current = [];
        size = 0;
      }
    }
    if (current.length) chunks.push({ location: section.location, text: current.join(" ") });
  }
  return chunks;
}

/* ---------- API Mistral / CoArena ---------- */

function apiKey() {
  return localStorage.getItem("docchat_key") || "";
}

function headers() {
  return { "Content-Type": "application/json", Authorization: `Bearer ${apiKey()}` };
}

/* Certains fournisseurs (CanTrustAI) refusent les appels navigateur : CORS.
   On tente l'URL directe, puis on repasse par un relais si le navigateur bloque. */
const PROXY_TRIES = 3;
const PROXY_DELAY = 400;
const PROXY_TIMEOUT = 8000;

function proxyWait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function fetchWithTimeout(url, opts) {
  if (typeof AbortSignal !== "undefined" && AbortSignal.timeout) {
    return fetch(url, { ...opts, signal: AbortSignal.timeout(PROXY_TIMEOUT) });
  }
  return fetch(url, opts);
}

function apiUrl(path) {
  const direct = providerConfig().base + path;
  if (!providerConfig().cors) return direct;
  return "https://api.allorigins.win/raw?url=" + encodeURIComponent(direct);
}

async function fetchApi(path, opts) {
  const direct = providerConfig().base + path;
  try {
    return await fetch(direct, opts);
  } catch (error) {
    if (!providerConfig().cors) throw error;
  }
  let lastError = null;
  for (let attempt = 0; attempt < PROXY_TRIES; attempt++) {
    if (attempt > 0) await proxyWait(PROXY_DELAY);
    try {
      return await fetchWithTimeout(apiUrl(path), opts);
    } catch (error) {
      lastError = error;
    }
  }
  const err = new Error(
    "CanTrustAI bloque les appels depuis le navigateur (CORS) et le serveur relais est injoignable. Réessayez dans un instant, ou choisissez Groq / CoArena en attendant."
  );
  err.status = 0;
  throw err;
}

async function embed(texts) {
  const response = await fetchApi("/embeddings", {
    method: "POST",
    headers: headers(),
    body: JSON.stringify({ model: providerConfig().embeddings, inputs: texts }),
  });
  if (!response.ok) throw await apiError(response);
  const data = await response.json();
  return data.data.map((item) => item.embedding);
}

async function chatCompletion(messages, onDelta, opts = {}) {
  if (typeof onDelta === "function") {
    try {
      return await chatCompletionStream(messages, onDelta);
    } catch (error) {
      if (error && (error.status === 401 || error.status === 403)) throw error;
    }
  }
  const response = await fetchApi("/chat/completions", {
    method: "POST",
    headers: headers(),
    body: JSON.stringify({ model: model(), messages, temperature: opts.temperature ?? 0.2 }),
  });
  if (!response.ok) throw await apiError(response);
  const data = await response.json();
  return data.choices[0].message.content;
}

async function chatCompletionStream(messages, onDelta) {
  const response = await fetchApi("/chat/completions", {
    method: "POST",
    headers: headers(),
    body: JSON.stringify({ model: model(), messages, temperature: 0.2, stream: true }),
  });
  if (!response.ok) throw await apiError(response);
  if (!response.body || typeof response.body.getReader !== "function") throw new Error("stream non disponible");
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let full = "";
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop();
    for (const line of lines) {
      const payload = line.trim();
      if (!payload.startsWith("data:")) continue;
      const data = payload.slice(5).trim();
      if (!data || data === "[DONE]") continue;
      try {
        const parsed = JSON.parse(data);
        const delta = parsed.choices && parsed.choices[0] && parsed.choices[0].delta && parsed.choices[0].delta.content;
        if (delta) {
          full += delta;
          onDelta(full);
        }
      } catch {}
    }
  }
  if (!full) throw new Error("réponse vide");
  return full;
}

async function apiError(response) {
  let detail = `Erreur ${response.status}`;
  try {
    const data = await response.json();
    if (data.message) detail = data.message;
  } catch {}
  if (response.status === 401) detail = "Clé API invalide. Vérifiez vos réglages dans Sources → Réglages IA.";
  const error = new Error(detail);
  error.status = response.status;
  return error;
}

/* ---------- indexation (sources du projet courant) ---------- */

let currentProject = null;
let currentDiscussion = null;
let history = [];

async function indexChunks(chunks, sourceName, progress, type = "docs") {
  const sourceId = uid();
  for (let start = 0; start < chunks.length; start += 32) {
    const batch = chunks.slice(start, start + 32);
    const vectors = providerConfig().embeddings
      ? await embed(batch.map((chunk) => chunk.text))
      : batch.map(() => null);
    const items = batch.map((chunk, i) => ({
      id: `${sourceId}:${start + i}`,
      sourceId,
      projectId: currentProject.id,
      source: sourceName,
      type,
      location: chunk.location,
      text: chunk.text,
      embedding: vectors[i],
    }));
    await dbPut("chunks", items);
    if (progress) progress(Math.min(start + 32, chunks.length), chunks.length);
  }
  return chunks.length;
}

async function ingest(file) {
  if (!apiKey()) throw new Error("Configurez votre clé API dans Sources → Réglages IA.");
  const parser = PARSERS["." + file.name.split(".").pop().toLowerCase()];
  const sections = await parser(file);
  const chunks = chunkSections(sections);
  if (!chunks.length) throw new Error("Aucun texte extractible dans ce fichier.");
  return indexChunks(chunks, file.name, (done, total) => (addBtn.textContent = `Import ${done}/${total}…`), "docs");
}

/* ---------- sources : lien web ---------- */

function youtubeId(rawUrl) {
  const match = rawUrl.match(/(?:youtube\.com\/(?:watch\?[^#\s]*v=|shorts\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/);
  return match ? match[1] : "";
}

function decodeEntities(s) {
  const named = { "&amp;": "&", "&lt;": "<", "&gt;": ">", "&quot;": '"', "&#39;": "'", "&apos;": "'", "&nbsp;": " " };
  return s
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/&[a-zA-Z]+;|&#\d+;/g, (m) => named[m.toLowerCase()] || m);
}

function fmtClock(sec) {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, "0")}`;
}

/* YouTube : récupère les sous-titres automatiques de la vidéo */
async function ingestYouTubeTranscript(url) {
  const id = youtubeId(url);
  const watch = `https://www.youtube.com/watch?v=${id}`;
  const html = await fetchViaProxies(watch, true);
  const titleMatch = html.match(/<title>([^<]+)<\/title>/);
  const title = titleMatch ? decodeEntities(titleMatch[1]).replace(/ - YouTube\s*$/, "").trim() : "";
  const tracksMatch = html.match(/"captionTracks":(\[[\s\S]*?\])/);
  if (!tracksMatch) throw new Error("Aucun sous-titre disponible pour cette vidéo.");
  const tracks = JSON.parse(tracksMatch[1].replace(/\\u0026/g, "&").replace(/\\\//g, "/"));
  const track = tracks.find((t) => (t.languageCode || "").startsWith("fr")) || tracks[0];
  if (!track || !track.baseUrl) throw new Error("Aucun sous-titre disponible pour cette vidéo.");
  const xml = await fetchViaProxies(track.baseUrl, true);
  const cues = [...xml.matchAll(/<text[^>]*start="([\d.]+)"[^>]*>([\s\S]*?)<\/text>/g)]
    .map((m) => ({
      start: parseFloat(m[1]),
      text: decodeEntities(m[2].replace(/<[^>]+>/g, "")).replace(/\s+/g, " ").trim(),
    }))
    .filter((c) => c.text);
  if (!cues.length) throw new Error("Sous-titres vides pour cette vidéo.");
  const sections = [];
  let current = "";
  let start = null;
  for (const cue of cues) {
    if (start === null) start = cue.start;
    if (current && (current + " " + cue.text).length > 800) {
      sections.push({ location: `à ${fmtClock(start)}`, text: current.trim() });
      current = cue.text;
      start = cue.start;
    } else {
      current += (current ? " " : "") + cue.text;
    }
  }
  if (current.trim()) sections.push({ location: `à ${fmtClock(start)}`, text: current.trim() });
  const name = title ? `YouTube — ${title}` : `youtube.com/watch?v=${id}`;
  return indexChunks(sections, name, (done, total) => (addBtn.textContent = `Import ${done}/${total}…`), "web");
}

async function ingestWeb(rawUrl) {
  if (!apiKey()) throw new Error("Configurez votre clé API dans Sources → Réglages IA.");
  const url = /^https?:\/\//i.test(rawUrl) ? rawUrl : `https://${rawUrl}`;

  /* vidéos YouTube : sous-titres (repli sur la page si indisponible) */
  if (youtubeId(url)) {
    try {
      return await ingestYouTubeTranscript(url);
    } catch {}
  }

  let text;
  try {
    const response = await fetch(`https://r.jina.ai/${url}`);
    if (!response.ok) throw new Error(`Erreur ${response.status}`);
    text = await response.text();
  } catch {
    throw new Error("Impossible de lire cette page web (inaccessible ou protégée).");
  }
  const sections = sectionsFromText(text);
  const chunks = chunkSections(sections);
  if (!chunks.length) throw new Error("Aucun texte extractible sur cette page.");
  const parsed = new URL(url);

  /* suit les liens internes de la page (même site), jusqu'à 5 pages */
  const seen = new Set([url.replace(/\/$/, "")]);
  const internal = [];
  for (const match of text.matchAll(/\]\((https?:\/\/[^)\s]+)\)/g)) {
    let linkUrl;
    try {
      linkUrl = new URL(match[1]);
    } catch {
      continue;
    }
    if (linkUrl.hostname !== parsed.hostname) continue;
    if (/\.(jpg|jpeg|png|gif|svg|webp|ico|css|js|pdf|zip|mp4|mp3|xml)([?#]|$)/i.test(linkUrl.pathname)) continue;
    const clean = (linkUrl.origin + linkUrl.pathname).replace(/\/$/, "");
    if (seen.has(clean)) continue;
    seen.add(clean);
    internal.push(linkUrl.href);
    if (internal.length >= 5) break;
  }
  const progress = (done, total) => (addBtn.textContent = `Import ${done}/${total}…`);
  const total = 1 + internal.length;
  const name = parsed.hostname + parsed.pathname.replace(/\/$/, "");
  await indexChunks(chunks, name, null, "web");
  progress(1, total);
  let crawled = 1;
  for (const link of internal) {
    try {
      const subResponse = await fetch(`https://r.jina.ai/${link}`);
      if (subResponse.ok) {
        const subText = await subResponse.text();
        const subChunks = chunkSections(sectionsFromText(subText));
        if (subChunks.length) {
          const subParsed = new URL(link);
          const subName = subParsed.hostname + subParsed.pathname.replace(/\/$/, "");
          await indexChunks(subChunks, subName, null, "web");
        }
      }
    } catch {}
    crawled++;
    progress(crawled, total);
  }
  return chunks.length;
}

/* ---------- sources : Google Drive ---------- */

function driveFileId(link) {
  const match = link.match(/\/d\/([a-zA-Z0-9_-]{10,})/) || link.match(/[?&]id=([a-zA-Z0-9_-]{10,})/);
  return match ? match[1] : "";
}

async function fetchViaProxies(url, asText) {
  const proxies = [
    (u) => `https://api.allorigins.win/raw?url=${encodeURIComponent(u)}`,
    (u) => `https://corsproxy.io/?url=${encodeURIComponent(u)}`,
  ];
  let lastError = new Error("Impossible de récupérer le fichier.");
  for (const wrap of proxies) {
    try {
      const response = await fetch(wrap(url));
      if (!response.ok) {
        lastError = new Error(`Erreur ${response.status}`);
        continue;
      }
      return asText ? await response.text() : await response.arrayBuffer();
    } catch (error) {
      lastError = error;
    }
  }
  throw lastError;
}

async function ingestDrive(link) {
  if (!apiKey()) throw new Error("Configurez votre clé API dans Sources → Réglages IA.");
  const id = driveFileId(link);
  if (!id) throw new Error("Lien Google Drive non reconnu. Utilisez un lien de partage.");

  let url;
  let type = "txt";
  let name = `drive_${id}`;

  if (link.includes("/document/")) {
    url = `https://docs.google.com/feeds/download/documents/export/Export?id=${id}&exportFormat=txt`;
    name += ".txt";
  } else if (link.includes("/spreadsheets/")) {
    url = `https://docs.google.com/feeds/download/spreadsheets/Export?id=${id}&exportFormat=csv`;
    name += ".csv";
  } else if (link.includes("/presentation/")) {
    url = `https://docs.google.com/feeds/download/presentations/Export?id=${id}&exportFormat=txt`;
    name += ".txt";
  } else {
    url = `https://drive.google.com/uc?export=download&id=${id}`;
    type = "binary";
  }

  const data = await fetchViaProxies(url, type !== "binary");

  let sections;
  if (type === "binary") {
    const bytes = new Uint8Array(data);
    if (bytes[0] === 0x25 && bytes[1] === 0x50) {
      sections = await parsePdf(new Blob([data]));
      name += ".pdf";
    } else if (bytes[0] === 0x50 && bytes[1] === 0x4b) {
      const zip = await JSZip.loadAsync(data);
      const names = Object.keys(zip.files);
      if (names.some((n) => n.startsWith("ppt/slides/"))) {
        sections = await parsePptxFromZip(zip);
        name += ".pptx";
      } else if (names.includes("word/document.xml")) {
        sections = await parseDocx(new Blob([data]));
        name += ".docx";
      } else if (names.includes("xl/workbook.xml")) {
        sections = await parseXlsx(new Blob([data]));
        name += ".xlsx";
      } else {
        throw new Error("Format de fichier Drive non supporté.");
      }
    } else {
      throw new Error("Format de fichier Drive non supporté.");
    }
  } else {
    if (/^\s*<!DOCTYPE html/i.test(data)) {
      throw new Error("Fichier Drive inaccessible : activez le partage « Tout le monde avec le lien ».");
    }
    sections = sectionsFromText(data);
  }

  const chunks = chunkSections(sections);
  if (!chunks.length) throw new Error("Aucun texte extractible dans ce fichier Drive.");
  return indexChunks(chunks, name, (done, total) => (addBtn.textContent = `Import ${done}/${total}…`), "drive");
}

/* ---------- recherche + réponse ---------- */

function cosine(a, b) {
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  return dot / (Math.sqrt(normA) * Math.sqrt(normB) || 1);
}

const STOPWORDS = new Set(["le","la","les","un","une","des","de","du","et","ou","au","aux","en","dans","pour","par","sur","que","qui","quoi","est","sont","the","of","and","to","in","a","is","are","je","tu","il","elle","nous","vous","ils","elles","ce","cet","cette","ces","mon","ma","mes","ton","ta","tes","son","sa","ses","notre","nos","votre","vos","leur","leurs","ne","pas","plus","comme","avec","sans","quel","quelle","quels","quelles","se","y","d","l","j"]);

function tokenize(text) {
  return text
    .toLowerCase()
    .split(/[^a-zàâäéèêëïîôöùûüçœ0-9]+/)
    .filter((token) => token.length > 1 && !STOPWORDS.has(token));
}

function keywordRetrieve(question, all) {
  const queryTokens = tokenize(question);
  if (!queryTokens.length) return all.slice(0, TOP_K);
  return all
    .map((chunk) => {
      const lower = chunk.text.toLowerCase();
      let score = 0;
      for (const token of queryTokens) {
        let index = 0;
        while ((index = lower.indexOf(token, index)) !== -1) {
          score += 1;
          index += token.length;
        }
      }
      return { ...chunk, score: score / Math.sqrt(chunk.text.length) };
    })
    .filter((chunk) => chunk.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, TOP_K);
}

async function retrieve(question) {
  const projectChunks = (await dbAll("chunks")).filter(
    (chunk) => chunk.projectId === currentProject.id
  );
  if (!projectChunks.length) return [];
  if (!providerConfig().embeddings) return keywordRetrieve(question, projectChunks);
  const usable = projectChunks.filter((chunk) => chunk.embedding);
  if (!usable.length) return keywordRetrieve(question, projectChunks);
  const [queryVector] = await embed([question]);
  return usable
    .map((chunk) => ({ ...chunk, score: cosine(queryVector, chunk.embedding) }))
    .sort((a, b) => b.score - a.score)
    .slice(0, TOP_K);
}

const SYSTEM_PROMPT = `Tu es Doc Chat, un assistant qui répond uniquement à partir des sources fournies.
Cite chaque information au format [source · emplacement], par exemple [rapport.pdf · page 3].
Si la réponse ne se trouve pas dans les sources, dis-le clairement.
Réponds en français, de façon concise.`;

async function answer(question, mentions = [], onDelta) {
  let hits = await retrieve(question);
  if (mentions.length) {
    hits = hits.filter((hit) =>
      mentions.some((m) => (hit.source || "").toLowerCase().includes(m) || m.includes((hit.source || "").toLowerCase())),
    );
  }
  if (!hits.length) {
    const messages = [
      { role: "system", content: "Tu es Doc Chat, un assistant serviable. Réponds en français, de façon concise." + (webSearch ? " La recherche web est activée : tu peux répondre avec tes connaissances générales." : "") },
      ...history.slice(-8),
      { role: "user", content: question },
    ];
    return { content: await chatCompletion(messages, onDelta), sources: [] };
  }
  const context = hits.map((hit) => `[${hit.source} · ${hit.location}]\n${hit.text}`).join("\n\n---\n\n");
  const messages = [
    { role: "system", content: SYSTEM_PROMPT + (webSearch ? "\nLa recherche web est activée : tu peux compléter les sources avec tes connaissances générales, en le signalant." : "") },
    ...history.slice(-8),
    { role: "user", content: `Sources :\n\n${context}\n\n---\n\nQuestion : ${question}` },
  ];
  const content = await chatCompletion(messages, onDelta);
  const used = [];
  const seen = new Set();
  for (const hit of hits) {
    const key = `${hit.source}|${hit.location}`;
    if (!seen.has(key)) {
      seen.add(key);
      used.push({ source: hit.source, location: hit.location, sourceId: hit.sourceId });
    }
  }
  return { content, sources: used };
}

/* ---------- éléments d'interface ---------- */

const messagesEl = document.getElementById("messages");
const welcomeEl = document.getElementById("welcome");
const chatEl = document.getElementById("chat");
const chatForm = document.getElementById("chat-form");
const chatInput = document.getElementById("chat-input");
const sendBtn = document.getElementById("send-btn");
const discussionTitleEl = document.getElementById("discussion-title");

/* ---------- bascule recherche web ---------- */

let webSearch = localStorage.getItem("docchat_web") === "1";
const webToggles = document.querySelectorAll(".web-toggle");

function renderWebToggles() {
  for (const btn of webToggles) {
    btn.classList.toggle("active", webSearch);
    btn.setAttribute("aria-pressed", String(webSearch));
    btn.title = webSearch ? "IA : documents + web" : "IA : documents uniquement";
  }
}

for (const btn of webToggles) {
  btn.addEventListener("click", () => {
    webSearch = !webSearch;
    if (webSearch) localStorage.setItem("docchat_web", "1");
    else localStorage.removeItem("docchat_web");
    renderWebToggles();
  });
}

/* ---------- mention d'un document (@) ---------- */

async function currentProjectSources() {
  if (!currentProject) return [];
  const all = await dbAll("chunks");
  const grouped = new Map();
  for (const chunk of all) {
    if (chunk.projectId !== currentProject.id) continue;
    if (!grouped.has(chunk.sourceId)) {
      grouped.set(chunk.sourceId, { name: chunk.source, type: chunk.type || "docs" });
    }
  }
  return Array.from(grouped.values());
}

for (const btn of document.querySelectorAll(".mention-btn")) {
  btn.addEventListener("click", async () => {
    const sources = await currentProjectSources();
    if (!sources.length) {
      alert("Ajoutez d'abord des sources à ce projet (bouton Sources en haut).");
      return;
    }
    openItemMenu(btn, sources.map((src) => ({
      label: src.name,
      icon: MENU_ICONS.type,
      run: () => {
        const input = btn.closest("form").querySelector("input[type=\"text\"]");
        if (!input) return;
        input.value = `${input.value}${input.value && !input.value.endsWith(" ") ? " " : ""}@${src.name} `;
        input.focus();
      },
    })));
  });
}

/* ---------- dictée vocale (micro) ---------- */

const SpeechRecognitionCtor = window.SpeechRecognition || window.webkitSpeechRecognition;

for (const btn of document.querySelectorAll(".mic-btn")) {
  if (!SpeechRecognitionCtor) {
    btn.hidden = true;
    continue;
  }
  let recognition = null;
  btn.addEventListener("click", () => {
    const input = btn.closest("form").querySelector('input[type="text"]');
    if (recognition) {
      recognition.stop();
      return;
    }
    recognition = new SpeechRecognitionCtor();
    recognition.lang = "fr-FR";
    recognition.interimResults = true;
    const base = input.value && !input.value.endsWith(" ") ? `${input.value} ` : input.value || "";
    btn.classList.add("active");
    recognition.onresult = (event) => {
      let transcript = "";
      for (const result of event.results) transcript += result[0].transcript;
      input.value = `${base}${transcript}`;
    };
    const stop = () => {
      btn.classList.remove("active");
      recognition = null;
    };
    recognition.onend = stop;
    recognition.onerror = stop;
    recognition.start();
  });
}

renderWebToggles();

const projectsGrid = document.getElementById("projects-grid");
const projectFilter = document.getElementById("project-filter");
const projectFilterClear = document.getElementById("project-filter-clear");
const projectViewBtn = document.getElementById("project-view-btn");
const quickImportBtn = document.getElementById("quick-import-btn");
const newProjectBtn = document.getElementById("new-project-btn");
const importProjectBtn = document.getElementById("import-project-btn");
const importInput = document.getElementById("import-input");

importProjectBtn.addEventListener("click", () => importInput.click());
importInput.addEventListener("change", async () => {
  const file = importInput.files[0];
  if (!file) return;
  try {
    await importBackup(file);
  } finally {
    importInput.value = "";
  }
});
const settingsHomeBtn = document.getElementById("settings-home");
const settingsChatBtn = document.getElementById("settings-chat");
const recentSection = document.getElementById("recent-section");
const recentList = document.getElementById("recent-list");
const projectSortBtn = document.getElementById("project-sort-btn");
let projectSortMode = "recent";
const heroMenuBtn = document.getElementById("hero-menu-btn");
const discFilter = document.getElementById("disc-filter");
const discSortBtn = document.getElementById("disc-sort-btn");
const projectStatsEl = document.getElementById("project-stats");
const colorPresets = document.getElementById("color-presets");
const projectTitleEl = document.getElementById("project-title");
const projectIconBtn = document.getElementById("project-icon-btn");
const discussionsList = document.getElementById("discussions-list");

const sourcesToggle = document.getElementById("sources-toggle");
const sourcesToggleChat = document.getElementById("sources-toggle-chat");
const sourcesPanel = document.getElementById("sources-panel");
const sourcesClose = document.getElementById("sources-close");
const sourcesList = document.getElementById("sources-list");
const addBtn = document.getElementById("add-btn");
const linkInput = document.getElementById("link-input");
const fileInput = document.getElementById("file-input");
const keyBtn = document.getElementById("key-btn");
const keyPanel = document.getElementById("key-panel");
const keyClose = document.getElementById("key-close");
const keyInput = document.getElementById("key-input");
const keySave = document.getElementById("key-save");
const providerSelect = document.getElementById("provider-select");
const modelInput = document.getElementById("model-input");

const editPanel = document.getElementById("edit-panel");
const editClose = document.getElementById("edit-close");
const editTitle = document.getElementById("edit-title");
const editSave = document.getElementById("edit-save");
const iconPresets = document.getElementById("icon-presets");

const VIEWS = ["view-projects", "view-project", "view-chat"];

function showView(id) {
  VIEWS.forEach((view) => {
    document.getElementById(view).hidden = view !== id;
  });
}

/* ---------- menu contextuel (⋮) ---------- */

const itemMenu = document.getElementById("item-menu");

function makeKebab(actions) {
  const kebab = document.createElement("button");
  kebab.className = "kebab";
  kebab.setAttribute("aria-label", "Options");
  kebab.innerHTML = '<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><circle cx="12" cy="5" r="1.8"/><circle cx="12" cy="12" r="1.8"/><circle cx="12" cy="19" r="1.8"/></svg>';
  kebab.addEventListener("click", (event) => {
    event.stopPropagation();
    openItemMenu(kebab, actions);
  });
  return kebab;
}

function openItemMenu(anchor, actions) {
  itemMenu.innerHTML = "";
  for (const action of actions) {
    if (action.header) {
      const head = document.createElement("div");
      head.className = "menu-header";
      head.textContent = action.label;
      itemMenu.appendChild(head);
      continue;
    }
    const button = document.createElement("button");
    button.className = "menu-item" + (action.danger ? " danger" : "") + (action.active ? " active" : "");
    if (action.icon) {
      const icon = document.createElement("span");
      icon.className = "menu-icon";
      icon.innerHTML = action.icon;
      button.appendChild(icon);
    }
    const label = document.createElement("span");
    label.textContent = action.label;
    button.appendChild(label);
    button.addEventListener("click", () => {
      itemMenu.hidden = true;
      action.run();
    });
    itemMenu.appendChild(button);
  }
  itemMenu.hidden = false;
  const rect = anchor.getBoundingClientRect();
  const width = itemMenu.offsetWidth;
  const height = itemMenu.offsetHeight;
  const top = Math.min(rect.bottom + 6, window.innerHeight - height - 12);
  const left = Math.max(12, Math.min(rect.right - width, window.innerWidth - width - 12));
  itemMenu.style.top = `${top}px`;
  itemMenu.style.left = `${left}px`;
}

document.addEventListener("click", (event) => {
  if (!itemMenu.hidden && !itemMenu.contains(event.target) && !event.target.closest(".kebab") && !event.target.closest(".mention-btn") && !event.target.closest("[data-menu-anchor]")) {
    itemMenu.hidden = true;
  }
});

/* ---------- projets ---------- */

function renderRecent(discussions, projects) {
  const recent = discussions
    .filter((d) => d.projectId)
    .sort((a, b) => (b.updatedAt || b.createdAt || 0) - (a.updatedAt || a.createdAt || 0))
    .slice(0, 1);
  recentList.innerHTML = "";
  recentSection.hidden = recent.length === 0;
  for (const discussion of recent) {
    const project = projects.find((p) => p.id === discussion.projectId);
    const item = document.createElement("div");
    item.className = "discussion-item";

    const name = document.createElement("span");
    name.className = "source-name";
    name.textContent = discussion.title;

    const meta = document.createElement("span");
    meta.className = "source-meta";
    meta.textContent = project ? project.title : "";

    const open = document.createElement("button");
    open.type = "button";
    open.className = "capsule recent-open";
    open.textContent = "Ouvrir";
    open.addEventListener("click", async (event) => {
      event.stopPropagation();
      await openProject(discussion.projectId);
      await openDiscussion(discussion.id);
    });

    item.append(name, meta, open);
    item.addEventListener("click", async () => {
      await openProject(discussion.projectId);
      await openDiscussion(discussion.id);
    });
    recentList.appendChild(item);
  }
}

async function renderProjects() {
  const projects = await dbAll("projects");
  const chunks = await dbAll("chunks");
  const discussions = await dbAll("discussions");
  projectsGrid.innerHTML = "";
  const query = (projectFilter.value || "").trim().toLowerCase();
  const sourceCounts = new Map(
    projects.map((p) => [p.id, new Set(chunks.filter((c) => c.projectId === p.id).map((c) => c.sourceId)).size]),
  );
  const visible = query
    ? projects.filter((p) => (p.title || "").toLowerCase().includes(query))
    : projects;
  const sortMode = projectSortMode;
  visible.sort((a, b) => {
    if (sortMode === "name") return (a.title || "").localeCompare(b.title || "", "fr");
    if (sortMode === "sources") return (sourceCounts.get(b.id) || 0) - (sourceCounts.get(a.id) || 0);
    return (b.createdAt || 0) - (a.createdAt || 0);
  });
  renderRecent(discussions, projects);
  const listMode = (localStorage.getItem("docchat_view") || "grid") === "list";
  projectsGrid.classList.toggle("list-mode", listMode);
  projectsGrid.classList.toggle("selecting", projectSelectMode);
  if (projectViewBtn) projectViewBtn.innerHTML = listMode ? VIEW_ICON_GRID : VIEW_ICON_LIST;
  for (const project of visible) {
    const count = sourceCounts.get(project.id) || 0;
    const card = document.createElement("div");
    card.className = "project-card";

    const icon = document.createElement("span");
    icon.className = "project-icon is-emoji";
    icon.textContent = projectEmoji(project);
    icon.style.color = project.color || "var(--ink)";

    const title = document.createElement("span");
    title.className = "project-title";
    title.textContent = project.title;

    const meta = document.createElement("span");
    meta.className = "project-meta";
    meta.textContent = `${count} source${count > 1 ? "s" : ""}`;

    const head = document.createElement("span");
    head.className = "card-head";
    head.append(title, makeKebab([
      { label: "Ouvrir", icon: MENU_ICONS.open, run: () => openProject(project.id) },
      { label: "Renommer", icon: MENU_ICONS.pen, run: async () => { await openProject(project.id); openEditPanel(); } },
      { label: "Gérer les sources", icon: MENU_ICONS.book, run: async () => { await openProject(project.id); openSources(); } },
      { label: "Dupliquer", icon: MENU_ICONS.copy, run: () => duplicateProject(project) },
      { label: "Exporter", icon: MENU_ICONS.download, run: () => exportProjectBackup(project) },
      { label: "Supprimer", icon: MENU_ICONS.trash, danger: true, run: () => deleteProject(project) },
    ]));

    card.append(icon, head, meta);
    card.addEventListener("click", () => {
      if (projectSelectMode) {
        card.classList.toggle("selected");
        if (projectSelection.has(project.id)) projectSelection.delete(project.id);
        else projectSelection.add(project.id);
        updateSelectBar(projectSelectBar, projectSelection.size);
        return;
      }
      openProject(project.id);
    });
    projectsGrid.appendChild(card);
  }
  if (!visible.length) {
    projectsGrid.innerHTML = query
      ? '<p class="empty">Aucun projet ne correspond au filtre.</p>'
      : '<div class="welcome-box"><img class="welcome-logo" src="logo-wide.png?v=2" alt="Iridium"><p>Bienvenue dans Iridium !<br>Créez votre premier projet avec le bouton en bas, puis ajoutez des documents pour discuter avec l\'IA.</p></div>';
  }
  if (projectFilterClear) projectFilterClear.hidden = !query;
}

const VIEW_ICON_LIST = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/></svg>';
const VIEW_ICON_GRID = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/></svg>';

async function duplicateProject(project) {
  const newId = uid();
  const copy = { ...project, id: newId, title: `${project.title} (copie)`, createdAt: Date.now() };
  await dbPut("projects", [copy]);
  const chunks = (await dbAll("chunks")).filter((c) => c.projectId === project.id);
  for (const chunk of chunks) await dbPut("chunks", [{ ...chunk, id: uid(), projectId: newId }]);
  const discussions = (await dbAll("discussions")).filter((d) => d.projectId === project.id);
  for (const d of discussions) {
    await dbPut("discussions", [{ ...d, id: uid(), projectId: newId, createdAt: Date.now(), updatedAt: Date.now() }]);
  }
  await renderProjects();
}

async function openProject(id) {
  currentProject = await dbGet("projects", id);
  if (!currentProject) return;
  projectTitleEl.textContent = currentProject.title;
  projectIconBtn.textContent = projectEmoji(currentProject);
  projectIconBtn.classList.add("is-emoji");
  const accent = currentProject.color || "var(--ink)";
  projectIconBtn.style.color = accent;
  projectTitleEl.style.color = accent;
  discFilter.value = "";
  discFilterMode = { type: "all", value: null };
  discSelectMode = false;
  discSelection.clear();
  if (discSelectBar) discSelectBar.hidden = true;
  if (discSelectBtn) discSelectBtn.classList.remove("filter-on");
  await renderDiscussions();
  updateSourcesCount();
  showView("view-project");
}

let discSortMode = "recent";
let discFilterMode = { type: "all", value: null };

async function projectSourceEntries() {
  const all = (await dbAll("chunks")).filter((c) => c.projectId === currentProject.id);
  const grouped = new Map();
  for (const chunk of all) {
    if (!grouped.has(chunk.sourceId)) {
      grouped.set(chunk.sourceId, { sourceId: chunk.sourceId, name: chunk.source, type: chunk.type || "docs" });
    }
  }
  return Array.from(grouped.values());
}

async function renderProjectStats(discussions) {
  if (!currentProject || !projectStatsEl) return;
  const sources = await projectSourceEntries();
  const list = discussions || (await dbAll("discussions")).filter((d) => d.projectId === currentProject.id);
  const last = list.reduce((max, d) => Math.max(max, d.updatedAt || d.createdAt || 0), 0);
  const chips = [
    `${sources.length} source${sources.length > 1 ? "s" : ""}`,
    `${list.length} discussion${list.length > 1 ? "s" : ""}`,
  ];
  if (last) chips.push("maj " + new Date(last).toLocaleDateString("fr-FR", { day: "numeric", month: "short" }));
  projectStatsEl.innerHTML = chips.map((c) => `<span class="stat-chip">${escapeHtml(c)}</span>`).join("");
}

async function renderDiscussions() {
  const all = await dbAll("discussions");
  const query = (discFilter.value || "").trim().toLowerCase();
  const mine = all.filter((d) => {
    if (d.projectId !== currentProject.id) return false;
    if (query && !(d.title || "").toLowerCase().includes(query)) return false;
    if (discFilterMode.type === "pinned" && !d.pinned) return false;
    if (discFilterMode.type === "date" && (d.updatedAt || d.createdAt || 0) < Date.now() - 7 * 864e5) return false;
    if (discFilterMode.type === "source" && !(d.sources || []).includes(discFilterMode.value)) return false;
    return true;
  });
  mine.sort((a, b) => {
    if (!!b.pinned !== !!a.pinned) return b.pinned ? 1 : -1;
    if (discSortMode === "name") return (a.title || "").localeCompare(b.title || "", "fr");
    return (b.updatedAt || b.createdAt || 0) - (a.updatedAt || a.createdAt || 0);
  });
  discSortBtn.classList.toggle("filter-on", discFilterMode.type !== "all");
  await renderProjectStats(mine);
  discussionsList.innerHTML = "";
  discussionsList.classList.toggle("selecting", discSelectMode);
  if (!mine.length) {
    const state = document.createElement("div");
    state.className = "empty-state";
    const text = document.createElement("p");
    const action = document.createElement("button");
    action.type = "button";
    action.className = "capsule capsule-dark";
    if ((discFilter.value || "").trim()) {
      text.textContent = `Aucun résultat pour « ${discFilter.value.trim()} »`;
      action.textContent = "Effacer la recherche";
      action.addEventListener("click", () => { discFilter.value = ""; renderDiscussions(); });
    } else if (discFilterMode.type !== "all") {
      text.textContent = "Aucune discussion pour ce filtre";
      action.textContent = "Retirer le filtre";
      action.addEventListener("click", () => { discFilterMode = { type: "all", value: null }; renderDiscussions(); });
    } else {
      text.textContent = "Aucune discussion pour le moment.";
      state.classList.add("welcome-box");
      const logo = document.createElement("img");
      logo.className = "welcome-logo";
      logo.src = "logo-wide.png?v=2";
      logo.alt = "Iridium";
      text.insertAdjacentElement("beforebegin", logo);
      const hint = document.createElement("p");
      hint.textContent = "Posez votre première question sur vos documents !";
      text.replaceWith(hint);
      action.textContent = "Écrire un message";
      action.addEventListener("click", () => projectChatInput.focus());
    }
    state.append(text, action);
    discussionsList.appendChild(state);
    return;
  }
  for (const discussion of mine) {
    const item = document.createElement("div");
    item.className = "discussion-item";

    if (discussion.pinned) {
      const flag = document.createElement("span");
      flag.className = "pin-flag";
      flag.innerHTML = MENU_ICONS.pin;
      item.appendChild(flag);
    }

    const name = document.createElement("span");
    name.className = "source-name";
    name.textContent = discussion.title;

    const date = document.createElement("span");
    date.className = "source-meta";
    date.textContent = new Date(discussion.updatedAt || discussion.createdAt).toLocaleDateString("fr-FR", {
      day: "numeric", month: "short",
    });

    item.append(name, date, makeKebab([
      { label: discussion.pinned ? "Désépingler" : "Épingler", icon: MENU_ICONS.pin, run: async () => {
          discussion.pinned = !discussion.pinned;
          await dbPut("discussions", [discussion]);
          renderDiscussions();
        } },
      { label: "Renommer", icon: MENU_ICONS.pen, run: () => renameDiscussion(discussion) },
      { label: "Exporter", icon: MENU_ICONS.download, run: () => exportDiscussionBackup(discussion) },
      { label: "Supprimer", icon: MENU_ICONS.trash, danger: true, run: async () => {
          if (!confirm(`Supprimer la discussion « ${discussion.title} » ? (récupérable 30 jours dans la corbeille)`)) return;
          await moveToTrash("discussion", discussion);
          await dbDelete("discussions", discussion.id);
          renderDiscussions();
        } },
    ]));
    item.addEventListener("click", () => {
      if (discSelectMode) {
        item.classList.toggle("selected");
        if (discSelection.has(discussion.id)) discSelection.delete(discussion.id);
        else discSelection.add(discussion.id);
        updateSelectBar(discSelectBar, discSelection.size);
        return;
      }
      openDiscussion(discussion.id);
    });
    discussionsList.appendChild(item);
  }
}

async function renameDiscussion(discussion) {
  const title = prompt("Nouveau titre de la discussion :", discussion.title);
  if (!title || !title.trim()) return;
  discussion.title = title.trim();
  await dbPut("discussions", [discussion]);
  if (currentDiscussion && currentDiscussion.id === discussion.id) {
    discussionTitleEl.textContent = discussion.title;
  }
  renderDiscussions();
}

projectFilter.addEventListener("input", () => renderProjects());
projectSortBtn.addEventListener("click", () => {
  openItemMenu(projectSortBtn, [
    { label: "Plus récents", icon: MENU_ICONS.clock, run: () => { projectSortMode = "recent"; renderProjects(); } },
    { label: "Nom A→Z", icon: MENU_ICONS.type, run: () => { projectSortMode = "name"; renderProjects(); } },
    { label: "Sources", icon: MENU_ICONS.download, run: () => { projectSortMode = "sources"; renderProjects(); } },
  ]);
});

projectFilterClear.addEventListener("click", () => {
  projectFilter.value = "";
  renderProjects();
});

projectViewBtn.addEventListener("click", () => {
  const listMode = (localStorage.getItem("docchat_view") || "grid") === "list";
  localStorage.setItem("docchat_view", listMode ? "grid" : "list");
  renderProjects();
});

quickImportBtn.addEventListener("click", async () => {
  const project = { id: uid(), title: "Nouveau projet", icon: EMOJIS[Math.floor(Math.random() * EMOJIS.length)], color: "", createdAt: Date.now() };
  await dbPut("projects", [project]);
  await renderProjects();
  await openProject(project.id);
  openSources();
});

newProjectBtn.addEventListener("click", async () => {
  const project = {
    id: uid(),
    title: "Sans titre",
    icon: EMOJIS[Math.floor(Math.random() * EMOJIS.length)],
    createdAt: Date.now(),
  };
  await dbPut("projects", [project]);
  await renderProjects();
  await openProject(project.id);
});

document.getElementById("back-projects").addEventListener("click", async () => {
  await renderProjects();
  showView("view-projects");
});

const projectChatForm = document.getElementById("project-chat-form");
const projectChatInput = document.getElementById("project-chat-input");
projectChatForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const message = projectChatInput.value.trim();
  if (!message) return;
  projectChatInput.value = "";
  const discussion = {
    id: uid(),
    projectId: currentProject.id,
    title: "Nouvelle discussion",
    history: [],
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };
  await dbPut("discussions", [discussion]);
  await openDiscussion(discussion.id);
  chatInput.value = message;
  chatForm.dispatchEvent(new Event("submit", { cancelable: true }));
});

document.getElementById("back-project").addEventListener("click", async () => {
  await renderDiscussions();
  showView("view-project");
});

async function trashProject(project) {
  const chunks = (await dbAll("chunks")).filter((c) => c.projectId === project.id);
  const discussions = (await dbAll("discussions")).filter((d) => d.projectId === project.id);
  await moveToTrash("project", project, { discussions, chunks });
  for (const chunk of chunks) await dbDelete("chunks", chunk.id);
  for (const d of discussions) await dbDelete("discussions", d.id);
  await dbDelete("projects", project.id);
  if (currentProject && currentProject.id === project.id) currentProject = null;
}

async function deleteProject(project) {
  if (!confirm(`Supprimer le projet « ${project.title} » et toutes ses discussions et sources ? (récupérable 30 jours dans la corbeille)`)) return;
  await trashProject(project);
  await renderProjects();
}

/* ---------- édition du projet (titre, bio, icône SVG) ---------- */

let selectedEmoji = null;
let selectedColor = null;

function renderIconPresets() {
  iconPresets.innerHTML = "";
  for (const emoji of EMOJIS) {
    const option = document.createElement("button");
    option.className = "icon-option" + (emoji === selectedEmoji ? " active" : "");
    option.textContent = emoji;
    option.setAttribute("aria-label", `Emojis ${emoji}`);
    option.addEventListener("click", () => {
      selectedEmoji = emoji;
      renderIconPresets();
    });
    iconPresets.appendChild(option);
  }
}

function renderColorPresets() {
  colorPresets.innerHTML = "";
  for (const color of ACCENT_COLORS) {
    const option = document.createElement("button");
    option.className = "color-option" + (color === selectedColor ? " active" : "");
    option.style.background = color;
    option.setAttribute("aria-label", `Couleur ${color}`);
    option.addEventListener("click", () => {
      selectedColor = color;
      renderColorPresets();
    });
    colorPresets.appendChild(option);
  }
}

function openEditPanel() {
  editTitle.value = currentProject.title;
  selectedEmoji = projectEmoji(currentProject);
  selectedColor = currentProject.color || ACCENT_COLORS[0];
  renderIconPresets();
  renderColorPresets();
  editPanel.hidden = false;
}

function downloadJson(name, data) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

async function exportProjectBackup(project) {
  const discussions = (await dbAll("discussions")).filter((d) => d.projectId === project.id);
  const chunks = (await dbAll("chunks")).filter((c) => c.projectId === project.id);
  downloadJson(`${(project.title || "projet").replace(/[\\/:*?"<>|]/g, "-")}.json`, {
    type: "iridium-project",
    version: 1,
    exportedAt: Date.now(),
    project: { title: project.title, icon: project.icon, color: project.color || "" },
    discussions,
    chunks,
  });
}

async function exportDiscussionBackup(discussion) {
  const project = await dbGet("projects", discussion.projectId);
  downloadJson(`${(discussion.title || "discussion").replace(/[\\/:*?"<>|]/g, "-")}.json`, {
    type: "iridium-discussion",
    version: 1,
    exportedAt: Date.now(),
    discussion,
    projectName: project ? project.title : "",
  });
}

async function importBackup(file) {
  let data;
  try {
    data = JSON.parse(await file.text());
  } catch {
    alert("Fichier invalide : un fichier JSON est attendu.");
    return;
  }
  if (data && (data.type === "iridium-project" || data.type === "aboutdoc-project") && Array.isArray(data.discussions)) {
    const newId = uid();
    const src = data.project || {};
    const project = {
      id: newId,
      title: src.title || "Projet importé",
      icon: typeof src.icon === "string" && src.icon && !src.icon.startsWith("<svg") ? src.icon : DEFAULT_EMOJI,
      color: src.color || "",
      createdAt: Date.now(),
    };
    await dbPut("projects", [project]);
    const sourceMap = new Map();
    let n = 0;
    for (const chunk of data.chunks || []) {
      if (!sourceMap.has(chunk.sourceId)) sourceMap.set(chunk.sourceId, uid());
      const sid = sourceMap.get(chunk.sourceId);
      await dbPut("chunks", [{ ...chunk, id: `${sid}:${n++}`, sourceId: sid, projectId: newId }]);
    }
    for (const discussion of data.discussions) {
      await dbPut("discussions", [{ ...discussion, id: uid(), projectId: newId }]);
    }
    await renderProjects();
    showView("view-projects");
    alert(`Projet « ${project.title} » importé (${data.discussions.length} discussion${data.discussions.length > 1 ? "s" : ""}).`);
  } else if (data && (data.type === "iridium-discussion" || data.type === "aboutdoc-discussion") && data.discussion) {
    let targetId = data.discussion.projectId;
    if (!(await dbGet("projects", targetId))) targetId = DEFAULT_PROJECT_ID;
    await dbPut("discussions", [{ ...data.discussion, id: uid(), projectId: targetId }]);
    await renderProjects();
    showView("view-projects");
    alert(`Discussion « ${data.discussion.title || "sans titre"} » importée.`);
  } else {
    alert("Fichier non reconnu : sauvegarde Iridium attendue (projet ou discussion).");
  }
}

async function exportProject() {
  const all = await dbAll("discussions");
  const mine = all
    .filter((d) => d.projectId === currentProject.id)
    .sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));
  const lines = [`# ${currentProject.title}`, ""];
  for (const discussion of mine) {
    lines.push(`## ${discussion.title}`, "");
    for (const message of discussion.history || []) {
      lines.push(message.role === "user" ? `**Vous :** ${message.content}` : `**IA :** ${message.content}`, "");
    }
  }
  const blob = new Blob([lines.join("\n")], { type: "text/markdown" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `${currentProject.title || "projet"}.md`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

heroMenuBtn.addEventListener("click", () => {
  openItemMenu(heroMenuBtn, [
    { label: "Modifier", icon: MENU_ICONS.sliders, run: () => openEditPanel() },
    { label: "Exporter (Markdown)", icon: MENU_ICONS.download, run: () => exportProject() },
    { label: "Sauvegarder (JSON)", icon: MENU_ICONS.copy, run: () => exportProjectBackup(currentProject) },
    { label: "Supprimer", icon: MENU_ICONS.trash, danger: true, run: async () => {
        if (!confirm(`Supprimer le projet « ${currentProject.title} » ?`)) return;
        await deleteProject(currentProject);
        await renderProjects();
        showView("view-projects");
      } },
  ]);
});

discSortBtn.addEventListener("click", async () => {
  const sources = await projectSourceEntries();
  const actions = [
    { label: "Trier", header: true },
    { label: "Plus récentes", icon: MENU_ICONS.clock, active: discSortMode === "recent", run: () => { discSortMode = "recent"; renderDiscussions(); } },
    { label: "Nom A→Z", icon: MENU_ICONS.type, active: discSortMode === "name", run: () => { discSortMode = "name"; renderDiscussions(); } },
    { label: "Filtrer", header: true },
    { label: "Toutes", icon: MENU_ICONS.check, active: discFilterMode.type === "all", run: () => { discFilterMode = { type: "all", value: null }; renderDiscussions(); } },
    { label: "Épinglées", icon: MENU_ICONS.pin, active: discFilterMode.type === "pinned", run: () => { discFilterMode = { type: "pinned", value: null }; renderDiscussions(); } },
    { label: "7 derniers jours", icon: MENU_ICONS.filter, active: discFilterMode.type === "date", run: () => { discFilterMode = { type: "date", value: null }; renderDiscussions(); } },
  ];
  for (const src of sources) {
    actions.push({
      label: src.name,
      icon: sourceTypeIcon(src.name, src.type),
      active: discFilterMode.type === "source" && discFilterMode.value === src.name,
      run: () => { discFilterMode = { type: "source", value: src.name }; renderDiscussions(); },
    });
  }
  openItemMenu(discSortBtn, actions);
});

discFilter.addEventListener("input", () => renderDiscussions());

projectIconBtn.addEventListener("click", openEditPanel);

editClose.addEventListener("click", () => (editPanel.hidden = true));

editSave.addEventListener("click", async () => {
  currentProject.title = editTitle.value.trim() || currentProject.title;
  if (selectedEmoji) {
    currentProject.icon = selectedEmoji;
  }
  currentProject.color = selectedColor;
  await dbPut("projects", [currentProject]);
  projectTitleEl.textContent = currentProject.title;
  projectIconBtn.textContent = projectEmoji(currentProject);
  const accent = currentProject.color || "var(--ink)";
  projectIconBtn.style.color = accent;
  projectTitleEl.style.color = accent;
  editPanel.hidden = true;
});

/* ---------- discussions ---------- */

async function openDiscussion(id) {
  currentDiscussion = await dbGet("discussions", id);
  if (!currentDiscussion) return;
  const welcomeIcon = document.getElementById("welcome-icon");
  const welcomeName = document.getElementById("welcome-project-name");
  if (welcomeIcon && currentProject) welcomeIcon.textContent = projectEmoji(currentProject);
  if (welcomeName && currentProject) welcomeName.textContent = currentProject.title || "Projet";
  history = currentDiscussion.history || [];
  discussionTitleEl.textContent = currentDiscussion.title;
  messagesEl.innerHTML = "";
  for (const message of history) {
    addBubble(message.role, message.content, false);
  }
  showView("view-chat");
  chatInput.focus();
}

/* ---------- interface : chat ---------- */

/* ---------- markdown (réponses du bot) ---------- */

function escapeHtml(s) {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function mdInline(s) {
  const codes = [];
  s = s.replace(/`([^`]+)`/g, (_, c) => { codes.push(c); return "\u0000" + (codes.length - 1) + "\u0000"; });
  s = s.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
  s = s.replace(/(^|[^*])\*([^*]+)\*/g, "$1<em>$2</em>");
  s = s.replace(/\[([^\[\]·]+) · ([^\[\]]+)\]/g, (_, src, loc) => {
    const num = (loc.match(/\d+/) || [""])[0];
    const label = num || loc.trim().slice(0, 10);
    return `<button type="button" class="cite-inline" data-source="${src.trim()}" data-location="${loc.trim()}">${label}</button>`;
  });
  s = s.replace(/\[([^\]]+)\]\((https?:[^\s)]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>');
  s = s.replace(/\u0000(\d+)\u0000/g, (_, i) => "<code>" + codes[i] + "</code>");
  return s;
}

function mdToHtml(text) {
  const lines = escapeHtml(text).split(/\r?\n/);
  const out = [];
  let para = [];
  let list = null;
  const flushPara = () => {
    if (para.length) { out.push("<p>" + para.map(mdInline).join("<br>") + "</p>"); para = []; }
  };
  const closeList = () => { if (list) { out.push("</" + list + ">"); list = null; } };
  const openList = (t) => { if (list !== t) { closeList(); out.push("<" + t + ">"); list = t; } };
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    if (/^```/.test(line.trim())) {
      flushPara(); closeList();
      const code = [];
      i++;
      while (i < lines.length && !/^```/.test(lines[i].trim())) { code.push(lines[i]); i++; }
      i++;
      out.push("<pre><code>" + code.join("\n") + "</code></pre>");
      continue;
    }
    const h = line.match(/^(#{1,6})\s+(.*)$/);
    if (h) {
      flushPara(); closeList();
      const lvl = Math.min(h[1].length + 2, 6);
      out.push("<h" + lvl + ">" + mdInline(h[2]) + "</h" + lvl + ">");
      i++; continue;
    }
    if (/^\s*(-{3,}|\*{3,})\s*$/.test(line)) {
      flushPara(); closeList(); out.push("<hr>"); i++; continue;
    }
    const bq = line.match(/^&gt;\s?(.*)$/);
    if (bq) {
      flushPara(); closeList();
      out.push("<blockquote>" + mdInline(bq[1]) + "</blockquote>");
      i++; continue;
    }
    const ul = line.match(/^\s*[-*•]\s+(.*)$/);
    if (ul) { flushPara(); openList("ul"); out.push("<li>" + mdInline(ul[1]) + "</li>"); i++; continue; }
    const ol = line.match(/^\s*\d+[.)]\s+(.*)$/);
    if (ol) { flushPara(); openList("ol"); out.push("<li>" + mdInline(ol[1]) + "</li>"); i++; continue; }
    if (line.includes("|") && i + 1 < lines.length && lines[i + 1].includes("-") && /^\s*\|?[\s:|-]+\|?\s*$/.test(lines[i + 1])) {
      flushPara(); closeList();
      const parseRow = (l) => l.trim().replace(/^\|/, "").replace(/\|$/, "").split("|").map((c) => c.trim());
      const header = parseRow(line);
      i += 2;
      const body = [];
      while (i < lines.length && lines[i].includes("|")) { body.push(parseRow(lines[i])); i++; }
      let t = "<table><thead><tr>" + header.map((c) => "<th>" + mdInline(c) + "</th>").join("") + "</tr></thead>";
      if (body.length) t += "<tbody>" + body.map((r) => "<tr>" + r.map((c) => "<td>" + mdInline(c) + "</td>").join("") + "</tr>").join("") + "</tbody>";
      t += "</table>";
      out.push(t);
      continue;
    }
    if (line.trim() === "") { flushPara(); closeList(); i++; continue; }
    para.push(line); i++;
  }
  flushPara(); closeList();
  return out.join("");
}

function addBubble(role, content, scroll = true) {
  const bubble = document.createElement("div");
  bubble.className = role === "user" ? "bubble user" : "bot-message";
  if (role === "user") bubble.textContent = content;
  else {
    bubble.innerHTML = mdToHtml(content);
    bindCiteButtons(bubble);
  }
  messagesEl.appendChild(bubble);
  if (scroll) chatEl.scrollTop = chatEl.scrollHeight;
  return bubble;
}

const FOLLOWUP_SUGGESTIONS = ["Résume cette réponse", "Donne-moi des exemples concrets", "Explique plus simplement"];

function fillSuggestions(wrap, labels) {
  if (!wrap || !wrap.isConnected) return;
  wrap.textContent = "";
  for (const label of labels) {
    const chip = document.createElement("button");
    chip.type = "button";
    chip.className = "suggestion-chip";
    chip.textContent = label;
    chip.addEventListener("click", () => {
      if (chip.disabled) return;
      wrap.querySelectorAll(".suggestion-chip").forEach((c) => (c.disabled = true));
      chatInput.value = label;
      chatForm.dispatchEvent(new Event("submit", { cancelable: true }));
    });
    wrap.appendChild(chip);
  }
}

async function addSuggestions(bubble) {
  const wrap = document.createElement("div");
  wrap.className = "suggestions";
  wrap.setAttribute("aria-busy", "true");
  bubble.appendChild(wrap);
  try {
    const entries = await projectSourceEntries();
    const sourceNames = entries.map((e) => e.name).slice(0, 8).join(", ") || "aucune";
    const recent = history
      .slice(-6)
      .map((m) => `${m.role === "user" ? "Utilisateur" : "Iridium"} : ${String(m.content).slice(0, 400)}`)
      .join("\n");
    const raw = await chatCompletion(
      [
        {
          role: "system",
          content:
            "Tu génères 3 suggestions de questions de suivi pour un chat RAG. Elles doivent être en rapport avec la discussion en cours ET les sources du projet. Formule-les du point de vue de l'utilisateur qui parle à l'IA : des demandes directes à l'impératif (ex : « Cherche-moi une idée de vidéo sur cette plateforme ! », « Résume les points clés du rapport »), jamais du point de vue de l'IA (jamais « Veux-tu que je… », « Puis-je te… »). Réponds UNIQUEMENT par un tableau JSON de 3 chaînes, ex : [\"…\",\"…\",\"…\"]. Français, max 8 mots par suggestion, sans numérotation.",
        },
        {
          role: "user",
          content: `Discussion récente :\n${recent || "(nouvelle discussion)"}\n\nSources du projet : ${sourceNames}\n\nPropose 3 questions de suivi.`,
        },
      ],
      null,
      { temperature: 0.7 },
    );
    const match = raw.match(/\[[\s\S]*\]/);
    const parsed = match ? JSON.parse(match[0]) : [];
    const labels = parsed
      .filter((s) => typeof s === "string" && s.trim())
      .map((s) => s.trim().slice(0, 80))
      .slice(0, 3);
    if (!labels.length) throw new Error("suggestions vides");
    wrap.removeAttribute("aria-busy");
    fillSuggestions(wrap, labels);
  } catch {
    wrap.removeAttribute("aria-busy");
    fillSuggestions(wrap, FOLLOWUP_SUGGESTIONS);
  }
}

function bindCiteButtons(bubble) {
  bubble.querySelectorAll(".cite-inline").forEach((btn) => {
    if (btn._citeBound) return;
    btn._citeBound = true;
    btn.addEventListener("click", async () => {
      const name = btn.dataset.source || "";
      const location = btn.dataset.location || "";
      const entries = await projectSourceEntries();
      const match =
        entries.find((e) => e.name === name) ||
        entries.find((e) => name.includes(e.name) || e.name.includes(name));
      openSources();
      if (match) await openSourcePreview(match.sourceId, match.name, location);
    });
  });
}

/* ---------- chat de recherche de sources (IA) ---------- */

const sourcesAiView = document.getElementById("sources-ai-view");
const sourcesAiBtn = document.getElementById("sources-ai-btn");
const sourcesAiBack = document.getElementById("sources-ai-back");
const sourcesAiMessages = document.getElementById("sources-ai-messages");
const sourcesAiForm = document.getElementById("sources-ai-form");
const sourcesAiInput = document.getElementById("sources-ai-input");
const sourcesAiHistory = [];

sourcesAiBtn.addEventListener("click", () => (sourcesAiView.hidden = false));
sourcesAiBack.addEventListener("click", () => (sourcesAiView.hidden = true));

function sourcesAiLine(text, cls) {
  const p = document.createElement("p");
  p.className = `ai-search-msg ${cls || ""}`;
  p.innerHTML = text;
  sourcesAiMessages.appendChild(p);
  sourcesAiMessages.scrollTop = sourcesAiMessages.scrollHeight;
  return p;
}

function addAiImportButtons(bubble) {
  bubble.querySelectorAll('a[href^="http"]').forEach((a) => {
    const url = a.href;
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "ai-import";
    btn.textContent = "Importer";
    btn.addEventListener("click", async () => {
      if (btn.disabled) return;
      btn.disabled = true;
      btn.textContent = "Import…";
      try {
        await ingestWeb(url);
        btn.textContent = "Importé ✓";
        refreshSources();
      } catch {
        btn.textContent = "Échec";
        btn.disabled = false;
      }
    });
    a.after(btn);
  });
}

sourcesAiForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const message = sourcesAiInput.value.trim();
  if (!message) return;
  sourcesAiInput.value = "";
  sourcesAiLine(`<strong>Vous :</strong> ${escapeHtml(message)}`, "user");
  if (!apiKey()) {
    sourcesAiLine("Configurez votre clé API : Réglages IA.");
    return;
  }
  const bot = sourcesAiLine("Recherche…", "bot");
  try {
    const entries = await projectSourceEntries();
    const existing = entries.map((e) => e.name).slice(0, 10).join(", ") || "aucune";
    const raw = await chatCompletion(
      [
        {
          role: "system",
          content:
            "Tu es un assistant de recherche documentaire dans une app de chat RAG. L'utilisateur décrit ce qu'il cherche ; propose-lui 3 à 5 sources concrètes et pertinentes (pages web, rapports, articles, documents officiels). Réponds en liste à puces : chaque puce = un lien markdown [titre](url) suivi de « — » et d'une description d'une ligne. Si les sources existantes suffisent, dis-le. Si la demande est trop vague, pose UNE question courte. Français, concis, sans conclusion inutile.",
        },
        ...sourcesAiHistory.slice(-6),
        {
          role: "user",
          content: `Projet : ${currentProject ? currentProject.title : "sans titre"}\nSources déjà présentes : ${existing}\n\nDemande : ${message}`,
        },
      ],
      null,
      { temperature: 0.5 },
    );
    sourcesAiHistory.push({ role: "user", content: message });
    sourcesAiHistory.push({ role: "assistant", content: raw });
    bot.innerHTML = mdToHtml(raw);
    addAiImportButtons(bot);
  } catch (error) {
    bot.textContent = `Erreur : ${error.message}`;
  }
});

/* ---------- copier / régénérer + streaming de la réponse ---------- */

const streamSchedule = typeof requestAnimationFrame === "function"
  ? (fn) => requestAnimationFrame(fn)
  : (fn) => setTimeout(fn, 30);
const streamCancel = typeof cancelAnimationFrame === "function"
  ? (id) => cancelAnimationFrame(id)
  : (id) => clearTimeout(id);

function streamInto(bubble) {
  let latest = "";
  return (text) => {
    latest = text;
    if (!bubble._streamFrame) {
      bubble._streamFrame = streamSchedule(() => {
        bubble._streamFrame = 0;
        bubble.classList.remove("typing");
        bubble.textContent = latest;
        chatEl.scrollTop = chatEl.scrollHeight;
      });
    }
  };
}

function endStream(bubble) {
  if (bubble._streamFrame) {
    streamCancel(bubble._streamFrame);
    bubble._streamFrame = 0;
  }
}

function addMessageActions(bubble, question, mentions = []) {
  const row = document.createElement("div");
  row.className = "msg-actions";
  const copyBtn = document.createElement("button");
  copyBtn.type = "button";
  copyBtn.className = "msg-action icon-only";
  copyBtn.innerHTML = MENU_ICONS.copy;
  copyBtn.title = "Copier";
  copyBtn.setAttribute("aria-label", "Copier");
  copyBtn.addEventListener("click", async () => {
    const text = bubble._rawContent || bubble.textContent || "";
    try {
      await navigator.clipboard.writeText(text);
    } catch {}
    copyBtn.innerHTML = MENU_ICONS.check;
    copyBtn.title = "Copié !";
    setTimeout(() => {
      copyBtn.innerHTML = MENU_ICONS.copy;
      copyBtn.title = "Copier";
    }, 1500);
  });
  row.appendChild(copyBtn);
  if (question) {
    const regenBtn = document.createElement("button");
    regenBtn.type = "button";
    regenBtn.className = "msg-action icon-only";
    regenBtn.innerHTML = MENU_ICONS.reload;
    regenBtn.title = "Régénérer";
    regenBtn.setAttribute("aria-label", "Régénérer");
    regenBtn.addEventListener("click", () => regenerateAnswer(bubble, question, mentions, regenBtn));
    row.appendChild(regenBtn);
  }
  bubble.appendChild(row);
}

async function regenerateAnswer(bubble, question, mentions, regenBtn) {
  if (bubble._regenerating) return;
  bubble._regenerating = true;
  if (regenBtn) regenBtn.disabled = true;
  bubble.innerHTML = "";
  bubble.textContent = "Réflexion…";
  bubble.classList.add("typing");
  try {
    endStream(bubble);
    const data = await answer(question, mentions, streamInto(bubble));
    endStream(bubble);
    bubble.classList.remove("typing");
    bubble.innerHTML = mdToHtml(data.content);
    bubble._rawContent = data.content;
    bindCiteButtons(bubble);
    addSuggestions(bubble);
    addMessageActions(bubble, question, mentions);
    if (history.length && history[history.length - 1] && history[history.length - 1].role === "assistant") {
      history[history.length - 1] = { role: "assistant", content: data.content };
    }
    if (currentDiscussion) {
      currentDiscussion.history = history;
      currentDiscussion.updatedAt = Date.now();
      await dbPut("discussions", [currentDiscussion]);
    }
  } catch (error) {
    bubble.classList.remove("typing");
    bubble.innerHTML = mdToHtml(`Erreur : ${error.message}`);
  } finally {
    bubble._regenerating = false;
    if (regenBtn) regenBtn.disabled = false;
  }
}

chatForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const message = chatInput.value.trim();
  if (!message) return;

  chatInput.value = "";
  sendBtn.disabled = true;
  addBubble("user", message);

  const typing = addBubble("bot", "Réflexion…");
  typing.classList.add("typing");

  try {
    if (!apiKey()) throw new Error("Configurez votre clé API : bouton Sources → Réglages IA.");
    const mentions = Array.from(message.matchAll(/@([^\s@]+)/g)).map((m) => m[1].toLowerCase());
    const data = await answer(message, mentions, streamInto(typing));
    endStream(typing);
    typing.classList.remove("typing");
    typing.innerHTML = mdToHtml(data.content);
    typing._rawContent = data.content;
    bindCiteButtons(typing);
    addSuggestions(typing);
    addMessageActions(typing, message, mentions);
    history.push({ role: "user", content: message });
    history.push({ role: "assistant", content: data.content });
    if (data.sources && data.sources.length) {
      currentDiscussion.sources = Array.from(
        new Set([...(currentDiscussion.sources || []), ...data.sources.map((src) => src.source)]),
      );
    }
    currentDiscussion.history = history;
    currentDiscussion.updatedAt = Date.now();
    if (currentDiscussion.title === "Nouvelle discussion") {
      currentDiscussion.title = message.length > 40 ? `${message.slice(0, 40)}…` : message;
      discussionTitleEl.textContent = currentDiscussion.title;
    }
    await dbPut("discussions", [currentDiscussion]);
  } catch (error) {
    typing.innerHTML = mdToHtml(`Erreur : ${error.message}`);
    typing.classList.remove("typing");
  } finally {
    sendBtn.disabled = false;
    chatInput.focus();
  }
});

/* ---------- panneau sources ---------- */

async function renameSource(sourceId, newName) {
  const chunks = (await dbAll("chunks")).filter((c) => c.sourceId === sourceId);
  const oldName = chunks.length ? chunks[0].source : null;
  for (const chunk of chunks) await dbPut("chunks", [{ ...chunk, source: newName }]);
  if (oldName) {
    for (const discussion of await dbAll("discussions")) {
      if (Array.isArray(discussion.sources) && discussion.sources.includes(oldName)) {
        await dbPut("discussions", [{ ...discussion, sources: discussion.sources.map((s) => (s === oldName ? newName : s)) }]);
      }
    }
  }
  updateSourcesCount();
}

async function removeSourceFromDiscussions(name) {
  for (const discussion of await dbAll("discussions")) {
    if (Array.isArray(discussion.sources) && discussion.sources.includes(name)) {
      await dbPut("discussions", [{ ...discussion, sources: discussion.sources.filter((s) => s !== name) }]);
    }
  }
}

const sourcePreview = document.getElementById("source-preview");
const previewList = document.getElementById("preview-list");
const previewTitle = document.getElementById("preview-title");

async function openSourcePreview(sourceId, name, location = "") {
  previewTitle.textContent = name;
  previewList.innerHTML = "";
  const chunks = (await dbAll("chunks")).filter((c) => c.sourceId === sourceId);
  if (!chunks.length) {
    const li = document.createElement("li");
    li.className = "empty";
    li.textContent = "Aucun extrait pour cette source.";
    previewList.appendChild(li);
  }
  for (const chunk of chunks.slice(0, 60)) {
    const li = document.createElement("li");
    li.className = "preview-item";
    const loc = document.createElement("span");
    loc.className = "preview-location";
    loc.textContent = chunk.location || "extrait";
    const text = document.createElement("p");
    text.className = "preview-text";
    const content = chunk.text || "";
    text.textContent = content.length > 320 ? `${content.slice(0, 320)}…` : content;
    li.append(loc, text);
    if (location && chunk.location === location) li.classList.add("preview-focus");
    previewList.appendChild(li);
  }
  sourcePreview.hidden = false;
  if (location) {
    const target = previewList.querySelector(".preview-focus");
    if (target && target.scrollIntoView) target.scrollIntoView({ block: "center" });
  }
}

document.getElementById("preview-back").addEventListener("click", () => (sourcePreview.hidden = true));

function openSources() {
  sourcesPanel.hidden = false;
  refreshSources();
}

function closeSources() {
  sourcesPanel.hidden = true;
}

sourcesToggle.addEventListener("click", () => (sourcesPanel.hidden ? openSources() : closeSources()));
sourcesToggleChat.addEventListener("click", () => (sourcesPanel.hidden ? openSources() : closeSources()));
sourcesClose.addEventListener("click", closeSources);

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    if (!itemMenu.hidden) itemMenu.hidden = true;
    else if (!sourcePreview.hidden) sourcePreview.hidden = true;
    else if (!keyPanel.hidden) keyPanel.hidden = true;
    else if (!editPanel.hidden) editPanel.hidden = true;
    else if (!sourcesPanel.hidden) closeSources();
  }
});

const TABS = {
  web: { placeholder: "https://exemple.com/article", browse: false },
  docs: { placeholder: "", browse: true },
  drive: { placeholder: "Lien de partage Google Drive", browse: false },
};

let activeTab = "docs";

function setTab(tab) {
  activeTab = tab;
  document.querySelectorAll(".tab").forEach((button) => {
    const selected = button.dataset.tab === tab;
    button.classList.toggle("active", selected);
    button.setAttribute("aria-selected", String(selected));
  });
  linkInput.hidden = TABS[tab].browse;
  linkInput.placeholder = TABS[tab].placeholder;
  addBtn.textContent = TABS[tab].browse ? "+ Parcourir mes fichiers" : "Ajouter";
  refreshSources();
}

function setAddIdle() {
  addBtn.textContent = TABS[activeTab].browse ? "+ Parcourir mes fichiers" : "Ajouter";
}

const sourcesCountLabels = [
  document.getElementById("sources-count"),
  document.getElementById("sources-count-chat"),
].filter(Boolean);

const sourcesAvatarHosts = [
  document.getElementById("sources-avatars"),
  document.getElementById("sources-avatars-chat"),
].filter(Boolean);

async function updateSourcesCount() {
  if (!currentProject) return;
  const all = (await dbAll("chunks")).filter((c) => c.projectId === currentProject.id);
  const grouped = new Map();
  for (const chunk of all) {
    if (!grouped.has(chunk.sourceId)) {
      grouped.set(chunk.sourceId, { name: chunk.source, type: chunk.type || "docs" });
    }
  }
  const entries = Array.from(grouped.values());
  const text = `${entries.length} source${entries.length > 1 ? "s" : ""}`;
  for (const label of sourcesCountLabels) label.textContent = text;
  const shown = entries.slice(0, 3);
  const avatars = shown
    .map((s) => `<span class="source-avatar">${sourceTypeIcon(s.name, s.type)}</span>`)
    .join("");
  for (const host of sourcesAvatarHosts) host.innerHTML = avatars;
}

async function refreshSources() {
  updateSourcesCount();
  keyBtn.textContent = apiKey()
    ? `IA : ${providerConfig().label} · ${model()}`
    : "Réglages IA : à configurer";
  sourcesList.innerHTML = "";
  const all = (await dbAll("chunks")).filter((chunk) => chunk.projectId === currentProject.id);
  const grouped = {};
  for (const chunk of all) {
    const type = chunk.type || "docs";
    const entry = grouped[chunk.sourceId] || (grouped[chunk.sourceId] = { name: chunk.source, chunks: 0, type });
    entry.chunks += 1;
  }
  const visible = Object.entries(grouped).filter(([, source]) => source.type === activeTab);
  if (!visible.length) {
    const empty = document.createElement("li");
    empty.className = "empty";
    empty.textContent = "Aucune source dans cette catégorie.";
    sourcesList.appendChild(empty);
    return;
  }
  visible.forEach(([id, source]) => {
    const item = document.createElement("li");
    item.className = "source-item";

    const icon = document.createElement("span");
    icon.className = "source-type-icon";
    icon.innerHTML = sourceTypeIcon(source.name, source.type);

    const name = document.createElement("span");
    name.className = "source-name";
    name.textContent = source.name;

    const label = document.createElement("span");
    label.className = "source-label";
    label.append(icon, name);

    const meta = document.createElement("span");
    meta.className = "source-meta";
    meta.textContent = `${source.chunks} extraits`;

    item.append(label, meta, makeKebab([
      { label: "Aperçu", icon: MENU_ICONS.eye, run: () => openSourcePreview(id, source.name) },
      { label: "Renommer", icon: MENU_ICONS.pen, run: async () => {
          const name = prompt("Nouveau nom de la source :", source.name);
          if (!name || !name.trim() || name.trim() === source.name) return;
          await renameSource(id, name.trim());
          refreshSources();
      }},
      { label: "Supprimer", icon: MENU_ICONS.trash, danger: true, run: async () => {
          if (!confirm(`Supprimer la source « ${source.name} » et ses extraits ?`)) return;
          await dbDeleteBySource(id);
          await removeSourceFromDiscussions(source.name);
          refreshSources();
      }},
    ]));
    sourcesList.appendChild(item);
  });
}

document.querySelectorAll(".tab").forEach((button) => {
  button.addEventListener("click", () => setTab(button.dataset.tab));
});

addBtn.addEventListener("click", async () => {
  if (TABS[activeTab].browse) {
    fileInput.click();
    return;
  }
  const value = linkInput.value.trim();
  if (!value) return;
  addBtn.disabled = true;
  addBtn.textContent = "Import…";
  try {
    if (activeTab === "web") await ingestWeb(value);
    else await ingestDrive(value);
    linkInput.value = "";
  } catch (error) {
    alert(`Erreur : ${error.message}`);
  } finally {
    addBtn.disabled = false;
    setAddIdle();
    refreshSources();
  }
});

fileInput.addEventListener("change", async () => {
  const file = fileInput.files[0];
  if (!file) return;
  if (!supported(file.name)) {
    alert("Format non supporté. Formats : PDF, Word, Excel, PowerPoint, texte, Markdown, CSV.");
    fileInput.value = "";
    return;
  }

  addBtn.disabled = true;
  addBtn.textContent = "Import en cours…";
  try {
    await ingest(file);
  } catch (error) {
    alert(`Erreur : ${error.message}`);
  } finally {
    fileInput.value = "";
    addBtn.disabled = false;
    setAddIdle();
    refreshSources();
  }
});

/* ---------- réglages IA ---------- */

function syncModelPlaceholder() {
  modelInput.value = providerConfig().model;
}

providerSelect.addEventListener("change", syncModelPlaceholder);

function openKeyPanel() {
  providerSelect.value = provider();
  modelInput.value = localStorage.getItem("docchat_model") || providerConfig().model;
  keyInput.value = "";
  renderAppColors();
  keyPanel.hidden = false;
  sourcesPanel.hidden = true;
}

keyBtn.addEventListener("click", openKeyPanel);

for (const button of [settingsHomeBtn, settingsChatBtn]) {
  if (button) button.addEventListener("click", openKeyPanel);
}

keyClose.addEventListener("click", () => (keyPanel.hidden = true));

keySave.addEventListener("click", () => {
  const value = keyInput.value.trim();
  if (!value && !apiKey()) {
    alert("Collez une clé API valide.");
    return;
  }
  if (value) localStorage.setItem("docchat_key", value);
  localStorage.setItem("docchat_provider", providerSelect.value);
  const chosenModel = modelInput.value.trim();
  if (chosenModel && chosenModel !== providerConfig().model) {
    localStorage.setItem("docchat_model", chosenModel);
  } else {
    localStorage.removeItem("docchat_model");
  }
  keyPanel.hidden = true;
  refreshSources();
});

/* ---------- couleur de fond de l'app (teintes douces) ---------- */

const APP_BG_COLORS = [
  { name: "Beige clair (par d\u00e9faut)", value: "#fafaf8" },
  { name: "Blanc pur", value: "#ffffff" },
  { name: "Cr\u00e8me", value: "#f8f3e9" },
  { name: "Sable", value: "#f4edde" },
  { name: "Lin", value: "#f5f0e6" },
  { name: "Rose poudr\u00e9", value: "#f8edeb" },
  { name: "P\u00eache clair", value: "#f8efe4" },
  { name: "Menthe p\u00e2le", value: "#eaf2ee" },
  { name: "Ciel p\u00e2le", value: "#eaf1f5" },
  { name: "Lilas p\u00e2le", value: "#f1eef7" },
  { name: "Gris perle", value: "#f2f2f0" },
];

const DEFAULT_BG = "#fafaf8";

function mixTowardBlack(hex, factor) {
  const m = hex.replace("#", "");
  const full = m.length === 3 ? m.split("").map((c) => c + c).join("") : m;
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);
  const f = 1 - factor;
  const to2 = (v) => Math.max(0, Math.min(255, Math.round(v * f))).toString(16).padStart(2, "0");
  return `#${to2(r)}${to2(g)}${to2(b)}`;
}

function applyBg() {
  const bg = localStorage.getItem("docchat_bg") || DEFAULT_BG;
  const rootStyle = document.documentElement.style;
  rootStyle.setProperty("--bg", bg);
  rootStyle.setProperty("--fill", mixTowardBlack(bg, 0.05));
  rootStyle.setProperty("--fill-hover", mixTowardBlack(bg, 0.1));
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute("content", bg);
}

function renderAppColors() {
  const host = document.getElementById("app-colors");
  if (!host) return;
  const current = localStorage.getItem("docchat_bg") || DEFAULT_BG;
  host.innerHTML = "";
  for (const swatch of APP_BG_COLORS) {
    const option = document.createElement("button");
    option.type = "button";
    option.className = "color-option" + (swatch.value === current ? " active" : "");
    option.style.background = swatch.value;
    option.title = swatch.name;
    option.setAttribute("aria-label", `Couleur de l'app : ${swatch.name}`);
    option.addEventListener("click", () => {
      localStorage.setItem("docchat_bg", swatch.value);
      applyBg();
      renderAppColors();
    });
    host.appendChild(option);
  }
}

/* ---------- démarrage ---------- */

/* ---------- multi-sélection (projets et discussions) ---------- */

const projectSelectBtn = document.getElementById("project-select-btn");
const discSelectBtn = document.getElementById("disc-select-btn");
const projectSelectBar = document.getElementById("project-select-bar");
const discSelectBar = document.getElementById("disc-select-bar");
let projectSelectMode = false;
let discSelectMode = false;
const projectSelection = new Set();
const discSelection = new Set();

function updateSelectBar(bar, count) {
  if (!bar) return;
  const label = bar.querySelector(".select-count");
  if (label) label.textContent = count ? `${count} sélectionné${count > 1 ? "s" : ""}` : "Sélectionnez des éléments";
  bar.querySelectorAll(".select-action").forEach((btn) => (btn.disabled = !count));
}

projectSelectBtn.addEventListener("click", () => {
  projectSelectMode = !projectSelectMode;
  projectSelection.clear();
  projectSelectBtn.classList.toggle("filter-on", projectSelectMode);
  projectSelectBar.hidden = !projectSelectMode;
  updateSelectBar(projectSelectBar, 0);
  renderProjects();
});

discSelectBtn.addEventListener("click", () => {
  discSelectMode = !discSelectMode;
  discSelection.clear();
  discSelectBtn.classList.toggle("filter-on", discSelectMode);
  discSelectBar.hidden = !discSelectMode;
  updateSelectBar(discSelectBar, 0);
  renderDiscussions();
});

projectSelectBar.addEventListener("click", async (event) => {
  const action = event.target.closest("button");
  if (!action) return;
  if (action.classList.contains("select-cancel")) {
    projectSelectMode = false;
    projectSelection.clear();
    projectSelectBar.hidden = true;
    projectSelectBtn.classList.remove("filter-on");
    renderProjects();
    return;
  }
  if (!projectSelection.size) return;
  const selected = (await dbAll("projects")).filter((pr) => projectSelection.has(pr.id));
  if (action.dataset.action === "export") {
    for (const project of selected) await exportProjectBackup(project);
  } else if (action.dataset.action === "delete") {
    if (!confirm(`Supprimer ${selected.length} projet${selected.length > 1 ? "s" : ""} ? (récupérable 30 jours dans la corbeille)`)) return;
    for (const project of selected) await trashProject(project);
    projectSelection.clear();
    projectSelectMode = false;
    projectSelectBar.hidden = true;
    projectSelectBtn.classList.remove("filter-on");
  }
  await renderProjects();
});

discSelectBar.addEventListener("click", async (event) => {
  const action = event.target.closest("button");
  if (!action) return;
  if (action.classList.contains("select-cancel")) {
    discSelectMode = false;
    discSelection.clear();
    discSelectBar.hidden = true;
    discSelectBtn.classList.remove("filter-on");
    renderDiscussions();
    return;
  }
  if (!discSelection.size) return;
  const selected = (await dbAll("discussions")).filter((d) => discSelection.has(d.id));
  if (action.dataset.action === "pin") {
    const anyUnpinned = selected.some((d) => !d.pinned);
    for (const d of selected) await dbPut("discussions", [{ ...d, pinned: anyUnpinned }]);
  } else if (action.dataset.action === "export") {
    for (const d of selected) await exportDiscussionBackup(d);
  } else if (action.dataset.action === "delete") {
    if (!confirm(`Supprimer ${selected.length} discussion${selected.length > 1 ? "s" : ""} ? (récupérable 30 jours dans la corbeille)`)) return;
    for (const d of selected) {
      await moveToTrash("discussion", d);
      await dbDelete("discussions", d.id);
    }
    discSelection.clear();
    discSelectMode = false;
    discSelectBar.hidden = true;
    discSelectBtn.classList.remove("filter-on");
  }
  await renderDiscussions();
});

/* ---------- corbeille (interface) ---------- */

const keyMain = document.getElementById("key-main");
const trashBtn = document.getElementById("trash-btn");
const trashView = document.getElementById("trash-view");
const trashList = document.getElementById("trash-list");

trashBtn.addEventListener("click", async () => {
  keyMain.hidden = true;
  trashView.hidden = false;
  await renderTrash();
});

document.getElementById("trash-back").addEventListener("click", () => {
  trashView.hidden = true;
  keyMain.hidden = false;
});

async function renderTrash() {
  await purgeTrash();
  const entries = (await dbAll("trash")).sort((a, b) => (b.deletedAt || 0) - (a.deletedAt || 0));
  trashList.innerHTML = "";
  if (!entries.length) {
    trashList.innerHTML = '<p class="empty">La corbeille est vide.</p>';
    return;
  }
  for (const entry of entries) {
    const row = document.createElement("div");
    row.className = "trash-item";
    const name = document.createElement("span");
    name.className = "source-name";
    name.textContent = entry.kind === "project" ? `📁 ${entry.data.title || "Projet"}` : `💬 ${entry.data.title || "Discussion"}`;
    const date = document.createElement("span");
    date.className = "source-meta";
    const days = Math.max(0, Math.ceil(TRASH_TTL_DAYS - (Date.now() - (entry.deletedAt || 0)) / 864e5));
    date.textContent = `plus ${days} jour${days > 1 ? "s" : ""}`;
    const restore = document.createElement("button");
    restore.type = "button";
    restore.className = "capsule";
    restore.textContent = "Restaurer";
    restore.addEventListener("click", async () => {
      await restoreFromTrash(entry);
      await renderTrash();
      await renderProjects();
    });
    const remove = document.createElement("button");
    remove.type = "button";
    remove.className = "capsule danger";
    remove.textContent = "Supprimer";
    remove.addEventListener("click", async () => {
      await dbDelete("trash", entry.id);
      await renderTrash();
    });
    row.append(name, date, restore, remove);
    trashList.appendChild(row);
  }
}

/* ---------- recherche globale ---------- */

const searchPanel = document.getElementById("search-panel");
const searchInput = document.getElementById("search-input");
const searchResults = document.getElementById("search-results");

document.getElementById("global-search-btn").addEventListener("click", () => {
  searchPanel.hidden = false;
  renderGlobalSearch();
});
document.getElementById("search-close").addEventListener("click", () => (searchPanel.hidden = true));

let globalSearchTimer = null;
searchInput.addEventListener("input", () => {
  clearTimeout(globalSearchTimer);
  globalSearchTimer = setTimeout(renderGlobalSearch, 200);
});

async function renderGlobalSearch() {
  const query = (searchInput.value || "").trim().toLowerCase();
  searchResults.innerHTML = "";
  if (!query) {
    searchResults.innerHTML = '<p class="empty">Tapez pour chercher dans les projets, discussions et documents.</p>';
    return;
  }
  const [projects, discussions, chunks] = await Promise.all([dbAll("projects"), dbAll("discussions"), dbAll("chunks")]);
  const groups = [
    {
      title: "Projets",
      items: projects
        .filter((pr) => (pr.title || "").toLowerCase().includes(query))
        .slice(0, 8)
        .map((pr) => ({ icon: projectEmoji(pr), label: pr.title, run: () => openProject(pr.id) })),
    },
    {
      title: "Discussions",
      items: discussions
        .filter((d) => (d.title || "").toLowerCase().includes(query) || (d.history || []).some((m) => (m.content || "").toLowerCase().includes(query)))
        .slice(0, 8)
        .map((d) => ({ icon: "💬", label: d.title, sub: `${(d.history || []).length} message${(d.history || []).length > 1 ? "s" : ""}`, run: async () => { await openProject(d.projectId); await openDiscussion(d.id); } })),
    },
    {
      title: "Dans les documents",
      items: chunks
        .filter((c) => (c.text || "").toLowerCase().includes(query))
        .slice(0, 8)
        .map((c) => ({ icon: "📄", label: c.source, sub: c.location, run: async () => { await openProject(c.projectId); openSources(); await openSourcePreview(c.sourceId, c.source); } })),
    },
  ];
  let found = 0;
  for (const group of groups) {
    if (!group.items.length) continue;
    found += group.items.length;
    const head = document.createElement("p");
    head.className = "search-group-title";
    head.textContent = group.title;
    searchResults.appendChild(head);
    for (const item of group.items) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "search-result";
      btn.innerHTML = `<span class="search-icon">${item.icon}</span><span class="search-label">${escapeHtml(item.label || "")}${item.sub ? `<small>${escapeHtml(item.sub)}</small>` : ""}</span>`;
      btn.addEventListener("click", async () => {
        searchPanel.hidden = true;
        await item.run();
      });
      searchResults.appendChild(btn);
    }
  }
  if (!found) {
    searchResults.innerHTML = `<p class="empty">Aucun résultat pour « ${escapeHtml(query)} ».</p>`;
  }
}

(async function init() {
  localStorage.removeItem("docchat_accent");
  applyBg();
  purgeTrash().catch(() => {});
  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("sw.js").catch(() => {});
  }
  await renderProjects();
  showView("view-projects");
})();

/* ---------- installation en application de bureau (PWA) ---------- */

let installPromptEvent = null;
const installBtn = document.getElementById("install-btn");

window.addEventListener("beforeinstallprompt", (event) => {
  event.preventDefault();
  installPromptEvent = event;
  if (installBtn) installBtn.hidden = false;
});

if (installBtn) {
  installBtn.addEventListener("click", async () => {
    if (!installPromptEvent) return;
    installBtn.hidden = true;
    installPromptEvent.prompt();
    const choice = await installPromptEvent.userChoice;
    if (choice && choice.outcome !== "accepted") installBtn.hidden = false;
    installPromptEvent = null;
  });
}

window.addEventListener("appinstalled", () => {
  installPromptEvent = null;
  if (installBtn) installBtn.hidden = true;
});
