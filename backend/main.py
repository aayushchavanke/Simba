import sys
import os
import uuid
import glob
import hashlib
import secrets
from datetime import datetime, timezone, timedelta
from typing import Dict, List, Optional, Any

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from fastapi import FastAPI, HTTPException, UploadFile, File, Form, status, Body, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from models import (
    MaterialStreamCreate,
    MaterialStream,
    KnowledgeGraphData,
    MatchResult,
    ProposalRequest,
    ProposalOrder,
    CrossIndustryTranslation,
    ExtractionReviewResult,
    OntologyIngestionResult,
    SynergyCard,
    MaterialTransferAgreementModalData,
    LocalLoginRequest
)
from graph_engine import IndustrialKnowledgeGraphEngine
from document_parser import DocumentScraperNLP
import db

app = FastAPI(
    title="Genesis Symbiosis - Industrial Symbiosis & Circular Feedstock Exchange",
    description="Local SQLite marketplace with separate authenticated Buyer and Seller portals.",
    version="3.1.0"
)

# Enable CORS for Next.js frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.middleware("http")
async def require_local_auth(request: Request, call_next):
    path = request.url.path
    public_paths = {"/api/health", "/api/auth/login"}
    if not path.startswith("/api/") or path in public_paths or request.method == "OPTIONS":
        return await call_next(request)

    auth_header = request.headers.get("authorization", "")
    scheme, _, token = auth_header.partition(" ")
    if scheme.lower() != "bearer" or not token:
        return JSONResponse(status_code=401, content={"detail": "Sign in to access the local marketplace."})

    token_hash = hashlib.sha256(token.encode("utf-8")).hexdigest()
    user = db.get_local_user_for_session(token_hash)
    if not user:
        return JSONResponse(status_code=401, content={"detail": "Session expired. Sign in again."})
    request.state.local_user = user

    if path == "/api/proposals/send" and user["role"] != "buyer":
        return JSONResponse(status_code=403, content={"detail": "Only Buyer accounts can submit bids."})
    if path.startswith("/api/proposals/") and path.endswith("/status") and user["role"] != "seller":
        return JSONResponse(status_code=403, content={"detail": "Only Seller accounts can accept or advance bids."})
    if path == "/api/reset-streams" and user["role"] != "seller":
        return JSONResponse(status_code=403, content={"detail": "Only Seller accounts can reset local demo data."})

    return await call_next(request)

MANIFESTS_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "test_samples", "seller_test"))

@app.get("/")
def root():
    sellers = db.get_streams_by_role("seller")
    buyers = db.get_streams_by_role("buyer")
    deals = db.get_all_proposals()
    return {
        "platform": "Simba Industrial Symbiosis",
        "database": "SQLite Local Persistent Database (symbiosis.db)",
        "status": "online",
        "version": "3.1.0",
        "registered_sellers_count": len(sellers),
        "registered_buyers_count": len(buyers),
        "active_deals_count": len(deals)
    }

@app.get("/api/health")
def health():
    return {
        "status": "healthy",
        "database": "sqlite3 (symbiosis.db)",
        "graph_engine": "active",
        "neo4j_ontology": "online",
        "nlp_document_parser": "ready (DOCX, PDF, CSV, XLSX, TXT)"
    }

@app.post("/api/auth/login")
def local_login(payload: LocalLoginRequest):
    user = db.authenticate_local_user(payload.email, payload.password)
    if not user:
        raise HTTPException(status_code=401, detail="Email or password is incorrect.")
    if payload.role and payload.role != user["role"]:
        raise HTTPException(status_code=403, detail=f"This account belongs to the {user['role']} portal.")
    token = secrets.token_urlsafe(32)
    token_hash = hashlib.sha256(token.encode("utf-8")).hexdigest()
    expires_at = (datetime.now(timezone.utc) + timedelta(hours=12)).isoformat()
    db.create_local_auth_session(user["id"], token_hash, expires_at)
    return {"access_token": token, "token_type": "bearer", "expires_at": expires_at, "user": user}

@app.get("/api/auth/me")
def current_local_user(request: Request):
    return request.state.local_user

@app.post("/api/auth/logout")
def local_logout(request: Request):
    token = request.headers.get("authorization", "").partition(" ")[2]
    db.revoke_local_auth_session(hashlib.sha256(token.encode("utf-8")).hexdigest())
    return {"status": "signed_out"}

# ==============================================================================
# Sample Files Management
# ==============================================================================

