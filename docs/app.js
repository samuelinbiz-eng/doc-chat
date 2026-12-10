/* Doc Chat — version 100 % navigateur (GitHub Pages) */

const TOP_K = 5;
const CHUNK_SIZE = 1000;

const PROVIDERS = {
  mistral: { label: "Mistral", base: "https://api.mistral.ai/v1", model: "mistral-small-latest", embeddings: "mistral-embed" },
  coarena: { label: "CoArena", base: "https://coarena.ai/api/v1", model: "gpt-6-luna", embeddings: null },
};

function provider() {
  return localStorage.getItem("docchat_provider") || "mistral";
}

function providerConfig() {
  return PROVIDERS[provider()] || PROVIDERS.mistral;
}

function model() {
  return localStorage.getItem("docchat_model") || providerConfig().model;
}

const messagesEl = document.getElementById("messages");
const welcomeEl = document.getElementById("welcome");
const chatEl = document.getElementById("chat");
const chatForm = document.getElementById("chat-form");
const chatInput = document.getElementById("chat-input");
const sendBtn = document.getElementById("send-btn");

const sourcesToggle = document.getElementById("sources-toggle");
const sourcesPanel = document.getElementById("sources-panel");
const sourcesClose = document.getElementById("sources-close");
const sourcesList = document.getElementById("sources-list");
const addBtn = document.getElementById("add-btn");
const fileInput = document.getElementById("file-input");
const keyBtn = document.getElementById("key-btn");
const keyPanel = document.getElementById("key-panel");
const keyClose = document.getElementById("key-close");
const keyInput = document.getElementById("key-input");
const keySave = document.getElementById("key-save");

const history = [];

/* ---------- base locale (IndexedDB) ---------- */

let dbPromise = null;

