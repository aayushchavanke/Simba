# Simba (Genesis Symbiosis)

An **Industrial Symbiosis & Circular Feedstock Exchange** that matches industrial waste/by-product **sellers** with **buyers** who can reuse those streams as raw materials.

It combines ontology-backed material taxonomy (EWC/EWS), automated document parsing for waste manifests/assays, multi-criteria matching (MCDA/TOPSIS), an interactive knowledge graph, and separate authenticated Buyer and Seller portals.

---

## Features

- **Buyer & Seller Portals** — Local SQLite-backed authentication with role-based access control (sellers manage streams and review/advance bids; buyers search matches and submit bids).
- **Document & Manifest Ingestion** — Upload CSV, XLSX, DOCX, PDF, or TXT waste manifests and safety data sheets to extract material properties (quantity, moisture %, pH, classification, location).
- **Ontology Mapping** — Maps industrial streams against an RDF/Turtle ontology (`backend/ontology/ews_ontology.ttl`) using `rdflib`.
- **Multi-Criteria Matching & Synergy Cards** — Scores and ranks potential buyer–seller matches with the MCDA engine (`backend/mcda_engine.py`).
- **Interactive Knowledge Graph & Map** — Visualize material flows, cross-industry translations, and facility locations with an interactive graph canvas and Leaflet map.
- **Material Transfer Agreements (MTA)** — Manage active deals, bid histories, and transfer agreements between matched parties.
- **MCP Server** — Exposes symbiosis tools via `backend/mcp_server.py` (configured in `.agents/mcp_config.json`).

---

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Backend** | FastAPI, Uvicorn, Pydantic, SQLite, Neo4j, RDFLib, PyPDF |
| **Frontend** | Next.js 14 (App Router), React 18, TypeScript, Tailwind CSS, Zustand, Leaflet, Lucide |
| **Infrastructure** | Docker Compose (`neo4j:5.18.0-community`, `backend`, `frontend`) |

---

## Project Structure

```text
.
├── backend/
│   ├── main.py                 # FastAPI app & auth middleware
│   ├── db.py                   # SQLite database layer
│   ├── graph_engine.py         # Industrial knowledge graph engine
│   ├── mcda_engine.py          # Multi-criteria matching engine
│   ├── ews_ontology.py         # EWS/EWC ontology loader & mapper
│   ├── document_parser.py      # Manifest/SDS parser
│   ├── mcp_server.py           # MCP server for symbiosis tools
│   ├── models.py               # Pydantic schemas
│   ├── ontology/
│   │   └── ews_ontology.ttl    # RDF/Turtle ontology
│   ├── requirements.txt
│   └── Dockerfile
├── frontend/
│   ├── src/
│   │   ├── app/                # Next.js App Router pages & styles
│   │   ├── components/         # Feeds, modals, graph canvas, map, portals
│   │   ├── store/              # Zustand state store
│   │   └── types/              # TypeScript interfaces
│   ├── package.json
│   └── Dockerfile
├── test_samples/               # Sample buyer/seller CSVs and manifests
│   ├── buyers_test/
│   ├── seller_test/
│   ├── manifests/
│   └── README.md
└── docker-compose.yml
```

---

## Getting Started

### Option 1: Docker Compose

```bash
docker compose up --build
```

Services will be available at:
- **Frontend:** `http://localhost:3000`
- **Backend API:** `http://localhost:8000`
- **API Docs (Swagger):** `http://localhost:8000/docs`
- **Neo4j Browser:** `http://localhost:7474` (Bolt: `bolt://localhost:7687`)

> **Note:** `docker-compose.yml` uses a default local Neo4j password (`GenesisSymbiosis2026!`). Change it via environment variables before deploying outside local development.

### Option 2: Run Locally

#### Backend

```bash
cd backend
python -m venv .venv
.venv\Scripts\activate      # Windows
# source .venv/bin/activate # macOS/Linux
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

#### Frontend

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:3000` in your browser.

---

## Testing with Sample Data

Sample waste manifests, assays, and safety data sheets (CSV, XLSX, DOCX, TXT) are provided in [`test_samples/`](./test_samples/README.md). You can upload files from `test_samples/manifests/` in the UI to test extraction and matching.

To run the ontology tests:

```bash
cd backend
python -m unittest test_ews_ontology.py
```

---

## License

No license specified.