@app.get("/api/sample-files")
def list_sample_manifests():
    if not os.path.exists(MANIFESTS_DIR):
        return []
    
    files = []
    for filepath in glob.glob(os.path.join(MANIFESTS_DIR, "*")):
        if os.path.isfile(filepath):
            filename = os.path.basename(filepath)
            ext = filename.split('.')[-1].upper()
            if ext not in {"DOC", "DOCX", "PDF", "CSV", "XLS", "XLSX", "TXT"}:
                continue
            size_kb = round(os.path.getsize(filepath) / 1024, 1)
            
            category = "Word Document (DOCX)" if ext == "DOCX" else \
                       "Data Sheet (XLSX)" if ext == "XLSX" else \
                       "Production Log (CSV)" if ext == "CSV" else \
                       "Safety Data Sheet (PDF)" if ext == "PDF" else "Manifest Text (TXT)"
                       
            files.append({
                "filename": filename,
                "format": ext,
                "category": category,
                "size_kb": size_kb
            })
    return files

@app.post("/api/sample-files/preview", response_model=ExtractionReviewResult)
def load_and_preview_sample(request: Request, payload: dict = Body(...)):
    filename = payload.get("filename")
    role = payload.get("role", "seller")
    if role != request.state.local_user["role"]:
        raise HTTPException(status_code=403, detail="Upload role must match the signed-in account.")
    if not filename:
        raise HTTPException(status_code=400, detail="Filename required")
        
    filepath = os.path.join(MANIFESTS_DIR, filename)
    if not os.path.exists(filepath):
        raise HTTPException(status_code=404, detail=f"File '{filename}' not found in sample directory")
        
    with open(filepath, "rb") as f:
        content = f.read()
        
    extracted = DocumentScraperNLP.parse_file(filename, content, role=role)
    return ExtractionReviewResult(**extracted)

# ==============================================================================
# Step 1 & 2: Document Ingestion & Extraction Review
# ==============================================================================

@app.post("/api/extract-preview", response_model=ExtractionReviewResult)
async def extract_preview_document(
    request: Request,
    file: UploadFile = File(...),
    role: str = Form("seller"),
):
    if role != request.state.local_user["role"]:
        raise HTTPException(status_code=403, detail="Upload role must match the signed-in account.")
    try:
        content = await file.read()
        filename = file.filename or "manifest.docx"
        extracted = DocumentScraperNLP.parse_file(filename, content, role=role)
        return ExtractionReviewResult(**extracted)
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=f"Failed to parse document: {str(e)}"
        )

# ==============================================================================
# Step 3, 4 & 5: Ingest into SQLite & EWS Graph, Run TOPSIS MCDA
# ==============================================================================

@app.post("/api/confirm-ingestion")
def confirm_and_ingest_stream(request: Request, payload: dict = Body(...)):
    role = payload.get("role", "seller")
    if role != request.state.local_user["role"]:
        raise HTTPException(status_code=403, detail="Stream role must match the signed-in account.")
    material_name = payload.get("material_name", "Industrial Stream")
    facility_name = payload.get("facility_name", "Industrial Facility")
    industry_sector = payload.get("industry_sector", "Manufacturing")
    quantity_tons = float(payload.get("quantity_tons", 200.0))
    location = payload.get("location", "Industrial Belt")
    street_address = payload.get("street_address") or location
    ph_level = float(payload.get("ph_level", 7.0))
    moisture_percent = float(payload.get("moisture_percent", 20.0))
    physical_state = payload.get("physical_state", "Solid / Particulate")

    res_id = f"{role}-{uuid.uuid4().hex[:8]}"
    resolved = IndustrialKnowledgeGraphEngine.resolve_stream_ewc_and_aliases(material_name)
    ewc_code = payload.get("ewc_code") or resolved["ewc_code"]
    ewc_description = payload.get("ewc_description") or resolved["ewc_description"]
    price_floor = db.get_regulatory_base_price(ewc_code)

    new_stream = MaterialStream(
        id=res_id,
        role=role,
        material_name=material_name,
        facility_name=facility_name,
        industry_sector=industry_sector,
        quantity_tons=quantity_tons,
        location=location,
        ph_level=ph_level,
        moisture_percent=moisture_percent,
        physical_state=physical_state,
        ewc_code=ewc_code,
        ewc_description=ewc_description,
        chemical_constituents=resolved["chemical_constituents"],
        cross_industry_aliases=resolved["cross_industry_aliases"],
        base_price_inr_per_ton=float(price_floor["base_price_inr_per_ton"]) if price_floor else 0.0,
        street_address=street_address,
        lat=payload.get("lat", (payload.get("geolocation") or {}).get("lat")),
        lng=payload.get("lng", (payload.get("geolocation") or {}).get("lng")),
        created_at=datetime.now(timezone.utc).isoformat()
    )

    # Persist to local SQLite Database
    db.insert_stream(new_stream.model_dump())

    # Generate RDF Triples & Neo4j Cypher (Step 3)
    graph_res = IndustrialKnowledgeGraphEngine.generate_rdf_and_cypher(new_stream)

    # Query counterparties from SQLite for bilateral matching (Step 4 & 5)
    counterparties = db.get_streams_by_role("buyer" if role == "seller" else "seller")
    synergy_cards = IndustrialKnowledgeGraphEngine.evaluate_topsis_matches(new_stream, counterparties)

    return {
        "stream": new_stream,
        "rdf_triples": graph_res["rdf_triples"],
        "neo4j_cypher": graph_res["neo4j_cypher"],
        "graph_node_id": graph_res["graph_node_id"],
        "synergy_cards": synergy_cards,
        "ews_standard": {
            "code": new_stream.ewc_code,
            "description": new_stream.ewc_description,
            "cross_aliases": new_stream.cross_industry_aliases
        }
    }

