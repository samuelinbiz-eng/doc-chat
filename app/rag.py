"""Moteur RAG : indexation vectorielle et génération de réponses avec citations."""

import os
import uuid
from pathlib import Path

import chromadb
from mistralai import Mistral

from .parsers import chunk_sections, extract_sections

CHROMA_DIR = Path(__file__).resolve().parent.parent / "data" / "chroma"
EMBED_MODEL = "mistral-embed"
CHAT_MODEL = "mistral-small-latest"
TOP_K = 5

_client = chromadb.PersistentClient(path=str(CHROMA_DIR))
_collection = _client.get_or_create_collection("sources", metadata={"hnsw:space": "cosine"})

_mistral = None


def mistral():
    global _mistral
    if _mistral is None:
        _mistral = Mistral(api_key=os.environ["MISTRAL_API_KEY"])
    return _mistral


def _embed(texts: list[str]):
    response = mistral().embeddings.create(model=EMBED_MODEL, inputs=texts)
    return [item.embedding for item in response.data]


def add_source(filename: str, tmp_path: Path) -> dict:
    source_id = uuid.uuid4().hex
    chunks = list(chunk_sections(extract_sections(tmp_path)))
    if not chunks:
        raise ValueError("Aucun texte extractible dans ce fichier.")

    ids, documents, metadatas = [], [], []
    for index, (location, text) in enumerate(chunks):
        ids.append(f"{source_id}:{index}")
        documents.append(text)
        metadatas.append({"source_id": source_id, "source": filename, "location": location})

    for start in range(0, len(documents), 64):
        batch = slice(start, start + 64)
        _collection.add(ids=ids[batch], documents=documents[batch], metadatas=metadatas[batch], embeddings=_embed(documents[batch]))

    return {"id": source_id, "name": filename, "chunks": len(chunks)}


def list_sources() -> list[dict]:
    if _collection.count() == 0:
        return []
    metadatas = _collection.get(include=["metadatas"])["metadatas"]
    sources = {}
    for meta in metadatas:
        entry = sources.setdefault(meta["source_id"], {"id": meta["source_id"], "name": meta["source"], "chunks": 0})
        entry["chunks"] += 1
    return sorted(sources.values(), key=lambda s: s["name"].lower())


def delete_source(source_id: str):
    _collection.delete(where={"source_id": source_id})


def retrieve(question: str, k: int = TOP_K) -> list[dict]:
    if _collection.count() == 0:
        return []
    embedding = _embed([question])[0]
    result = _collection.query(query_embeddings=[embedding], n_results=min(k, _collection.count()))
    hits = []
    for i, doc in enumerate(result["documents"][0]):
        meta = result["metadatas"][0][i]
        hits.append({**meta, "text": doc, "distance": result["distances"][0][i]})
    return hits


SYSTEM_PROMPT = """Tu es Doc Chat, un assistant qui répond uniquement à partir des sources fournies.
Cite chaque information au format [source · emplacement], par exemple [rapport.pdf · page 3].
Si la réponse ne se trouve pas dans les sources, dis-le clairement.
Réponds en français, de façon concise."""


def answer(question: str, history: list[dict]) -> dict:
    hits = retrieve(question)
    if not hits:
        return {"content": "Aucune source n'est indexée. Ajoutez des documents via le bouton Sources.", "sources": []}

    context = "\n\n---\n\n".join(
        f"[{hit['source']} · {hit['location']}]\n{hit['text']}" for hit in hits
    )
    messages = [{"role": "system", "content": SYSTEM_PROMPT}]
    messages += [
        {"role": m["role"], "content": m["content"]}
        for m in history[-8:]
        if m["role"] in ("user", "assistant")
    ]
    messages.append({
        "role": "user",
        "content": f"Sources :\n\n{context}\n\n---\n\nQuestion : {question}",
    })

    response = mistral().chat.complete(model=CHAT_MODEL, messages=messages)
    used = []
    seen = set()
    for hit in hits:
        key = (hit["source"], hit["location"])
        if key not in seen:
            seen.add(key)
            used.append({"source": hit["source"], "location": hit["location"]})
    return {"content": response.choices[0].message.content, "sources": used}
