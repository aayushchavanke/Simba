#!/usr/bin/env python3
"""
Genesis Symbiosis - Model Context Protocol (MCP) Server
Standard-compliant JSON-RPC 2.0 Stdio Transport MCP Server for Industrial Symbiosis & MCDA Matchmaking.
"""

import sys
import json
import uuid
from typing import Dict, Any, List, Optional

# Protocol Version
MCP_PROTOCOL_VERSION = "2024-11-05"

# In-Memory Industrial Symbiosis Taxonomy & Active Streams
STREAM_CATALOG: Dict[str, Dict[str, Any]] = {
    "bagasse-001": {
        "id": "bagasse-001",
        "material_name": "Sugarcane Bagasse",
        "quantity_tons": 250.0,
        "ph_level": 6.2,
        "moisture_percent": 48.5,
        "location_zip": "700001",
        "factory_name": "Deccan Agro-Refinery #4",
        "industry_sector": "Sugar & Bio-Ethanol"
    },
    "flyash-002": {
        "id": "flyash-002",
        "material_name": "Class F Fly Ash",
        "quantity_tons": 600.0,
        "ph_level": 9.4,
        "moisture_percent": 2.1,
        "location_zip": "492001",
        "factory_name": "Vindhya Super Thermal Power",
        "industry_sector": "Thermal Energy"
    }
}

TAXONOMY_NODES = [
    {
        "category": "Organic & Agro-Industrial Byproducts",
        "materials": ["Sugarcane Bagasse", "Rice Husk Ash", "Spent Grain", "Coffee Pulp", "Lignocellulosic Fiber"],
        "target_industries": ["Molded Fiber Packaging", "Bio-Composites", "Animal Feed", "Pelletized Biofuel"],
        "avg_co2_abatement_factor": 1.75
    },
    {
        "category": "Inorganic & Mineral Residues",
        "materials": ["Fly Ash", "Blast Furnace Slag", "Phosphogypsum", "Red Mud (Bauxite Residue)", "Foundry Sand"],
        "target_industries": ["Pozzolanic Cement", "Geopolymer Precast", "Plasterboard", "Road Sub-base Aggregate"],
        "avg_co2_abatement_factor": 0.85
    },
    {
        "category": "Chemical & Aqueous Process Effluents",
        "materials": ["Spent Caustic", "Pickle Liquor (Ferrous Sulfate)", "Glycerol Crude Stream", "Lime Sludge"],
        "target_industries": ["Pulp Delignification", "Wastewater Coagulants", "Biodiesel Additives", "Soil pH Remediation"],
        "avg_co2_abatement_factor": 1.30
    }
]

