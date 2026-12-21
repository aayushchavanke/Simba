import sqlite3
import json
import os
import hashlib
import hmac
import secrets
from datetime import datetime, timezone
from typing import Dict, List, Optional, Any

DB_PATH = os.path.join(os.path.dirname(os.path.abspath(__file__)), "symbiosis.db")
DEMO_REGULATORY_FLOORS = {
    "02 01 03": 3500.0,
    "10 01 02": 1200.0,
    "02 07 04": 2800.0,
    "06 09 04": 1600.0,
    "10 02 02": 3000.0,
}
PASSWORD_HASH_ROUNDS = 180_000
DEMO_ACCOUNTS = [
    {"email": "seller@simba.local", "password": "SellerDemo2026!", "display_name": "Satara Materials Demo", "role": "seller"},
    {"email": "seller2@simba.local", "password": "SellerTwo2026!", "display_name": "Chakan Materials Demo", "role": "seller"},
    {"email": "buyer@simba.local", "password": "BuyerDemo2026!", "display_name": "BioPack Buyer Demo", "role": "buyer"},
    {"email": "buyer2@simba.local", "password": "BuyerTwo2026!", "display_name": "Chakan Cement Buyer Demo", "role": "buyer"},
]

def get_db_connection():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn

def get_regulatory_base_price(ewc_code: str) -> Optional[Dict[str, Any]]:
    conn = get_db_connection()
    row = conn.execute(
        "SELECT * FROM regulatory_price_floors WHERE ewc_code = ?",
        (ewc_code,),
    ).fetchone()
    conn.close()
    return dict(row) if row else None

def get_all_regulatory_base_prices() -> List[Dict[str, Any]]:
    conn = get_db_connection()
    rows = conn.execute("SELECT * FROM regulatory_price_floors ORDER BY ewc_code").fetchall()
    conn.close()
    return [dict(row) for row in rows]

