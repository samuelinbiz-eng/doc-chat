# Doc Chat

Chatbot minimaliste propulsé par RAG : posez des questions sur vos documents
(PDF, Word, Excel, PowerPoint, texte, Markdown, CSV) et obtenez des réponses
avec citations.

## Interface

- Thème **light**, épuré, sans bordures
- Boutons en forme de **capsules**
- Bouton **Sources** à côté du nom de la discussion : afficher, ajouter et
  supprimer les documents indexés
- Chaque réponse cite ses sources (fichier · page / feuille / diapositive)

## Lancement

```bash
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env        # puis ajoutez votre clé MISTRAL_API_KEY
uvicorn app.main:app --reload
```

L'application est disponible sur http://localhost:8000

## Architecture

| Composant | Rôle |
|---|---|
| `app/main.py` | API FastAPI (upload, sources, chat) |
| `app/parsers.py` | Extraction PDF / Word / Excel / PowerPoint / texte + découpage |
| `app/rag.py` | Embeddings Mistral, index vectoriel ChromaDB, génération avec citations |
| `app/static/` | Interface (HTML / CSS / JS sans dépendance) |

## API

| Méthode | Route | Description |
|---|---|---|
| `GET` | `/api/sources` | Liste des sources indexées |
| `POST` | `/api/sources` | Ajout d'un document (multipart) |
| `DELETE` | `/api/sources/{id}` | Suppression d'une source |
| `POST` | `/api/chat` | Question → réponse + citations |
