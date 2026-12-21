import sys
import os
import uuid
from typing import List

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from models import (
    ResourceCreate, 
    SynergyMatch, 
    MCDACriteriaBreakdown, 
    EconomicLedger, 
    EnvironmentalLCA
)

class MockMCDAEngine:
    """
    Simba TOPSIS & Life Cycle Assessment (LCA) Decision Engine.
    Configured for Indian Industrial Manufacturing Ecosystems (Currency: INR ₹).
    Equations:
    1. Net Savings (₹) = (Virgin Cost + Waste Disposal Avoided) - (Freight Cost + Processing Cost)
    2. Net CO2 Reduction (tCO2e) = Virgin Emissions - (Transport Emissions + Secondary Processing Emissions)
    """

    MATCH_CATALOG = [
        {
            "match_keywords": ["bagasse", "sugarcane", "biomass", "cellulose", "fiber", "pulp"],
            "partner_company": "BioPack India Green Packaging Pvt Ltd",
            "target_application": "Biodegradable Molded Pulp Packaging & Tableware",
            "target_industry": "Sustainable Packaging Manufacturing",
            "ewc_code": "02 01 03",
            "base_distance_km": 42.5,
            # INR Per ton economics
            "virgin_cost_per_ton_inr": 9800.0,      # Virgin wood pulp / polystyrene equivalent
            "disposal_fee_per_ton_inr": 2800.0,     # Landfill/tipping fee avoidance
            "transport_rate_per_ton_km_inr": 18.5,  # Indian freight haulage rate ₹/ton-km
            "processing_cost_per_ton_inr": 3100.0,  # Pulping & fiber preparation
            # LCA metrics
            "virgin_emissions_factor": 2.45,
            "transport_emissions_factor": 0.00012,
            "processing_emissions_factor": 0.35,
            "path": "Thermo-mechanical pulping -> Molded fiber thermoforming (replaces expanded polystyrene)"
        },
        {
            "match_keywords": ["fly ash", "ash", "slag", "silica", "pozzolan", "coal"],
            "partner_company": "Apex Ultratech Green Cements Ltd",
            "target_application": "Supplementary Cementitious Material (PPC 40% Pozzolana Blend)",
            "target_industry": "Infrastructure & Ready-Mix Concrete",
            "ewc_code": "10 01 02",
            "base_distance_km": 68.0,
            "virgin_cost_per_ton_inr": 7200.0,
            "disposal_fee_per_ton_inr": 2200.0,
            "transport_rate_per_ton_km_inr": 15.0,
            "processing_cost_per_ton_inr": 1800.0,
            "virgin_emissions_factor": 1.15,
            "transport_emissions_factor": 0.00012,
            "processing_emissions_factor": 0.12,
            "path": "Electrostatic air classification -> Direct clinker replacement blend (40% substitution)"
        },
        {
            "match_keywords": ["spent grain", "brewery", "yeast", "organic", "malt", "grain"],
            "partner_company": "NutraFeed Agri-Nutrition India",
            "target_application": "High-Protein Livestock Feed & Aquaculture Pellet",
            "target_industry": "Animal Nutrition & Dairy Farming",
            "ewc_code": "02 07 04",
            "base_distance_km": 28.3,
            "virgin_cost_per_ton_inr": 11500.0,
            "disposal_fee_per_ton_inr": 3500.0,
            "transport_rate_per_ton_km_inr": 20.0,
            "processing_cost_per_ton_inr": 3600.0,
            "virgin_emissions_factor": 1.70,
            "transport_emissions_factor": 0.00012,
            "processing_emissions_factor": 0.28,
            "path": "Low-temperature vacuum drying -> Pelletization (Direct alternative to imported soy meal)"
        },
        {
            "match_keywords": ["phosphogypsum", "gypsum", "calcium sulfate", "acid sludge"],
            "partner_company": "Titan Plasterboard & Infrastructure",
            "target_application": "Synthetic Gypsum Drywall Plasterboard & Soil Amendment",
            "target_industry": "Building Materials & Construction",
            "ewc_code": "17 08 02",
            "base_distance_km": 115.0,
            "virgin_cost_per_ton_inr": 5900.0,
            "disposal_fee_per_ton_inr": 2400.0,
            "transport_rate_per_ton_km_inr": 14.0,
            "processing_cost_per_ton_inr": 2100.0,
            "virgin_emissions_factor": 0.95,
            "transport_emissions_factor": 0.00012,
            "processing_emissions_factor": 0.18,
            "path": "Neutralization & washing -> Calcination into Stucco drywall plasterboard"
        },
        {
            "match_keywords": ["spent caustic", "sodium hydroxide", "alkali", "effluent"],
            "partner_company": "Bharat Chemical Recovery Systems",
            "target_application": "Pulp Delignification & Effluent Neutralization",
            "target_industry": "Paper & Chemical Processing",
            "ewc_code": "06 02 04",
            "base_distance_km": 54.0,
            "virgin_cost_per_ton_inr": 15500.0,
            "disposal_fee_per_ton_inr": 6200.0,
            "transport_rate_per_ton_km_inr": 24.0,
            "processing_cost_per_ton_inr": 4800.0,
            "virgin_emissions_factor": 2.10,
            "transport_emissions_factor": 0.00012,
            "processing_emissions_factor": 0.40,
            "path": "Filtration -> Wet air oxidation -> Makeup alkali for white liquor"
        }
    ]

    @classmethod
    def evaluate_matches(cls, resource_id: str, resource: ResourceCreate) -> List[SynergyMatch]:
        material_lower = resource.material_name.lower()
        qty = resource.quantity_tons or 100.0

        # Select matching candidate templates
        selected = []
        for item in cls.MATCH_CATALOG:
            if any(kw in material_lower for kw in item["match_keywords"]):
                selected.append(item)
                
        for item in cls.MATCH_CATALOG:
            if item not in selected:
                selected.append(item)
            if len(selected) == 3:
                break

        matches: List[SynergyMatch] = []

        for idx, template in enumerate(selected[:3]):
            dist = template["base_distance_km"]

            # -------------------------------------------------------------
            # Slide 10 - Equation 1: Economic Savings Gate in INR (₹)
            # -------------------------------------------------------------
            virgin_saved = round(qty * template["virgin_cost_per_ton_inr"], 2)
            disposal_avoided = round(qty * template["disposal_fee_per_ton_inr"], 2)
            transport_cost = round(qty * dist * template["transport_rate_per_ton_km_inr"], 2)
            processing_cost = round(qty * template["processing_cost_per_ton_inr"], 2)
            net_savings_inr = round((virgin_saved + disposal_avoided) - (transport_cost + processing_cost), 2)

            economic_ledger = EconomicLedger(
                virgin_material_cost_saved=virgin_saved,
                waste_disposal_avoided=disposal_avoided,
                transport_freight_cost=transport_cost,
                secondary_processing_cost=processing_cost,
                net_economic_savings=net_savings_inr
            )

            # -------------------------------------------------------------
            # Slide 10 - Equation 2: Life Cycle Carbon Abatement (tCO2e)
            # -------------------------------------------------------------
            virgin_co2 = round(qty * template["virgin_emissions_factor"], 2)
            transport_co2 = round(qty * dist * template["transport_emissions_factor"], 2)
            proc_co2 = round(qty * template["processing_emissions_factor"], 2)
            net_co2 = round(virgin_co2 - (transport_co2 + proc_co2), 2)

            environmental_lca = EnvironmentalLCA(
                virgin_extraction_emissions=virgin_co2,
                transport_emissions=transport_co2,
                secondary_processing_emissions=proc_co2,
                net_carbon_reduction_tco2e=net_co2
            )

            # TOPSIS multi-criteria suitability score
            chem_score = max(72.0, min(98.0, 96.0 - abs(resource.ph_level - 7.0) * 2.2 - (idx * 3.5)))
            logistics_score = max(60.0, min(96.0, 100.0 - (dist * 0.35)))
            carbon_score = max(75.0, min(99.0, 80.0 + (net_co2 / (qty * 2.0)) * 20.0))
            econ_score = max(65.0, min(97.0, 75.0 + (net_savings_inr / (qty * 8000.0)) * 18.0))

            overall = round(
                (chem_score * 0.35) + 
                (logistics_score * 0.25) + 
                (carbon_score * 0.25) + 
                (econ_score * 0.15), 
                1
            )
            topsis_closeness = round(min(0.98, max(0.65, overall / 100.0)), 3)

            # Automated Material Transfer Agreement / LOI Data in INR
            agreement_payload = {
                "agreement_reference": f"SIMBA-MTA-{uuid.uuid4().hex[:6].upper()}",
                "off_taker": template["partner_company"],
                "off_taker_industry": template["target_industry"],
                "supplier_stream": resource.material_name,
                "supplier_factory": resource.factory_name or "Industrial Supplier Facility",
                "ewc_code": template["ewc_code"],
                "allocated_volume_tons": qty,
                "destination_radius_km": dist,
                "projected_cost_reduction_inr": net_savings_inr,
                "certified_scope3_abatement_tco2e": net_co2,
                "chain_of_custody_status": "Pre-Validated / Ready for Execution",
                "governing_law": "Indian Circular Economy & Waste Exchange Guidelines"
            }

            matches.append(
                SynergyMatch(
                    id=f"syn-{uuid.uuid4().hex[:8]}",
                    rank=idx + 1,
                    partner_company=template["partner_company"],
                    target_application=template["target_application"],
                    target_industry=template["target_industry"],
                    ewc_code=template["ewc_code"],
                    overall_match_percentage=overall,
                    topsis_score=topsis_closeness,
                    distance_km=round(dist, 1),
                    projected_co2_saved_tons=net_co2,
                    estimated_cost_savings_inr=net_savings_inr,
                    economic_ledger=economic_ledger,
                    environmental_lca=environmental_lca,
                    mcda_breakdown=MCDACriteriaBreakdown(
                        chemical_compatibility_score=round(chem_score, 1),
                        logistics_score=round(logistics_score, 1),
                        carbon_abatement_score=round(carbon_score, 1),
                        economic_viability_score=round(econ_score, 1),
                    ),
                    suggested_symbiosis_path=template["path"],
                    material_transfer_agreement=agreement_payload
                )
            )

        matches.sort(key=lambda m: m.overall_match_percentage, reverse=True)
        for i, m in enumerate(matches):
            m.rank = i + 1
        return matches