@app.get("/api/synergy-cards/{stream_id}")
def get_stream_synergy_cards(stream_id: str):
    stream_data = db.get_stream_by_id(stream_id)
    if not stream_data:
        raise HTTPException(status_code=404, detail="Stream not found")
        
    stream = MaterialStream(**stream_data)
    counterparties = db.get_streams_by_role("buyer" if stream.role == "seller" else "seller")
    cards = IndustrialKnowledgeGraphEngine.evaluate_topsis_matches(stream, counterparties)
    return cards

# ==============================================================================
# Step 5: Material Transfer Agreement (MTA) & Bilateral Exchange Execution
# ==============================================================================

@app.post("/api/mta/generate", response_model=MaterialTransferAgreementModalData)
def generate_mta_contract(payload: dict = Body(...)):
    stream_id = payload.get("stream_id")
    
    stream_data = db.get_stream_by_id(stream_id)
    if not stream_data:
        raise HTTPException(status_code=404, detail="Active stream not found")
        
    stream = MaterialStream(**stream_data)
    mta_ref = f"SIMBA-MTA-2026-{uuid.uuid4().hex[:6].upper()}"
    dist = float(payload.get("distance_km", 45.0))
    freight = float(payload.get("freight_cost_inr", stream.quantity_tons * dist * 16.0))
    co2_saved = float(payload.get("co2_avoided_tons", stream.quantity_tons * 1.5))
    savings = float(payload.get("net_savings_inr", stream.quantity_tons * 6500.0))
    partner_name = payload.get("partner_anonymized_id", "Off-Taker Facility #OT-910")
    
    mta_data = MaterialTransferAgreementModalData(
        agreement_reference=mta_ref,
        generator_name=stream.facility_name,
        generator_anonymized_id=f"GEN-{stream.id[:6].upper()}",
        generator_material=stream.material_name,
        off_taker_name=payload.get("partner_real_name", partner_name),
        off_taker_anonymized_id=partner_name,
        off_taker_application=payload.get("partner_application", "Secondary Raw Material Substitution"),
        ewc_code=stream.ewc_code,
        allocated_quantity_tons=stream.quantity_tons,
        transport_distance_km=dist,
        certified_co2_reduction_tco2e=co2_saved,
        economic_value_inr=savings,
        freight_cost_inr=freight,
        quality_tolerances={
            "max_moisture_percentage": f"{stream.moisture_percent + 2.0}%",
            "ph_range": f"{stream.ph_level - 0.5:.1f} - {stream.ph_level + 0.5:.1f}",
            "physical_state": stream.physical_state or "Solid / Particulate"
        },
        legal_clauses=[
            "1. Secondary Raw Material Title Transfer pursuant to Circular Economy Guidelines.",
            "2. Environmental Custody & Scope 3 Carbon Credit Allocation to Off-Taker.",
            "3. OSRM Road Freight Transport & Chain-of-Custody Digital Waybill Validation.",
            "4. Mutual Indemnification for Verified Chemical Assay Specifications."
        ],
        sign_off_status="Pending Bilateral Digital Signature"
    )
    return mta_data

# ==============================================================================
# Streams, Requests & Deals Persistent Endpoints
# ==============================================================================

@app.get("/api/seller/streams", response_model=List[MaterialStream])
def list_seller_streams():
    rows = db.get_streams_by_role("seller")
    return [MaterialStream(**r) for r in rows]

@app.get("/api/buyer/requests", response_model=List[MaterialStream])
def list_buyer_requests():
    rows = db.get_streams_by_role("buyer")
    return [MaterialStream(**r) for r in rows]

@app.post("/api/reset-streams")
def reset_all_streams():
    db.clear_database()
    db.seed_default_seller_stream()
    db.ensure_demo_factory_locations()
    return {"status": "reset", "message": "Default seller demo listings restored; buyer requests and deals cleared."}

@app.get("/api/matches", response_model=List[MatchResult])
def get_semantic_matches():
    sellers = db.get_streams_by_role("seller")
    buyers = db.get_streams_by_role("buyer")
    return IndustrialKnowledgeGraphEngine.compute_cross_industry_matches(sellers, buyers)

