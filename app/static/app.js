/* Doc Chat — logique de l'interface */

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

const history = [];

/* ---------- chat ---------- */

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
  if (!sources || sources.length === 0) return;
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
    const response = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message, history }),
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.detail || "Erreur du serveur.");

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

/* ---------- panneau sources ---------- */

function openSources() {
  sourcesPanel.hidden = false;
  sourcesToggle.setAttribute("aria-expanded", "true");
  refreshSources();
}

function closeSources() {
  sourcesPanel.hidden = true;
  sourcesToggle.setAttribute("aria-expanded", "false");
}

sourcesToggle.addEventListener("click", () =>
  sourcesPanel.hidden ? openSources() : closeSources()
);
sourcesClose.addEventListener("click", closeSources);

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && !sourcesPanel.hidden) closeSources();
});

async function refreshSources() {
  sourcesList.innerHTML = "";
  try {
    const response = await fetch("/api/sources");
    const sources = await response.json();
    if (sources.length === 0) {
      const empty = document.createElement("li");
      empty.className = "empty";
      empty.textContent = "Aucune source pour le moment.";
      sourcesList.appendChild(empty);
      return;
    }
    for (const source of sources) {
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
        await fetch(`/api/sources/${source.id}`, { method: "DELETE" });
        refreshSources();
      });

      item.append(name, meta, del);
      sourcesList.appendChild(item);
    }
  } catch {
    const empty = document.createElement("li");
    empty.className = "empty";
    empty.textContent = "Impossible de charger les sources.";
    sourcesList.appendChild(empty);
  }
}

addBtn.addEventListener("click", () => fileInput.click());

fileInput.addEventListener("change", async () => {
  const file = fileInput.files[0];
  if (!file) return;

  addBtn.disabled = true;
  addBtn.textContent = "Import en cours…";

  try {
    const body = new FormData();
    body.append("file", file);
    const response = await fetch("/api/sources", { method: "POST", body });
    const data = await response.json();
    if (!response.ok) throw new Error(data.detail || "Import impossible.");
  } catch (error) {
    alert(`Erreur : ${error.message}`);
  } finally {
    fileInput.value = "";
    addBtn.disabled = false;
    addBtn.textContent = "+ Ajouter une source";
    refreshSources();
  }
});