def calculate_mcda_matches(material_name: str, quantity_tons: float, ph_level: float, moisture_percent: float, location_zip: str) -> List[Dict[str, Any]]:
    """Calculates weighted Multi-Criteria Decision Analysis (MCDA) scores."""
    mat_lower = material_name.lower()
    
    # Matching candidate templates
    templates = [
        {
            "match_keywords": ["bagasse", "sugarcane", "biomass", "cellulose", "fiber"],
            "partner_company": "BioPack Solutions Inc.",
            "target_application": "Biodegradable Food Packaging & Molded Pulp",
            "target_industry": "Sustainable Packaging",
            "distance_km": 42.5,
            "co2_multiplier": 1.85,
            "savings_per_ton": 65.0,
            "transformation_route": "Thermo-mechanical pulping -> Molded fiber thermoforming (replaces expanded polystyrene)"
        },
        {
            "match_keywords": ["fly ash", "ash", "slag", "pozzolan", "silica"],
            "partner_company": "Apex Green Cements Ltd.",
            "target_application": "Supplementary Cementitious Material (PPC 40% Blend)",
            "target_industry": "Green Construction",
            "distance_km": 68.0,
            "co2_multiplier": 0.82,
            "savings_per_ton": 45.0,
            "transformation_route": "Electrostatic air classification -> Direct clinker replacement blend"
        },
        {
            "match_keywords": ["spent grain", "brewery", "yeast", "organic", "grain"],
            "partner_company": "NutraFeed Bio-Agri",
            "target_application": "High-Protein Livestock Feed & Aquaculture Pellet",
            "target_industry": "Animal Nutrition",
            "distance_km": 28.3,
            "co2_multiplier": 1.15,
            "savings_per_ton": 80.0,
            "transformation_route": "Low-temperature vacuum drying -> Micronization and pellet formulation"
        },
        {
            "match_keywords": ["gypsum", "phosphogypsum", "sludge", "sulfate"],
            "partner_company": "Titan Wallboard Systems",
            "target_application": "Synthetic Gypsum Drywall & Acoustic Tiles",
            "target_industry": "Building Materials",
            "distance_km": 115.0,
            "co2_multiplier": 0.65,
            "savings_per_ton": 38.0,
            "transformation_route": "Water-wash neutralization -> Calcination to Calcium Sulfate Hemihydrate"
        }
    ]

    selected = []
    for t in templates:
        if any(k in mat_lower for k in t["match_keywords"]):
            selected.append(t)
    
    for t in templates:
        if t not in selected:
            selected.append(t)
        if len(selected) == 3:
            break

    results = []
    for idx, cand in enumerate(selected[:3]):
        chem_score = round(max(70.0, min(98.0, 95.0 - abs(ph_level - 7.0) * 2.5 - (idx * 3.5))), 1)
        logistics_score = round(max(60.0, min(96.0, 100.0 - (cand["distance_km"] * 0.4))), 1)
        carbon_score = round(max(75.0, min(99.0, 85.0 + (cand["co2_multiplier"] * 6.0))), 1)
        econ_score = round(max(65.0, min(95.0, 78.0 + (cand["savings_per_ton"] * 0.15))), 1)
        
        overall = round((chem_score * 0.35) + (logistics_score * 0.25) + (carbon_score * 0.25) + (econ_score * 0.15), 1)
        co2_total = round(quantity_tons * cand["co2_multiplier"], 1)
        savings_total = round(quantity_tons * cand["savings_per_ton"], 2)

        results.append({
            "match_id": f"syn-{uuid.uuid4().hex[:6]}",
            "rank": idx + 1,
            "partner_company": cand["partner_company"],
            "target_application": cand["target_application"],
            "target_industry": cand["target_industry"],
            "overall_mcda_match_score": f"{overall}%",
            "distance_km": cand["distance_km"],
            "projected_co2_saved_tons": co2_total,
            "estimated_cost_savings_usd": f"${savings_total:,.2f}",
            "mcda_criteria_breakdown": {
                "chemical_compatibility": f"{chem_score}%",
                "logistics_proximity": f"{logistics_score}%",
                "carbon_abatement": f"{carbon_score}%",
                "economic_viability": f"{econ_score}%"
            },
            "suggested_transformation_route": cand["transformation_route"]
        })

    return results

# MCP Tool Definitions
TOOLS = [
    {
        "name": "register_resource_stream",
        "description": "Register a new industrial waste or by-product stream into the Genesis Symbiosis network.",
        "inputSchema": {
            "type": "object",
            "properties": {
                "material_name": {
                    "type": "string",
                    "description": "Name of the waste material (e.g. 'Sugarcane Bagasse', 'Fly Ash', 'Spent Caustic')"
                },
                "quantity_tons": {
                    "type": "number",
                    "description": "Monthly volume in metric tons"
                },
                "ph_level": {
                    "type": "number",
                    "description": "pH level (0.0 to 14.0)"
                },
                "moisture_percent": {
                    "type": "number",
                    "description": "Moisture content percentage (0.0 to 100.0)"
                },
                "location_zip": {
                    "type": "string",
                    "description": "Facility postal or ZIP code"
                },
                "factory_name": {
                    "type": "string",
                    "description": "Name of generating factory or industrial node"
                },
                "industry_sector": {
                    "type": "string",
                    "description": "Generating industry sector"
                }
            },
            "required": ["material_name", "quantity_tons", "ph_level", "moisture_percent", "location_zip"]
        }
    },
    {
        "name": "calculate_symbiosis_matches",
        "description": "Evaluate multi-criteria decision analysis (MCDA) symbiosis matches for a specific material stream or registered resource ID.",
        "inputSchema": {
            "type": "object",
            "properties": {
                "resource_id": {
                    "type": "string",
                    "description": "Optional ID of an already registered resource stream"
                },
                "material_name": {
                    "type": "string",
                    "description": "Material name if evaluating ad-hoc stream"
                },
                "quantity_tons": {
                    "type": "number",
                    "description": "Quantity in metric tons (default 100)"
                },
                "ph_level": {
                    "type": "number",
                    "description": "pH acidity level (default 7.0)"
                },
                "moisture_percent": {
                    "type": "number",
                    "description": "Moisture percentage (default 30.0)"
                },
                "location_zip": {
                    "type": "string",
                    "description": "Origin location zip code"
                }
            }
        }
    },
    {
        "name": "get_material_taxonomy",
        "description": "Query the Neo4j-compliant material ontology and industrial symbiosis taxonomy by category or keyword.",
        "inputSchema": {
            "type": "object",
            "properties": {
                "query": {
                    "type": "string",
                    "description": "Optional search term to filter taxonomy categories (e.g. 'ash', 'organic', 'chemical')"
                }
            }
        }
    },
    {
        "name": "generate_symbiosis_audit_report",
        "description": "Generate an industrial circular economy and symbiosis audit report with carbon offset projections.",
        "inputSchema": {
            "type": "object",
            "properties": {
                "facility_name": {
                    "type": "string",
                    "description": "Name of the manufacturing or industrial facility"
                },
                "material_streams": {
                    "type": "array",
                    "items": {
                        "type": "object",
                        "properties": {
                            "material_name": {"type": "string"},
                            "quantity_tons": {"type": "number"},
                            "ph_level": {"type": "number"},
                            "moisture_percent": {"type": "number"}
                        },
                        "required": ["material_name", "quantity_tons"]
                    },
                    "description": "List of waste/byproduct streams produced by facility"
                }
            },
            "required": ["facility_name", "material_streams"]
        }
    }
]

