"""Extraction de texte depuis PDF, Word, Excel, PowerPoint et fichiers texte."""

from pathlib import Path

from openpyxl import load_workbook
from pypdf import PdfReader
from pptx import Presentation
from docx import Document

MAX_CHARS = 1_000


class Section:
    def __init__(self, location: str, text: str):
        self.location = location
        self.text = text


def _sections_pdf(path: Path):
    reader = PdfReader(str(path))
    for i, page in enumerate(reader.pages, start=1):
        text = page.extract_text() or ""
        if text.strip():
            yield Section(f"page {i}", text)


def _sections_docx(path: Path):
    doc = Document(str(path))
    for i, para in enumerate(doc.paragraphs, start=1):
        if para.text.strip():
            yield Section(f"paragraphe {i}", para.text)


def _sections_xlsx(path: Path):
    wb = load_workbook(str(path), read_only=True, data_only=True)
    for sheet in wb.sheetnames:
        ws = wb[sheet]
        for i, row in enumerate(ws.iter_rows(values_only=True), start=1):
            cells = [str(c) for c in row if c is not None]
            if cells:
                yield Section(f"feuille « {sheet} », ligne {i}", " | ".join(cells))


def _sections_pptx(path: Path):
    prs = Presentation(str(path))
    for i, slide in enumerate(prs.slides, start=1):
        parts = []
        for shape in slide.shapes:
            if shape.has_text_frame:
                for para in shape.text_frame.paragraphs:
                    line = "".join(run.text for run in para.runs).strip()
                    if line:
                        parts.append(line)
        if parts:
            yield Section(f"diapositive {i}", "\n".join(parts))


def _sections_text(path: Path):
    text = path.read_text(encoding="utf-8", errors="replace")
    for i, block in enumerate(text.split("\n\n"), start=1):
        if block.strip():
            yield Section(f"bloc {i}", block)


PARSERS = {
    ".pdf": _sections_pdf,
    ".docx": _sections_docx,
    ".xlsx": _sections_xlsx,
    ".pptx": _sections_pptx,
    ".txt": _sections_text,
    ".md": _sections_text,
    ".csv": _sections_text,
    ".log": _sections_text,
}


def supported(filename: str) -> bool:
    return Path(filename).suffix.lower() in PARSERS


def extract_sections(path: Path):
    parser = PARSERS[path.suffix.lower()]
    yield from parser(path)


def chunk_sections(sections, chunk_size: int = MAX_CHARS):
    """Découpe chaque section en morceaux d'environ chunk_size caractères."""
    for section in sections:
        text = " ".join(section.text.split())
        if len(text) <= chunk_size:
            yield section.location, text
            continue
        words = text.split(" ")
        current, size = [], 0
        for word in words:
            current.append(word)
            size += len(word) + 1
            if size >= chunk_size:
                yield section.location, " ".join(current)
                current, size = [], 0
        if current:
            yield section.location, " ".join(current)