@app.get("/api/regulatory-price-floors")
def list_regulatory_price_floors():
    return db.get_all_regulatory_base_prices()

@app.get("/api/matches/buyer/{buyer_stream_id}", response_model=List[MatchResult])
def get_matches_for_buyer_request(buyer_stream_id: str):
    buyer = db.get_stream_by_id(buyer_stream_id)
    if not buyer or buyer["role"] != "buyer":
        raise HTTPException(status_code=404, detail="Buyer request not found")
    return IndustrialKnowledgeGraphEngine.compute_cross_industry_matches(
        db.get_streams_by_role("seller"), [buyer]
    )

@app.get("/api/graph", response_model=KnowledgeGraphData)
def get_knowledge_graph():
    return IndustrialKnowledgeGraphEngine.get_full_graph_topology()

@app.get("/api/translate", response_model=CrossIndustryTranslation)
def translate_terminology(term: str):
    translation = IndustrialKnowledgeGraphEngine.translate_term(term)
    if not translation:
        raise HTTPException(status_code=404, detail=f"No graph mapping found for term: {term}")
    return translation

@app.get("/api/proposals", response_model=List[ProposalOrder])
def list_proposals():
    rows = db.get_all_proposals()
    return [ProposalOrder(**r) for r in rows]

@app.post("/api/proposals/send", response_model=ProposalOrder, status_code=status.HTTP_201_CREATED)
def send_exchange_proposal(payload: ProposalRequest):
    seller = db.get_stream_by_id(payload.seller_stream_id)
    buyer = db.get_stream_by_id(payload.buyer_stream_id)
    if not seller or seller["role"] != "seller":
        raise HTTPException(status_code=404, detail="Seller stream not found")
    if not buyer or buyer["role"] != "buyer":
        raise HTTPException(status_code=404, detail="Buyer request not found")
    matches = IndustrialKnowledgeGraphEngine.compute_cross_industry_matches([seller], [buyer])
    match = next((candidate for candidate in matches if candidate.id == payload.match_id), None)
    if not match:
        raise HTTPException(status_code=400, detail="These streams do not have an active material match")

    floor_row = db.get_regulatory_base_price(seller["ewc_code"])
    if not floor_row:
        raise HTTPException(
            status_code=409,
            detail=f"No regulatory base price is configured for EWC {seller['ewc_code']}",
        )
    base_price = float(floor_row["base_price_inr_per_ton"])
    if payload.bid_price_inr_per_ton <= base_price:
        raise HTTPException(
            status_code=422,
            detail=f"Bid must be greater than the regulatory base price of ₹{base_price:,.2f} per ton",
        )

    quantity = min(payload.quantity_tons, float(seller["quantity_tons"]), float(buyer["quantity_tons"]))
    order_id = f"DEAL-{uuid.uuid4().hex[:6].upper()}"
    proposal = ProposalOrder(
        order_id=order_id,
        match_id=match.id,
        seller_stream_id=seller["id"],
        buyer_stream_id=buyer["id"],
        agreement_ref=f"SIMBA-MTA-{uuid.uuid4().hex[:6].upper()}",
        seller_name=seller["facility_name"],
        buyer_name=buyer["facility_name"],
        material_name=seller["material_name"],
        buyer_industry_term=buyer["material_name"],
        quantity_tons=quantity,
        deal_value_inr=round(payload.bid_price_inr_per_ton * quantity, 2),
        base_price_inr_per_ton=base_price,
        bid_price_inr_per_ton=payload.bid_price_inr_per_ton,
        co2_saved_tons=match.co2_abated_tons,
        status="Proposal Sent",
        tracking_number=f"TRK-WAYBILL-{uuid.uuid4().hex[:8].upper()}",
        created_at=datetime.now(timezone.utc).isoformat()
    )
    db.insert_or_update_proposal(proposal.model_dump())
    return proposal

@app.patch("/api/proposals/{order_id}/status", response_model=ProposalOrder)
def update_proposal_status(order_id: str, payload: dict = Body(...)):
    new_status = payload.get("status")
    if not new_status:
        raise HTTPException(status_code=400, detail="New status required")
    if new_status == "Contract Signed":
        updated = db.accept_proposal(order_id)
    else:
        if new_status == "Declined":
            current = db.get_proposal(order_id)
            if not current:
                raise HTTPException(status_code=404, detail="Order not found")
            if current["status"] != "Proposal Sent":
                raise HTTPException(status_code=409, detail="Only pending bids can be declined")
        elif new_status not in {"Carrier Dispatched", "In Transit", "Delivered & Certified"}:
            raise HTTPException(status_code=400, detail="Unsupported proposal status")
        updated = db.update_proposal_status(order_id, new_status)
    if not updated:
        raise HTTPException(status_code=404, detail="Pending bid not found")
    return ProposalOrder(**updated)

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