def handle_call_tool(name: str, arguments: Dict[str, Any]) -> Dict[str, Any]:
    if name == "register_resource_stream":
        res_id = f"stream-{uuid.uuid4().hex[:8]}"
        record = {
            "id": res_id,
            "material_name": arguments["material_name"],
            "quantity_tons": float(arguments["quantity_tons"]),
            "ph_level": float(arguments.get("ph_level", 7.0)),
            "moisture_percent": float(arguments.get("moisture_percent", 20.0)),
            "location_zip": str(arguments.get("location_zip", "000000")),
            "factory_name": arguments.get("factory_name", "Industrial Node"),
            "industry_sector": arguments.get("industry_sector", "Manufacturing")
        }
        STREAM_CATALOG[res_id] = record
        
        # Calculate immediate matches
        matches = calculate_mcda_matches(
            record["material_name"],
            record["quantity_tons"],
            record["ph_level"],
            record["moisture_percent"],
            record["location_zip"]
        )

        return {
            "content": [
                {
                    "type": "text",
                    "text": json.dumps({
                        "status": "success",
                        "message": f"Resource stream '{record['material_name']}' successfully registered with ID {res_id}.",
                        "stream_details": record,
                        "recommended_mcda_synergies": matches
                    }, indent=2)
                }
            ]
        }

    elif name == "calculate_symbiosis_matches":
        res_id = arguments.get("resource_id")
        if res_id and res_id in STREAM_CATALOG:
            res = STREAM_CATALOG[res_id]
            mat_name = res["material_name"]
            qty = res["quantity_tons"]
            ph = res["ph_level"]
            moist = res["moisture_percent"]
            zip_code = res["location_zip"]
        else:
            mat_name = arguments.get("material_name", "Industrial Byproduct Stream")
            qty = float(arguments.get("quantity_tons", 100.0))
            ph = float(arguments.get("ph_level", 7.0))
            moist = float(arguments.get("moisture_percent", 30.0))
            zip_code = str(arguments.get("location_zip", "000000"))

        matches = calculate_mcda_matches(mat_name, qty, ph, moist, zip_code)
        return {
            "content": [
                {
                    "type": "text",
                    "text": json.dumps({
                        "evaluated_material": mat_name,
                        "quantity_tons": qty,
                        "ph_level": ph,
                        "moisture_percent": moist,
                        "synergy_matches_count": len(matches),
                        "top_matches": matches
                    }, indent=2)
                }
            ]
        }

    elif name == "get_material_taxonomy":
        query = arguments.get("query", "").lower()
        if query:
            filtered = [
                n for n in TAXONOMY_NODES 
                if query in n["category"].lower() or any(query in m.lower() for m in n["materials"]) or any(query in t.lower() for t in n["target_industries"])
            ]
        else:
            filtered = TAXONOMY_NODES

        return {
            "content": [
                {
                    "type": "text",
                    "text": json.dumps({
                        "taxonomy_nodes_count": len(filtered),
                        "taxonomy": filtered
                    }, indent=2)
                }
            ]
        }

    elif name == "generate_symbiosis_audit_report":
        facility = arguments.get("facility_name", "Industrial Facility")
        streams = arguments.get("material_streams", [])
        
        total_tons = sum(s.get("quantity_tons", 0) for s in streams)
        total_co2_saved = 0.0
        total_savings = 0.0
        stream_reports = []

        for s in streams:
            mat = s.get("material_name", "Waste Stream")
            qty = float(s.get("quantity_tons", 50))
            ph = float(s.get("ph_level", 7.0))
            moist = float(s.get("moisture_percent", 25.0))
            
            matches = calculate_mcda_matches(mat, qty, ph, moist, "000000")
            best_match = matches[0] if matches else None
            if best_match:
                total_co2_saved += best_match["projected_co2_saved_tons"]
                # parse money
                savings_str = best_match["estimated_cost_savings_usd"].replace("$", "").replace(",", "")
                total_savings += float(savings_str)

            stream_reports.append({
                "stream": mat,
                "volume_tons": qty,
                "best_synergy_partner": best_match["partner_company"] if best_match else "N/A",
                "target_application": best_match["target_application"] if best_match else "N/A",
                "mcda_score": best_match["overall_mcda_match_score"] if best_match else "N/A",
                "co2_abatement_tons": best_match["projected_co2_saved_tons"] if best_match else 0.0
            })

        report = {
            "audit_title": f"Industrial Symbiosis & Circularity Audit - {facility}",
            "aggregate_metrics": {
                "total_byproduct_diverted_tons": total_tons,
                "projected_annual_co2_abatement_tons": round(total_co2_saved, 1),
                "projected_economic_value_unlocked_usd": f"${total_savings:,.2f}",
                "landfill_diversion_rate": "100.0%"
            },
            "stream_evaluations": stream_reports
        }

        return {
            "content": [
                {
                    "type": "text",
                    "text": json.dumps(report, indent=2)
                }
            ]
        }

    else:
        raise ValueError(f"Unknown tool: {name}")