def init_db():
    conn = get_db_connection()
    cursor = conn.cursor()
    
    # Table for Material Streams (Both Seller Byproducts & Buyer Requests)
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS material_streams (
        id TEXT PRIMARY KEY,
        role TEXT NOT NULL,
        material_name TEXT NOT NULL,
        facility_name TEXT NOT NULL,
        industry_sector TEXT NOT NULL,
        quantity_tons REAL NOT NULL,
        location TEXT NOT NULL,
        ph_level REAL,
        moisture_percent REAL,
        physical_state TEXT,
        spec_notes TEXT,
        ewc_code TEXT NOT NULL,
        ewc_description TEXT NOT NULL,
        base_price_inr_per_ton REAL NOT NULL DEFAULT 0,
        street_address TEXT,
        lat REAL,
        lng REAL,
        chemical_constituents TEXT, -- JSON array
        cross_industry_aliases TEXT, -- JSON array
        created_at TEXT NOT NULL
    )
    """)
    
    # Table for Deals / Proposals / Material Transfer Agreements
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS proposals (
        order_id TEXT PRIMARY KEY,
        match_id TEXT NOT NULL,
        agreement_ref TEXT NOT NULL,
        seller_name TEXT NOT NULL,
        buyer_name TEXT NOT NULL,
        material_name TEXT NOT NULL,
        buyer_industry_term TEXT NOT NULL,
        quantity_tons REAL NOT NULL,
        deal_value_inr REAL NOT NULL,
        co2_saved_tons REAL NOT NULL,
        status TEXT NOT NULL,
        tracking_number TEXT NOT NULL,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        seller_stream_id TEXT NOT NULL DEFAULT '',
        buyer_stream_id TEXT NOT NULL DEFAULT '',
        base_price_inr_per_ton REAL NOT NULL DEFAULT 0,
        bid_price_inr_per_ton REAL NOT NULL DEFAULT 0
    )
    """)

    cursor.execute("""
    CREATE TABLE IF NOT EXISTS regulatory_price_floors (
        ewc_code TEXT PRIMARY KEY,
        base_price_inr_per_ton REAL NOT NULL,
        authority_source TEXT NOT NULL,
        updated_at TEXT NOT NULL
    )
    """)

    cursor.execute("""
    CREATE TABLE IF NOT EXISTS local_users (
        id TEXT PRIMARY KEY,
        email TEXT NOT NULL UNIQUE,
        display_name TEXT NOT NULL,
        role TEXT NOT NULL CHECK (role IN ('seller', 'buyer')),
        password_salt TEXT NOT NULL,
        password_hash TEXT NOT NULL,
        created_at TEXT NOT NULL
    )
    """)
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS local_auth_sessions (
        token_hash TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        expires_at TEXT NOT NULL,
        created_at TEXT NOT NULL,
        FOREIGN KEY (user_id) REFERENCES local_users(id) ON DELETE CASCADE
    )
    """)

    now_iso = datetime.now(timezone.utc).isoformat()
    for ewc_code, base_price in DEMO_REGULATORY_FLOORS.items():
        cursor.execute("""
        INSERT OR IGNORE INTO regulatory_price_floors (
            ewc_code, base_price_inr_per_ton, authority_source, updated_at
        ) VALUES (?, ?, ?, ?)
        """, (
            ewc_code,
            base_price,
            "Local demo schedule; replace with authority-approved values",
            now_iso,
        ))

    stream_columns = {row["name"] for row in cursor.execute("PRAGMA table_info(material_streams)")}
    stream_migrations = {
        "base_price_inr_per_ton": "REAL NOT NULL DEFAULT 0",
        "street_address": "TEXT",
        "lat": "REAL",
        "lng": "REAL",
    }
    for column, definition in stream_migrations.items():
        if column not in stream_columns:
            cursor.execute(f"ALTER TABLE material_streams ADD COLUMN {column} {definition}")
    proposal_columns = {row["name"] for row in cursor.execute("PRAGMA table_info(proposals)")}
    proposal_migrations = {
        "seller_stream_id": "TEXT NOT NULL DEFAULT ''",
        "buyer_stream_id": "TEXT NOT NULL DEFAULT ''",
        "base_price_inr_per_ton": "REAL NOT NULL DEFAULT 0",
        "bid_price_inr_per_ton": "REAL NOT NULL DEFAULT 0",
    }
    for column, definition in proposal_migrations.items():
        if column not in proposal_columns:
            cursor.execute(f"ALTER TABLE proposals ADD COLUMN {column} {definition}")
    cursor.execute("""
    UPDATE material_streams
    SET base_price_inr_per_ton = COALESCE((
        SELECT base_price_inr_per_ton FROM regulatory_price_floors
        WHERE regulatory_price_floors.ewc_code = material_streams.ewc_code
    ), 0)
    WHERE base_price_inr_per_ton <= 0
    """)
    
    conn.commit()
    conn.close()

def _derive_password_hash(password: str, salt_hex: str) -> str:
    return hashlib.pbkdf2_hmac(
        "sha256", password.encode("utf-8"), bytes.fromhex(salt_hex), PASSWORD_HASH_ROUNDS
    ).hex()

def seed_demo_accounts() -> None:
    conn = get_db_connection()
    now_iso = datetime.now(timezone.utc).isoformat()
    for account in DEMO_ACCOUNTS:
        existing = conn.execute("SELECT id FROM local_users WHERE email = ?", (account["email"],)).fetchone()
        if existing:
            continue
        salt_hex = secrets.token_hex(16)
        conn.execute("""
        INSERT INTO local_users (id, email, display_name, role, password_salt, password_hash, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?)
        """, (
            f"user-{uuid_hex()}", account["email"], account["display_name"], account["role"],
            salt_hex, _derive_password_hash(account["password"], salt_hex), now_iso,
        ))
    conn.commit()
    conn.close()

def uuid_hex() -> str:
    return secrets.token_hex(8)

def authenticate_local_user(email: str, password: str) -> Optional[Dict[str, Any]]:
    conn = get_db_connection()
    row = conn.execute("SELECT * FROM local_users WHERE email = ?", (email.strip().lower(),)).fetchone()
    conn.close()
    if not row:
        return None
    expected = row["password_hash"]
    actual = _derive_password_hash(password, row["password_salt"])
    if not hmac.compare_digest(expected, actual):
        return None
    return {"id": row["id"], "email": row["email"], "display_name": row["display_name"], "role": row["role"]}

def create_local_auth_session(user_id: str, token_hash: str, expires_at: str) -> None:
    conn = get_db_connection()
    conn.execute("""
    INSERT INTO local_auth_sessions (token_hash, user_id, expires_at, created_at)
    VALUES (?, ?, ?, ?)
    """, (token_hash, user_id, expires_at, datetime.now(timezone.utc).isoformat()))
    conn.commit()
    conn.close()

def get_local_user_for_session(token_hash: str) -> Optional[Dict[str, Any]]:
    conn = get_db_connection()
    row = conn.execute("""
    SELECT u.id, u.email, u.display_name, u.role
    FROM local_auth_sessions s JOIN local_users u ON u.id = s.user_id
    WHERE s.token_hash = ? AND s.expires_at > ?
    """, (token_hash, datetime.now(timezone.utc).isoformat())).fetchone()
    conn.close()
    return dict(row) if row else None

def revoke_local_auth_session(token_hash: str) -> None:
    conn = get_db_connection()
    conn.execute("DELETE FROM local_auth_sessions WHERE token_hash = ?", (token_hash,))
    conn.commit()
    conn.close()

# Database Helper Functions

def insert_stream(stream_dict: Dict[str, Any]):
    conn = get_db_connection()
    cursor = conn.cursor()
    base_price = stream_dict.get("base_price_inr_per_ton")
    if base_price is None or float(base_price) <= 0:
        price_row = cursor.execute(
            "SELECT base_price_inr_per_ton FROM regulatory_price_floors WHERE ewc_code = ?",
            (stream_dict["ewc_code"],),
        ).fetchone()
        base_price = float(price_row["base_price_inr_per_ton"]) if price_row else 0.0
    cursor.execute("""
    INSERT OR REPLACE INTO material_streams (
        id, role, material_name, facility_name, industry_sector,
        quantity_tons, location, ph_level, moisture_percent, physical_state,
        spec_notes, ewc_code, ewc_description, base_price_inr_per_ton,
        street_address, lat, lng, chemical_constituents,
        cross_industry_aliases, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    """, (
        stream_dict["id"],
        stream_dict["role"],
        stream_dict["material_name"],
        stream_dict["facility_name"],
        stream_dict["industry_sector"],
        stream_dict["quantity_tons"],
        stream_dict["location"],
        stream_dict.get("ph_level", 7.0),
        stream_dict.get("moisture_percent", 20.0),
        stream_dict.get("physical_state", "Solid / Particulate"),
        stream_dict.get("spec_notes", ""),
        stream_dict["ewc_code"],
        stream_dict["ewc_description"],
        base_price,
        stream_dict.get("street_address", stream_dict.get("location", "")),
        stream_dict.get("lat"),
        stream_dict.get("lng"),
        json.dumps(stream_dict.get("chemical_constituents", [])),
        json.dumps(stream_dict.get("cross_industry_aliases", [])),
        stream_dict.get("created_at", datetime.now(timezone.utc).isoformat())
    ))
    conn.commit()
    conn.close()

def get_streams_by_role(role: str) -> List[Dict[str, Any]]:
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT * FROM material_streams WHERE role = ? ORDER BY created_at DESC", (role,))
    rows = cursor.fetchall()
    conn.close()
    
    results = []
    for r in rows:
        d = dict(r)
        d["chemical_constituents"] = json.loads(d["chemical_constituents"] or "[]")
        d["cross_industry_aliases"] = json.loads(d["cross_industry_aliases"] or "[]")
        results.append(d)
    return results

def get_all_streams() -> List[Dict[str, Any]]:
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT * FROM material_streams ORDER BY created_at DESC")
    rows = cursor.fetchall()
    conn.close()
    
    results = []
    for r in rows:
        d = dict(r)
        d["chemical_constituents"] = json.loads(d["chemical_constituents"] or "[]")
        d["cross_industry_aliases"] = json.loads(d["cross_industry_aliases"] or "[]")
        results.append(d)
    return results

def get_stream_by_id(stream_id: str) -> Optional[Dict[str, Any]]:
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT * FROM material_streams WHERE id = ?", (stream_id,))
    row = cursor.fetchone()
    conn.close()
    if not row:
        return None
    d = dict(row)
    d["chemical_constituents"] = json.loads(d["chemical_constituents"] or "[]")
    d["cross_industry_aliases"] = json.loads(d["cross_industry_aliases"] or "[]")
    return d

def insert_or_update_proposal(prop_dict: Dict[str, Any]):
    conn = get_db_connection()
    cursor = conn.cursor()
    now_iso = datetime.now(timezone.utc).isoformat()
    cursor.execute("""
    INSERT OR REPLACE INTO proposals (
        order_id, match_id, agreement_ref, seller_name, buyer_name,
        material_name, buyer_industry_term, quantity_tons, deal_value_inr,
        co2_saved_tons, status, tracking_number, created_at, updated_at,
        seller_stream_id, buyer_stream_id, base_price_inr_per_ton, bid_price_inr_per_ton
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    """, (
        prop_dict["order_id"],
        prop_dict["match_id"],
        prop_dict["agreement_ref"],
        prop_dict["seller_name"],
        prop_dict["buyer_name"],
        prop_dict["material_name"],
        prop_dict["buyer_industry_term"],
        prop_dict["quantity_tons"],
        prop_dict["deal_value_inr"],
        prop_dict["co2_saved_tons"],
        prop_dict["status"],
        prop_dict["tracking_number"],
        prop_dict.get("created_at", now_iso),
        now_iso,
        prop_dict.get("seller_stream_id", ""),
        prop_dict.get("buyer_stream_id", ""),
        prop_dict.get("base_price_inr_per_ton", 0.0),
        prop_dict.get("bid_price_inr_per_ton", 0.0),
    ))
    conn.commit()
    conn.close()

def get_all_proposals() -> List[Dict[str, Any]]:
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT * FROM proposals ORDER BY bid_price_inr_per_ton DESC, updated_at DESC")
    rows = cursor.fetchall()
    conn.close()
    return [dict(r) for r in rows]

def get_proposal(order_id: str) -> Optional[Dict[str, Any]]:
    conn = get_db_connection()
    row = conn.execute("SELECT * FROM proposals WHERE order_id = ?", (order_id,)).fetchone()
    conn.close()
    return dict(row) if row else None

def accept_proposal(order_id: str) -> Optional[Dict[str, Any]]:
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("BEGIN IMMEDIATE")
    proposal = cursor.execute(
        "SELECT * FROM proposals WHERE order_id = ?", (order_id,)
    ).fetchone()
    if not proposal or proposal["status"] != "Proposal Sent":
        conn.rollback()
        conn.close()
        return None

    now_iso = datetime.now(timezone.utc).isoformat()
    seller_stream_id = proposal["seller_stream_id"]
    if seller_stream_id:
        cursor.execute("""
        UPDATE proposals SET status = 'Declined', updated_at = ?
        WHERE seller_stream_id = ? AND order_id != ? AND status = 'Proposal Sent'
        """, (now_iso, seller_stream_id, order_id))
    cursor.execute(
        "UPDATE proposals SET status = 'Contract Signed', updated_at = ? WHERE order_id = ?",
        (now_iso, order_id),
    )
    accepted = cursor.execute("SELECT * FROM proposals WHERE order_id = ?", (order_id,)).fetchone()
    conn.commit()
    conn.close()
    return dict(accepted) if accepted else None

def update_proposal_status(order_id: str, new_status: str) -> Optional[Dict[str, Any]]:
    conn = get_db_connection()
    cursor = conn.cursor()
    now_iso = datetime.now(timezone.utc).isoformat()
    cursor.execute("UPDATE proposals SET status = ?, updated_at = ? WHERE order_id = ?", (new_status, now_iso, order_id))
    conn.commit()
    cursor.execute("SELECT * FROM proposals WHERE order_id = ?", (order_id,))
    row = cursor.fetchone()
    conn.close()
    return dict(row) if row else None

def clear_database():
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("DELETE FROM material_streams")
    cursor.execute("DELETE FROM proposals")
    conn.commit()
    conn.close()

def seed_default_buyer_requests():
    if get_streams_by_role("buyer"):
        return

    buyer_requests = [
        {
            "id": "demo-buyer-slag",
            "material_name": "Ground Granulated Blast Furnace Slag (GGBFS)",
            "facility_name": "Apex Ultratech Marine Concrete Ltd",
            "industry_sector": "High-Durability Marine Concrete",
            "quantity_tons": 800,
            "location": "Jamshedpur Industrial Corridor",
            "street_address": "Plot 12, Taloja MIDC, Panvel, Maharashtra",
            "lat": 19.0580,
            "lng": 73.1160,
            "ewc_code": "10 02 02",
            "ewc_description": "Blast Furnace Slag & Metallurgical Silicates",
        },
        {
            "id": "demo-buyer-fly-ash",
            "material_name": "Supplementary Cementitious Material (Pozzolanic Silica)",
            "facility_name": "Ambuja-Adani Pozzolana Cement Works",
            "industry_sector": "Cement & Ready-Mix Concrete",
            "quantity_tons": 650,
            "location": "Bhilai Industrial Corridor",
            "street_address": "Plot C-8, Chakan MIDC Phase II, Pune, Maharashtra",
            "lat": 18.7605,
            "lng": 73.8636,
            "ewc_code": "10 01 02",
            "ewc_description": "Coal Fly Ash from Thermal Combustion",
        },
        {
            "id": "demo-buyer-spent-grain",
            "material_name": "High-Protein Livestock Feed Protein Meal",
            "facility_name": "NutraFeed Agri-Nutrition India",
            "industry_sector": "Dairy Cattle & Aquaculture Nutrition",
            "quantity_tons": 180,
            "location": "Bengaluru Industrial Corridor",
            "street_address": "Plot 44, Pimpri MIDC, Pune, Maharashtra",
            "lat": 18.6279,
            "lng": 73.7997,
            "ewc_code": "02 07 04",
            "ewc_description": "Brewing & Distillation Mash Byproducts",
        },
        {
            "id": "demo-buyer-phosphogypsum",
            "material_name": "Synthetic Calcined Stucco Plaster",
            "facility_name": "Saint-Gobain Gyproc Drywalls",
            "industry_sector": "Drywall & Plasterboard Manufacturing",
            "quantity_tons": 420,
            "location": "Gujarat Industrial Corridor",
            "street_address": "Plot B-6, Tarapur MIDC, Boisar, Maharashtra",
            "lat": 19.8500,
            "lng": 72.7000,
            "ewc_code": "06 09 04",
            "ewc_description": "Calcium Sulfate Phosphoric Acid Reaction Waste",
        },
        {
            "id": "demo-buyer-bagasse",
            "material_name": "Cellulose Fiber / Molded Pulp Feedstock",
            "facility_name": "BioPack India Green Packaging Pvt Ltd",
            "industry_sector": "Sustainable Packaging Manufacturing",
            "quantity_tons": 320,
            "location": "Pune Industrial Corridor",
            "street_address": "Plot 8, Ranjangaon MIDC, Pune, Maharashtra",
            "lat": 18.7900,
            "lng": 74.2540,
            "ewc_code": "02 01 03",
            "ewc_description": "Plant-Tissue Biomass & Cellulosic Residues",
        },
    ]

    for request in buyer_requests:
        insert_stream({
            **request,
            "role": "buyer",
            "ph_level": 7.0,
            "moisture_percent": 10.0,
            "physical_state": "Solid / Particulate",
            "spec_notes": "Default local demo demand",
            "chemical_constituents": [],
            "cross_industry_aliases": [],
        })

def seed_default_seller_stream():
    seller_streams = [
        {
            "id": "demo-seller-bagasse",
            "material_name": "Sugarcane Bagasse (Cellulosic Pulp)",
            "facility_name": "Satara Agro-Refinery Unit 4",
            "industry_sector": "Sugar Refining and Bio-Ethanol",
            "quantity_tons": 320,
            "location": "Satara MIDC",
            "ph_level": 6.4,
            "moisture_percent": 46.0,
            "physical_state": "Fibrous Biomass Cake",
            "ewc_code": "02 01 03",
            "ewc_description": "Plant-Tissue Biomass & Cellulosic Residues",
            "chemical_constituents": ["Cellulose (48%)", "Hemicellulose (24%)", "Lignin (20%)"],
            "cross_industry_aliases": ["Cellulose Fiber / Molded Pulp Feedstock"],
            "street_address": "Plot A-12, Satara MIDC, Satara, Maharashtra",
            "lat": 17.6800,
            "lng": 74.0100,
        },
        {
            "id": "demo-seller-fly-ash",
            "material_name": "Coal Fly Ash (Class F Silica)",
            "facility_name": "Bhilai Thermal Materials Demo",
            "industry_sector": "Thermal Power Generation",
            "quantity_tons": 650,
            "location": "Chakan MIDC",
            "ph_level": 9.4,
            "moisture_percent": 2.2,
            "physical_state": "Dry Pozzolanic Powder",
            "ewc_code": "10 01 02",
            "ewc_description": "Coal Fly Ash from Thermal Combustion",
            "chemical_constituents": ["Reactive Silicates SiO2 (58%)", "Alumina Al2O3 (27%)", "Iron Oxide Fe2O3 (8%)"],
            "cross_industry_aliases": ["Pozzolanic Silica", "Supplementary Cementitious Material"],
            "street_address": "Plot C-9, Chakan MIDC Phase II, Pune, Maharashtra",
            "lat": 18.7605,
            "lng": 73.8636,
        },
        {
            "id": "demo-seller-spent-grain",
            "material_name": "Brewer Spent Grain (High Protein Mash)",
            "facility_name": "Pimpri Brewery Materials Demo",
            "industry_sector": "Brewing, Malting and Distillation",
            "quantity_tons": 180,
            "location": "Pimpri MIDC",
            "ph_level": 5.8,
            "moisture_percent": 64.0,
            "physical_state": "Damp Organic Spent Mash",
            "ewc_code": "02 07 04",
            "ewc_description": "Brewing & Distillation Mash Byproducts",
            "chemical_constituents": ["Crude Protein (28%)", "Dietary Fibers (46%)", "Beta-Glucan", "Organic Nitrogen"],
            "cross_industry_aliases": ["High-Protein Livestock Feed Protein Meal"],
            "street_address": "Plot 42, Pimpri MIDC, Pune, Maharashtra",
            "lat": 18.6279,
            "lng": 73.7997,
        },
        {
            "id": "demo-seller-phosphogypsum",
            "material_name": "Phosphogypsum (Calcium Sulfate Dihydrate)",
            "facility_name": "Tarapur Fertilizer Materials Demo",
            "industry_sector": "Phosphoric Acid and Fertilizers",
            "quantity_tons": 420,
            "location": "Tarapur MIDC",
            "ph_level": 3.2,
            "moisture_percent": 22.0,
            "physical_state": "Crystalline Dihydrate Cake",
            "ewc_code": "06 09 04",
            "ewc_description": "Calcium Sulfate Phosphoric Acid Reaction Waste",
            "chemical_constituents": ["Calcium Sulfate Dihydrate (93%)", "Residual Phosphates (1.2%)"],
            "cross_industry_aliases": ["Synthetic Calcined Stucco Plaster"],
            "street_address": "Plot B-5, Tarapur MIDC, Boisar, Maharashtra",
            "lat": 19.8500,
            "lng": 72.7000,
        },
        {
            "id": "demo-seller-slag",
            "material_name": "Granulated Blast Furnace Slag (GGBFS)",
            "facility_name": "Taloja Steel Materials Demo",
            "industry_sector": "Iron and Steel Metallurgy",
            "quantity_tons": 800,
            "location": "Taloja MIDC",
            "ph_level": 10.5,
            "moisture_percent": 4.5,
            "physical_state": "Granulated Vitrified Silicate Sand",
            "ewc_code": "10 02 02",
            "ewc_description": "Blast Furnace Slag & Metallurgical Silicates",
            "chemical_constituents": ["Calcium Silicates CaSiO3 (42%)", "Aluminosilicates (34%)", "Magnesium Oxide MgO (10%)"],
            "cross_industry_aliases": ["Ground Granulated Blast Furnace Slag (GGBFS)"],
            "street_address": "Plot 11, Taloja MIDC, Panvel, Maharashtra",
            "lat": 19.0580,
            "lng": 73.1160,
        },
    ]

    for stream in seller_streams:
        if not get_stream_by_id(stream["id"]):
            insert_stream({
                **stream,
                "role": "seller",
                "spec_notes": "Default local demo seller stream",
            })

def ensure_demo_factory_locations():
    demo_locations = {
        "demo-buyer-slag": ("Plot 12, Taloja MIDC, Panvel, Maharashtra", 19.0580, 73.1160),
        "demo-buyer-fly-ash": ("Plot C-8, Chakan MIDC Phase II, Pune, Maharashtra", 18.7605, 73.8636),
        "demo-buyer-spent-grain": ("Plot 44, Pimpri MIDC, Pune, Maharashtra", 18.6279, 73.7997),
        "demo-buyer-phosphogypsum": ("Plot B-6, Tarapur MIDC, Boisar, Maharashtra", 19.8500, 72.7000),
        "demo-buyer-bagasse": ("Plot 8, Ranjangaon MIDC, Pune, Maharashtra", 18.7900, 74.2540),
        "demo-seller-bagasse": ("Plot A-12, Satara MIDC, Satara, Maharashtra", 17.6800, 74.0100),
        "demo-seller-fly-ash": ("Plot C-9, Chakan MIDC Phase II, Pune, Maharashtra", 18.7605, 73.8636),
        "demo-seller-spent-grain": ("Plot 42, Pimpri MIDC, Pune, Maharashtra", 18.6279, 73.7997),
        "demo-seller-phosphogypsum": ("Plot B-5, Tarapur MIDC, Boisar, Maharashtra", 19.8500, 72.7000),
        "demo-seller-slag": ("Plot 11, Taloja MIDC, Panvel, Maharashtra", 19.0580, 73.1160),
    }
    conn = get_db_connection()
    for stream_id, (address, lat, lng) in demo_locations.items():
        conn.execute("""
        UPDATE material_streams
        SET street_address = COALESCE(NULLIF(street_address, ''), ?),
            lat = COALESCE(lat, ?), lng = COALESCE(lng, ?)
        WHERE id = ?
        """, (address, lat, lng, stream_id))
    conn.commit()
    conn.close()

# Initialize DB upon import
init_db()
seed_default_seller_stream()
ensure_demo_factory_locations()
seed_demo_accounts()