function db() {
  if (!dbPromise) {
    dbPromise = new Promise((resolve, reject) => {
      const request = indexedDB.open("docchat", 1);
      request.onupgradeneeded = () => request.result.createObjectStore("chunks", { keyPath: "id" });
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }
  return dbPromise;
}

async function dbPut(items) {
  const database = await db();
  return new Promise((resolve, reject) => {
    const tx = database.transaction("chunks", "readwrite");
    items.forEach((item) => tx.objectStore("chunks").put(item));
    tx.oncomplete = resolve;
    tx.onerror = () => reject(tx.error);
  });
}

async function dbAll() {
  const database = await db();
  return new Promise((resolve, reject) => {
    const tx = database.transaction("chunks", "readonly");
    const request = tx.objectStore("chunks").getAll();
    tx.oncomplete = () => resolve(request.result);
    tx.onerror = () => reject(tx.error);
  });
}

async function dbDeleteBySource(sourceId) {
  const database = await db();
  return new Promise((resolve, reject) => {
    const tx = database.transaction("chunks", "readwrite");
    const store = tx.objectStore("chunks");
    const request = store.getAllKeys();
    request.onsuccess = () => {
      request.result
        .filter((key) => key.startsWith(`${sourceId}:`))
        .forEach((key) => store.delete(key));
    };
    tx.oncomplete = resolve;
    tx.onerror = () => reject(tx.error);
  });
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

/* ---------- API Mistral ---------- */

function apiKey() {
  return localStorage.getItem("docchat_key") || "";
}

function headers() {
  return { "Content-Type": "application/json", Authorization: `Bearer ${apiKey()}` };
}

async function embed(texts) {
  const response = await fetch(`${providerConfig().base}/embeddings`, {
    method: "POST",
    headers: headers(),
    body: JSON.stringify({ model: providerConfig().embeddings, inputs: texts }),
  });
  if (!response.ok) throw await apiError(response);
  const data = await response.json();
  return data.data.map((item) => item.embedding);
}

async function chatCompletion(messages) {
  const response = await fetch(`${providerConfig().base}/chat/completions`, {
    method: "POST",
    headers: headers(),
    body: JSON.stringify({ model: model(), messages, temperature: 0.2 }),
  });
  if (!response.ok) throw await apiError(response);
  const data = await response.json();
  return data.choices[0].message.content;
}

async function apiError(response) {
  let detail = `Erreur ${response.status}`;
  try {
    const data = await response.json();
    if (data.message) detail = data.message;
  } catch {}
  if (response.status === 401) detail = "Clé API invalide. Vérifiez vos réglages dans Sources → Réglages IA.";
  return new Error(detail);
}

/* ---------- indexation ---------- */

async function indexChunks(chunks, sourceName, progress, type = "docs") {
  const sourceId = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  for (let start = 0; start < chunks.length; start += 32) {
    const batch = chunks.slice(start, start + 32);
    const vectors = providerConfig().embeddings
      ? await embed(batch.map((chunk) => chunk.text))
      : batch.map(() => null);
    const items = batch.map((chunk, i) => ({
      id: `${sourceId}:${start + i}`,
      sourceId,
      source: sourceName,
      type,
      location: chunk.location,
      text: chunk.text,
      embedding: vectors[i],
    }));
    await dbPut(items);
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

async function ingestWeb(rawUrl) {
  if (!apiKey()) throw new Error("Configurez votre clé API dans Sources → Réglages IA.");
  const url = /^https?:\/\//i.test(rawUrl) ? rawUrl : `https://${rawUrl}`;
  let text;
  try {
    const response = await fetch(`https://r.jina.ai/${url}`);
    if (!response.ok) throw new Error(`Erreur ${response.status}`);
    text = await response.text();
  } catch {
    throw new Error("Impossible de lire cette page web (inaccessible ou protégée).");
  }
  const sections = [];
  text.split("\n\n").forEach((block, i) => {
    if (block.trim()) sections.push({ location: `extrait ${i + 1}`, text: block });
  });
  const chunks = chunkSections(sections);
  if (!chunks.length) throw new Error("Aucun texte extractible sur cette page.");
  const parsed = new URL(url);
  const name = parsed.hostname + parsed.pathname.replace(/\/$/, "");
  return indexChunks(chunks, name, (done, total) => (addBtn.textContent = `Import ${done}/${total}…`), "web");
}

/* ---------- sources : Google Drive ---------- */

function driveFileId(link) {
  const match = link.match(/\/d\/([a-zA-Z0-9_-]{10,})/) || link.match(/[?&]id=([a-zA-Z0-9_-]{10,})/);
  return match ? match[1] : "";
}

async function fetchViaProxies(url, asText) {
  const proxies = [
    (u) => `https://corsproxy.io/?url=${encodeURIComponent(u)}`,
    (u) => `https://api.allorigins.win/raw?url=${encodeURIComponent(u)}`,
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

function sectionsFromText(text) {
  const sections = [];
  text.split("\n\n").forEach((block, i) => {
    if (block.trim()) sections.push({ location: `bloc ${i + 1}`, text: block });
  });
  return sections;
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
  const all = await dbAll();
  if (!all.length) return [];
  if (!providerConfig().embeddings) return keywordRetrieve(question, all);
  const usable = all.filter((chunk) => chunk.embedding);
  if (!usable.length) return keywordRetrieve(question, all);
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

async function answer(question) {
  const hits = await retrieve(question);
  if (!hits.length) {
    const messages = [
      { role: "system", content: "Tu es Doc Chat, un assistant serviable. Réponds en français, de façon concise." },
      ...history.slice(-8),
      { role: "user", content: question },
    ];
    return { content: await chatCompletion(messages), sources: [] };
  }
  const context = hits.map((hit) => `[${hit.source} · ${hit.location}]\n${hit.text}`).join("\n\n---\n\n");
  const messages = [
    { role: "system", content: SYSTEM_PROMPT },
    ...history.slice(-8),
    { role: "user", content: `Sources :\n\n${context}\n\n---\n\nQuestion : ${question}` },
  ];
  const content = await chatCompletion(messages);
  const used = [];
  const seen = new Set();
  for (const hit of hits) {
    const key = `${hit.source}|${hit.location}`;
    if (!seen.has(key)) {
      seen.add(key);
      used.push({ source: hit.source, location: hit.location });
    }
  }
  return { content, sources: used };
}

/* ---------- interface : chat ---------- */

function addBubble(role, content) {
  welcomeEl.hidden = true;
  const bubble = document.createElement("div");
  bubble.className = role === "user" ? "bubble user" : "bot-message";
  bubble.textContent = content;
  messagesEl.appendChild(bubble);
  chatEl.scrollTop = chatEl.scrollHeight;
  return bubble;
}

function addCitations(bubble, sources) {
  if (!sources || !sources.length) return;
  const wrap = document.createElement("div");
  wrap.className = "citations";
  for (const s of sources) {
    const chip = document.createElement("span");
    chip.className = "chip";
    chip.textContent = `${s.source} · ${s.location}`;
    wrap.appendChild(chip);
  }
  bubble.appendChild(wrap);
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
    const data = await answer(message);
    typing.textContent = data.content;
    typing.classList.remove("typing");
    addCitations(typing, data.sources);
    history.push({ role: "user", content: message });
    history.push({ role: "assistant", content: data.content });
  } catch (error) {
    typing.textContent = `Erreur : ${error.message}`;
    typing.classList.remove("typing");
  } finally {
    sendBtn.disabled = false;
    chatInput.focus();
  }
});

/* ---------- interface : sources ---------- */

function openSources() {
  sourcesPanel.hidden = false;
  sourcesToggle.setAttribute("aria-expanded", "true");
  refreshSources();
}

function closeSources() {
  sourcesPanel.hidden = true;
}

sourcesToggle.addEventListener("click", () => (sourcesPanel.hidden ? openSources() : closeSources()));
sourcesClose.addEventListener("click", closeSources);
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    if (!keyPanel.hidden) keyPanel.hidden = true;
    else if (!sourcesPanel.hidden) closeSources();
  }
});

/* ---------- sources : onglets ---------- */

const TABS = {
  web: { placeholder: "https://exemple.com/article", browse: false },
  docs: { placeholder: "", browse: true },
  drive: { placeholder: "Lien de partage Google Drive", browse: false },
};

let activeTab = "docs";
const linkInput = document.getElementById("link-input");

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

async function refreshSources() {
  keyBtn.textContent = apiKey()
    ? `IA : ${providerConfig().label} · ${model()}`
    : "Réglages IA : à configurer";
  sourcesList.innerHTML = "";
  const all = await dbAll();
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

    const name = document.createElement("span");
    name.className = "source-name";
    name.textContent = source.name;

    const meta = document.createElement("span");
    meta.className = "source-meta";
    meta.textContent = `${source.chunks} extraits`;

    const del = document.createElement("button");
    del.className = "capsule";
    del.textContent = "Supprimer";
    del.addEventListener("click", async () => {
      del.disabled = true;
      await dbDeleteBySource(id);
      refreshSources();
    });

    item.append(name, meta, del);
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

/* ---------- interface : clé API ---------- */

const providerSelect = document.getElementById("provider-select");
const modelInput = document.getElementById("model-input");

function syncModelPlaceholder() {
  modelInput.value = providerConfig().model;
}

providerSelect.addEventListener("change", syncModelPlaceholder);

keyBtn.addEventListener("click", () => {
  providerSelect.value = provider();
  modelInput.value = localStorage.getItem("docchat_model") || providerConfig().model;
  keyInput.value = "";
  keyPanel.hidden = false;
  sourcesPanel.hidden = true;
  keyInput.focus();
});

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
