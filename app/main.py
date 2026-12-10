"""Doc Chat — API du chatbot RAG sur documents."""

import os
import tempfile
from pathlib import Path

from fastapi import FastAPI, HTTPException, UploadFile
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel

from . import rag
from .parsers import supported

app = FastAPI(title="Doc Chat")
STATIC_DIR = Path(__file__).resolve().parent / "static"
app.mount("/static", StaticFiles(directory=STATIC_DIR), name="static")


@app.get("/")
def index():
    return FileResponse(STATIC_DIR / "index.html")


@app.get("/api/health")
def health():
    return {"status": "ok"}


@app.get("/api/sources")
def get_sources():
    return rag.list_sources()


def require_api_key():
    if not os.environ.get("MISTRAL_API_KEY"):
        raise HTTPException(503, "MISTRAL_API_KEY n'est pas définie. Copiez .env.example en .env et ajoutez votre clé.")


@app.post("/api/sources")
async def upload(file: UploadFile):
    if not supported(file.filename or ""):
        raise HTTPException(400, "Format non supporté. Formats : PDF, Word, Excel, PowerPoint, texte, Markdown, CSV.")
    require_api_key()

    suffix = Path(file.filename).suffix
    with tempfile.NamedTemporaryFile(delete=False, suffix=suffix) as tmp:
        tmp.write(await file.read())
        tmp_path = Path(tmp.name)

    try:
        return rag.add_source(file.filename, tmp_path)
    except ValueError as exc:
        raise HTTPException(400, str(exc))
    finally:
        tmp_path.unlink(missing_ok=True)


@app.delete("/api/sources/{source_id}")
def remove_source(source_id: str):
    rag.delete_source(source_id)
    return {"ok": True}


class ChatRequest(BaseModel):
    message: str
    history: list[dict] = []


@app.post("/api/chat")
def chat(request: ChatRequest):
    require_api_key()
    if not request.message.strip():
        raise HTTPException(400, "Message vide.")
    return rag.answer(request.message.strip(), request.history)
