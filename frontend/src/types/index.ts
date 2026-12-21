export type UserRole = 'seller' | 'buyer';

export interface AuthUser {
  id: string;
  email: string;
  display_name: string;
  role: UserRole;
}

export interface MaterialStream {
  id: string;
  role: 'seller' | 'buyer';
  material_name: string;
  facility_name: string;
  industry_sector: string;
  quantity_tons: number;
  location: string;
  street_address?: string;
  lat?: number | null;
  lng?: number | null;
  base_price_inr_per_ton?: number;
  ph_level?: number;
  moisture_percent?: number;
  physical_state?: string;
  spec_notes?: string;
  ewc_code: string;
  ewc_description: string;
  chemical_constituents: string[];
  cross_industry_aliases: string[];
  created_at: string;
}

export interface SampleFile {
  filename: string;
  format: string;
  category: string;
  size_kb: number;
}

export interface ExtractionSnippet {
  label: string;
  extracted_value: string;
  confidence: number;
  source_context: string;
}

export interface ExtractionReviewResult {
  source_document: string;
  role: 'seller' | 'buyer';
  material_name: string;
  physical_state: string;
  facility_name: string;
  industry_sector: string;
  quantity_tons: number;
  location: string;
  street_address?: string;
  geolocation?: {
    city: string;
    state: string;
    lat: number;
    lng: number;
  };
  ph_level: number;
  moisture_percent: number;
  chemical_constituents: string[];
  ewc_code: string;
  ewc_description: string;
  confidence_score: number;
  snippets: ExtractionSnippet[];
}

export interface RDFTriple {
  subject: string;
  predicate: string;
  object: string;
  context?: string;
}

export interface TOPSISCriteriaScore {
  chemical_compatibility: number;
  logistics_viability: number;
  environmental_co2_abatement: number;
  economic_net_savings: number;
}

export interface SynergyCard {
  id: string;
  rank: number;
  partner_anonymized_id: string;
  partner_industry: string;
  partner_application: string;
  partner_required_term: string;
  distance_km: number;
  freight_cost_inr: number;
  co2_avoided_tons: number;
  net_savings_inr: number;
  topsis_score: number;
  viability_percentage: number;
  chemical_compatibility_score: number;
  criteria_breakdown: TOPSISCriteriaScore;
  topsis_closeness_ratio: number;
  status: string;
  chain_of_custody_cert: string;
}

export interface MaterialTransferAgreementModalData {
  agreement_reference: string;
  generator_name: string;
  generator_anonymized_id: string;
  generator_material: string;
  off_taker_name: string;
  off_taker_anonymized_id: string;
  off_taker_application: string;
  ewc_code: string;
  allocated_quantity_tons: number;
  transport_distance_km: number;
  certified_co2_reduction_tco2e: number;
  economic_value_inr: number;
  freight_cost_inr: number;
  quality_tolerances: {
    max_moisture_percentage: string;
    ph_range: string;
    physical_state: string;
  };
  legal_clauses: string[];
  sign_off_status: string;
}

export interface OntologyIngestionResult {
  stream: MaterialStream;
  rdf_triples: RDFTriple[];
  neo4j_cypher: string;
  graph_node_id: string;
  synergy_cards: SynergyCard[];
  ews_standard: {
    code: string;
    description: string;
    cross_aliases: string[];
  };
}

export interface CrossIndustryTranslation {
  source_term: string;
  source_industry: string;
  ewc_code: string;
  target_terms: Array<{
    buyer_industry: string;
    buyer_term: string;
    target_application: string;
  }>;
  chemical_bridge: string[];
  potential_applications: string[];
}

export interface GraphNode {
  id: string;
  label: string;
  type: 'seller_material' | 'ewc_code' | 'chemical' | 'buyer_requirement' | 'industry' | 'facility';
  properties: Record<string, any>;
  x?: number;
  y?: number;
  vx?: number;
  vy?: number;
}

export interface GraphEdge {
  source: string;
  target: string;
  relationship: string;
  label: string;
}

export interface KnowledgeGraphData {
  nodes: GraphNode[];
  edges: GraphEdge[];
}

export interface MatchResult {
  id: string;
  seller_stream_id: string;
  buyer_stream_id: string;
  match_score: number;
  seller_facility: string;
  seller_address: string;
  seller_lat?: number | null;
  seller_lng?: number | null;
  seller_industry: string;
  seller_material_name: string;
  buyer_facility: string;
  buyer_address: string;
  buyer_lat?: number | null;
  buyer_lng?: number | null;
  buyer_industry: string;
  buyer_required_name: string;
  ewc_code: string;
  chemical_bridge: string[];
  quantity_tons: number;
  base_price_inr_per_ton: number;
  distance_km: number;
  net_savings_inr: number;
  co2_abated_tons: number;
  suggested_route: string;
  status: string;
}

export interface ProposalOrder {
  order_id: string;
  match_id: string;
  seller_stream_id: string;
  buyer_stream_id: string;
  agreement_ref: string;
  seller_name: string;
  buyer_name: string;
  material_name: string;
  buyer_industry_term: string;
  quantity_tons: number;
  deal_value_inr: number;
  base_price_inr_per_ton: number;
  bid_price_inr_per_ton: number;
  co2_saved_tons: number;
  status: 'Proposal Sent' | 'Contract Signed' | 'Carrier Dispatched' | 'In Transit' | 'Delivered & Certified' | 'Declined';
  tracking_number: string;
  created_at: string;
}

export interface RegulatoryPriceFloor {
  ewc_code: string;
  base_price_inr_per_ton: number;
  authority_source: string;
  updated_at: string;
}