def main():
    """Main JSON-RPC 2.0 loop over stdin / stdout"""
    while True:
        line = sys.stdin.readline()
        if not line:
            break
        
        line = line.strip()
        if not line:
            continue

        try:
            req = json.loads(line)
        except Exception:
            continue

        req_id = req.get("id")
        method = req.get("method")
        params = req.get("params", {})

        # Handle MCP Methods
        if method == "initialize":
            res = {
                "jsonrpc": "2.0",
                "id": req_id,
                "result": {
                    "protocolVersion": MCP_PROTOCOL_VERSION,
                    "capabilities": {
                        "tools": {
                            "listChanged": False
                        }
                    },
                    "serverInfo": {
                        "name": "genesis-symbiosis-mcp",
                        "version": "1.0.0"
                    }
                }
            }
            sys.stdout.write(json.dumps(res) + "\n")
            sys.stdout.flush()

        elif method == "notifications/initialized":
            # Client notification acknowledgement
            pass

        elif method == "ping":
            res = {"jsonrpc": "2.0", "id": req_id, "result": {}}
            sys.stdout.write(json.dumps(res) + "\n")
            sys.stdout.flush()

        elif method == "tools/list":
            res = {
                "jsonrpc": "2.0",
                "id": req_id,
                "result": {
                    "tools": TOOLS
                }
            }
            sys.stdout.write(json.dumps(res) + "\n")
            sys.stdout.flush()

        elif method == "tools/call":
            tool_name = params.get("name")
            tool_args = params.get("arguments", {})
            try:
                result = handle_call_tool(tool_name, tool_args)
                res = {
                    "jsonrpc": "2.0",
                    "id": req_id,
                    "result": result
                }
            except Exception as e:
                res = {
                    "jsonrpc": "2.0",
                    "id": req_id,
                    "error": {
                        "code": -32603,
                        "message": str(e)
                    }
                }
            sys.stdout.write(json.dumps(res) + "\n")
            sys.stdout.flush()

        else:
            if req_id is not None:
                res = {
                    "jsonrpc": "2.0",
                    "id": req_id,
                    "error": {
                        "code": -32601,
                        "message": f"Method '{method}' not found"
                    }
                }
                sys.stdout.write(json.dumps(res) + "\n")
                sys.stdout.flush()

if __name__ == "__main__":
    main()
