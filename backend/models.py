from pydantic import BaseModel, Field
from typing import Optional, List, Dict, Any

class MaterialStreamCreate(BaseModel):
    role: str = Field(default="seller", description="'seller' or 'buyer'")
    material_name: str = Field(..., description="Industry-specific material name (e.g. 'Sugarcane Bagasse' or 'Cellulose Fiber')")
    facility_name: str = Field(..., description="Name of company or facility")
    industry_sector: str = Field(..., description="Industry sector (e.g. 'Sugar Refining' or 'Packaging Manufacturing')")
    quantity_tons: float = Field(..., gt=0, description="Monthly tonnage")
    location: str = Field(default="Mumbai / Pune Industrial Corridor")
    street_address: Optional[str] = None
    ph_level: Optional[float] = Field(default=7.0, ge=0, le=14)
    moisture_percent: Optional[float] = Field(default=25.0, ge=0, le=100)
    physical_state: Optional[str] = Field(default="Solid / Particulate")
    spec_notes: Optional[str] = None
    lat: Optional[float] = None
    lng: Optional[float] = None

class MaterialStream(MaterialStreamCreate):
    id: str
    ewc_code: str
    ewc_description: str
    base_price_inr_per_ton: float = 0.0
    street_address: Optional[str] = None
    chemical_constituents: List[str]
    cross_industry_aliases: List[str]
    created_at: str

class ExtractionSnippet(BaseModel):
    label: str
    extracted_value: str
    confidence: float
    source_context: str

class ExtractionReviewResult(BaseModel):
    source_document: str
    role: str
    material_name: str
    physical_state: str
    facility_name: str
    industry_sector: str
    quantity_tons: float
    location: str
    street_address: str = ""
    geolocation: Dict[str, Any]
    ph_level: float
    moisture_percent: float
    chemical_constituents: List[str]
    ewc_code: str
    ewc_description: str
    confidence_score: float
    snippets: List[ExtractionSnippet]

class RDFTriple(BaseModel):
    subject: str
    predicate: str
    object: str
    context: Optional[str] = None

class OntologyIngestionResult(BaseModel):
    stream_id: str
    material_name: str
    standardized_ewc_code: str
    standardized_ewc_label: str
    industry_cross_terms: List[Dict[str, str]]
    rdf_triples: List[RDFTriple]
    neo4j_cypher: str
    graph_node_id: str
    new_stream: MaterialStream

class TOPSISCriteriaScore(BaseModel):
    chemical_compatibility: float
    logistics_viability: float
    environmental_co2_abatement: float
    economic_net_savings: float

class SynergyCard(BaseModel):
    id: str
    rank: int
    partner_anonymized_id: str
    partner_industry: str
    partner_application: str
    partner_required_term: str
    distance_km: float
    freight_cost_inr: float
    co2_avoided_tons: float
    net_savings_inr: float
    topsis_score: float
    viability_percentage: float
    chemical_compatibility_score: float
    criteria_breakdown: TOPSISCriteriaScore
    topsis_closeness_ratio: float
    status: str
    chain_of_custody_cert: str

class MaterialTransferAgreementModalData(BaseModel):
    agreement_reference: str
    generator_name: str
    generator_anonymized_id: str
    generator_material: str
    off_taker_name: str
    off_taker_anonymized_id: str
    off_taker_application: str
    ewc_code: str
    allocated_quantity_tons: float
    transport_distance_km: float
    certified_co2_reduction_tco2e: float
    economic_value_inr: float
    freight_cost_inr: float
    quality_tolerances: Dict[str, Any]
    legal_clauses: List[str]
    sign_off_status: str

class CrossIndustryTranslation(BaseModel):
    source_term: str
    source_industry: str
    ewc_code: str
    target_terms: List[Dict[str, str]]
    chemical_bridge: List[str]
    potential_applications: List[str]

class GraphNode(BaseModel):
    id: str
    label: str
    type: str  # 'seller_material', 'ewc_code', 'chemical', 'buyer_requirement', 'industry', 'facility'
    properties: Dict[str, Any]

class GraphEdge(BaseModel):
    source: str
    target: str
    relationship: str
    label: str

class KnowledgeGraphData(BaseModel):
    nodes: List[GraphNode]
    edges: List[GraphEdge]

class MatchResult(BaseModel):
    id: str
    seller_stream_id: str
    buyer_stream_id: str
    match_score: float
    seller_facility: str
    seller_address: str = ""
    seller_lat: Optional[float] = None
    seller_lng: Optional[float] = None
    seller_industry: str
    seller_material_name: str
    buyer_facility: str
    buyer_address: str = ""
    buyer_lat: Optional[float] = None
    buyer_lng: Optional[float] = None
    buyer_industry: str
    buyer_required_name: str
    ewc_code: str
    chemical_bridge: List[str]
    quantity_tons: float
    base_price_inr_per_ton: float
    distance_km: float
    net_savings_inr: float
    co2_abated_tons: float
    suggested_route: str
    status: str

class ProposalRequest(BaseModel):
    match_id: str
    seller_stream_id: str
    buyer_stream_id: str
    quantity_tons: float = Field(..., gt=0)
    bid_price_inr_per_ton: float = Field(..., gt=0)

class LocalLoginRequest(BaseModel):
    email: str
    password: str
    role: Optional[str] = None

class ProposalOrder(BaseModel):
    order_id: str
    match_id: str
    seller_stream_id: str = ""
    buyer_stream_id: str = ""
    agreement_ref: str
    seller_name: str
    buyer_name: str
    material_name: str
    buyer_industry_term: str
    quantity_tons: float
    deal_value_inr: float
    base_price_inr_per_ton: float = 0.0
    bid_price_inr_per_ton: float = 0.0
    co2_saved_tons: float
    status: str
    tracking_number: str
    created_at: str

