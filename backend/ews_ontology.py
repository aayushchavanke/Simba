import os
import re
from typing import Dict, List, Any, Optional

try:
    import rdflib
    from rdflib import Graph, Namespace, RDF, RDFS, OWL, URIRef, Literal
    from rdflib.plugins.sparql import prepareQuery
    HAS_RDFLIB = True
except ImportError:
    HAS_RDFLIB = False

ONTOLOGY_FILE_PATH = os.path.join(os.path.dirname(__file__), "ontology", "ews_ontology.ttl")

EWS_NAMESPACE = "http://example.org/ews/"
IEO_NAMESPACE = "http://example.org/ieo/"

class EWSOntologyEngine:
    """
    European Waste Catalogue (EWC) / European Waste System (EWS) RDF Ontology Engine.
    Implements:
    - RDF graph parsing & SPARQL querying (via rdflib)
    - Hierarchical Chapter -> SubChapter -> Material Code navigation
    - Semantic material lookup, chemical property retrieval & symbiosis matchmaking
    - Neo4j / Neosemantics (n10s) Cypher mapping generation
    """

    _graph = None
    _tree_cache = None

    @classmethod
    def get_graph(cls):
        if cls._graph is None:
            cls.load_ontology()
        return cls._graph

    @classmethod
    def load_ontology(cls, file_path: Optional[str] = None) -> bool:
        target_path = file_path or ONTOLOGY_FILE_PATH
        if not os.path.exists(target_path):
            return False

        if HAS_RDFLIB:
            g = Graph()
            try:
                g.parse(target_path, format="turtle")
                cls._graph = g
                cls._tree_cache = None
                return True
            except Exception as e:
                print(f"[EWSOntologyEngine] Failed to parse RDF with rdflib: {e}")
                return False
        return True

    @classmethod
    def query_sparql(cls, query_str: str) -> List[Dict[str, Any]]:
        """
        Execute an arbitrary SPARQL query against the loaded EWS RDF graph.
        """
        if not HAS_RDFLIB:
            return [{"error": "rdflib not installed in Python environment"}]

        g = cls.get_graph()
        if not g:
            return [{"error": "RDF graph not loaded"}]

        try:
            results = g.query(query_str)
            output = []
            for row in results:
                row_dict = {}
                for var in results.vars:
                    val = row[var]
                    row_dict[str(var)] = str(val) if val is not None else None
                output.append(row_dict)
            return output
        except Exception as e:
            return [{"error": str(e)}]

    @classmethod
    def get_full_hierarchy(cls) -> Dict[str, Any]:
        """
        Returns full EWS hierarchical classification tree:
        Chapters (2-digit) -> SubChapters (4-digit) -> Waste Materials (6-digit)
        """
        if cls._tree_cache:
            return cls._tree_cache

        sparql_query = """
        PREFIX ews: <http://example.org/ews/>
        PREFIX rdfs: <http://www.w3.org/2000/01/rdf-schema#>
        PREFIX rdf: <http://www.w3.org/1999/02/22-rdf-syntax-ns#>
        PREFIX ieo: <http://example.org/ieo/>

        SELECT ?chap ?chapLabel ?chapCode ?sub ?subLabel ?subCode ?mat ?matLabel ?matCode ?physState ?substitutes
        WHERE {
            ?chap rdf:type ews:WasteCategory ;
                  rdfs:label ?chapLabel .
            OPTIONAL { ?chap ews:ewcCodeFormatted ?chapCode }
            
            ?sub rdf:type ews:WasteSubCategory ;
                 rdfs:subClassOf ?chap ;
                 rdfs:label ?subLabel .
            OPTIONAL { ?sub ews:ewcCodeFormatted ?subCode }
            
            ?mat rdf:type ews:WasteMaterial ;
                 rdfs:subClassOf ?sub ;
                 rdfs:label ?matLabel .
            OPTIONAL { ?mat ews:ewcCodeFormatted ?matCode }
            OPTIONAL { ?mat ews:hasPhysicalState ?physState }
            OPTIONAL { ?mat ews:substitutesRawMaterial ?substitutes }
        }
        ORDER BY ?chapCode ?subCode ?matCode
        """

        if HAS_RDFLIB and cls.get_graph() is not None:
            results = cls.query_sparql(sparql_query)
            chapters_map = {}

            for row in results:
                chap_code = row.get("chapCode") or "XX"
                chap_label = row.get("chapLabel") or "Unknown Category"
                sub_code = row.get("subCode") or "XX XX"
                sub_label = row.get("subLabel") or "Unknown Subcategory"
                mat_code = row.get("matCode") or "XX XX XX"
                mat_label = row.get("matLabel") or "Unknown Material"
                phys_state = row.get("physState")
                substitutes = row.get("substitutes")

                if chap_code not in chapters_map:
                    chapters_map[chap_code] = {
                        "code": chap_code,
                        "label": chap_label,
                        "subcategories": {}
                    }

                sub_map = chapters_map[chap_code]["subcategories"]
                if sub_code not in sub_map:
                    sub_map[sub_code] = {
                        "code": sub_code,
                        "label": sub_label,
                        "materials": []
                    }

                # Retrieve properties for this material
                mat_entry = {
                    "code": mat_code,
                    "label": mat_label,
                    "physical_state": phys_state,
                    "substitutes_virgin_feedstock": substitutes,
                    "uri": row.get("mat")
                }
                
                # Check if already added
                if not any(m["code"] == mat_code for m in sub_map[sub_code]["materials"]):
                    sub_map[sub_code]["materials"].append(mat_entry)

            # Format into clean JSON list
            tree = []
            for c_k in sorted(chapters_map.keys()):
                c_val = chapters_map[c_k]
                subs = []
                for s_k in sorted(c_val["subcategories"].keys()):
                    s_val = c_val["subcategories"][s_k]
                    subs.append({
                        "code": s_val["code"],
                        "label": s_val["label"],
                        "materials": s_val["materials"]
                    })
                tree.append({
                    "code": c_val["code"],
                    "label": c_val["label"],
                    "subcategories": subs
                })

            cls._tree_cache = {"chapters_count": len(tree), "chapters": tree}
            return cls._tree_cache

        # Fallback static structure if rdflib isn't available
        return cls._get_static_fallback_tree()

    @classmethod
    def get_code_details(cls, code: str) -> Optional[Dict[str, Any]]:
        """
        Retrieves complete ontology details for a specific 6-digit EWC code (e.g. '10 01 02' or '100102').
        """
        clean_code = code.replace(" ", "").strip()
        formatted_code = f"{clean_code[:2]} {clean_code[2:4]} {clean_code[4:6]}" if len(clean_code) == 6 else code.strip()

        sparql_query = f"""
        PREFIX ews: <http://example.org/ews/>
        PREFIX rdfs: <http://www.w3.org/2000/01/rdf-schema#>
        PREFIX rdf: <http://www.w3.org/1999/02/22-rdf-syntax-ns#>
        PREFIX ieo: <http://example.org/ieo/>
        PREFIX xsd: <http://www.w3.org/2001/XMLSchema#>

        SELECT ?mat ?matLabel ?subCode ?subLabel ?chapCode ?chapLabel ?physState ?phMin ?phMax ?origin ?substitutes
        WHERE {{
            ?mat rdf:type ews:WasteMaterial ;
                 ews:ewcCodeFormatted "{formatted_code}" ;
                 rdfs:label ?matLabel ;
                 rdfs:subClassOf ?sub .
            ?sub rdfs:label ?subLabel ;
                 rdfs:subClassOf ?chap .
            OPTIONAL {{ ?sub ews:ewcCodeFormatted ?subCode }}
            ?chap rdfs:label ?chapLabel .
            OPTIONAL {{ ?chap ews:ewcCodeFormatted ?chapCode }}
            OPTIONAL {{ ?mat ews:hasPhysicalState ?physState }}
            OPTIONAL {{ ?mat ews:typicalPhMin ?phMin }}
            OPTIONAL {{ ?mat ews:typicalPhMax ?phMax }}
            OPTIONAL {{ ?mat ews:originatesFromIndustry ?origin }}
            OPTIONAL {{ ?mat ews:substitutesRawMaterial ?substitutes }}
        }}
        """

        if HAS_RDFLIB and cls.get_graph() is not None:
            res = cls.query_sparql(sparql_query)
            if not res or "error" in res[0]:
                return cls._get_static_code_fallback(formatted_code)

            r = res[0]
            mat_uri = r.get("mat")

            # Query chemical properties
            chem_query = f"""
            PREFIX ews: <http://example.org/ews/>
            SELECT ?prop WHERE {{ <{mat_uri}> ews:hasChemicalProperty ?prop . }}
            """
            chem_res = cls.query_sparql(chem_query)
            chem_props = [c.get("prop") for c in chem_res if c.get("prop")]

            # Query target symbiosis applications
            app_query = f"""
            PREFIX ews: <http://example.org/ews/>
            PREFIX rdfs: <http://www.w3.org/2000/01/rdf-schema#>
            PREFIX ieo: <http://example.org/ieo/>

            SELECT ?app ?appLabel ?targetInd ?transform ?co2
            WHERE {{
                <{mat_uri}> ews:suitableForApplication ?app .
                ?app rdfs:label ?appLabel .
                OPTIONAL {{ ?app ieo:targetIndustry ?targetInd }}
                OPTIONAL {{ ?app ieo:transformationProcess ?transform }}
                OPTIONAL {{ ?app ieo:averageCo2AbatementPerTon ?co2 }}
            }}
            """
            app_res = cls.query_sparql(app_query)
            apps = []
            for a in app_res:
                apps.append({
                    "application_name": a.get("appLabel"),
                    "target_industry": a.get("targetInd"),
                    "transformation_route": a.get("transform"),
                    "co2_abatement_factor": float(a.get("co2") or 1.0)
                })

            return {
                "ewc_code": formatted_code,
                "material_name": r.get("matLabel"),
                "rdf_uri": mat_uri,
                "hierarchy": {
                    "chapter": {
                        "code": r.get("chapCode"),
                        "label": r.get("chapLabel")
                    },
                    "subchapter": {
                        "code": r.get("subCode"),
                        "label": r.get("subLabel")
                    }
                },
                "physical_state": r.get("physState"),
                "ph_range": {
                    "min": float(r.get("phMin")) if r.get("phMin") else None,
                    "max": float(r.get("phMax")) if r.get("phMax") else None
                },
                "originating_industry": r.get("origin"),
                "virgin_material_substitutes": r.get("substitutes"),
                "chemical_properties": chem_props,
                "symbiosis_applications": apps
            }

        return cls._get_static_code_fallback(formatted_code)

    @classmethod
    def generate_neo4j_n10s_import_script(cls) -> Dict[str, Any]:
        """
        Generates Neo4j Neosemantics (n10s) cypher commands to configure and import
        the EWS ontology directly into a live Neo4j instance.
        """
        cypher_init = """// 1. Create unique constraint for Neo4j Resource URIs
CREATE CONSTRAINT n10s_unique_uri FOR (r:Resource) REQUIRE r.uri IS UNIQUE;

// 2. Initialize Neosemantics (n10s) graph configuration
CALL n10s.graphconfig.init({
  handleVocabUris: "SHORTEN",
  handleMultival: "ARRAY",
  keepLangTag: false
});

// 3. Import the EWS Turtle Ontology from URL or File
CALL n10s.rdf.import.fetch("file:///var/lib/neo4j/import/ews_ontology.ttl", "Turtle");
"""

        cypher_match_query = """// Query: Match industrial waste stream to off-taker application via EWS Ontology
MATCH (m:ews__WasteMaterial {ews__ewcCodeFormatted: "10 01 02"})
MATCH (m)-[:ews__suitableForApplication]->(app:ews__SymbiosisApplication)
MATCH (m)-[:rdfs__subClassOf]->(sub:ews__WasteSubCategory)-[:rdfs__subClassOf]->(chap:ews__WasteCategory)
RETURN m.rdfs__label AS Material,
       chap.rdfs__label AS Chapter,
       sub.rdfs__label AS SubCategory,
       app.rdfs__label AS TargetApplication,
       app.ieo__targetIndustry AS TargetIndustry,
       app.ieo__averageCo2AbatementPerTon AS CO2AbatementFactor;
"""

        return {
            "n10s_plugin": "Neosemantics for Neo4j",
            "rdf_standard": "W3C RDF 1.1 (Turtle format)",
            "initialization_cypher": cypher_init,
            "sample_matchmaking_cypher": cypher_match_query,
            "ontology_file": "ews_ontology.ttl"
        }

    @classmethod
    def get_raw_turtle(cls) -> str:
        """Returns the raw Turtle content."""
        if os.path.exists(ONTOLOGY_FILE_PATH):
            with open(ONTOLOGY_FILE_PATH, "r", encoding="utf-8") as f:
                return f.read()
        return "# EWS Ontology file not found"

    @classmethod
    def _get_static_fallback_tree(cls) -> Dict[str, Any]:
        """Static representation when rdflib is not present."""
        return {
            "chapters_count": 4,
            "chapters": [
                {
                    "code": "02",
                    "label": "Wastes from agriculture, horticulture, forestry and food processing",
                    "subcategories": [
                        {
                            "code": "02 01",
                            "label": "Wastes from agriculture, horticulture, aquaculture, forestry",
                            "materials": [{"code": "02 01 03", "label": "Plant-tissue waste", "physical_state": "Solid / Fibrous Biomass"}]
                        },
                        {
                            "code": "02 07",
                            "label": "Wastes from beverage production",
                            "materials": [{"code": "02 07 04", "label": "Materials unsuitable for consumption or processing", "physical_state": "Wet Mash / Slurry"}]
                        }
                    ]
                },
                {
                    "code": "06",
                    "label": "Wastes from inorganic chemical processes",
                    "subcategories": [
                        {
                            "code": "06 02",
                            "label": "Wastes from the MFSU of bases",
                            "materials": [{"code": "06 02 04", "label": "Sodium and potassium hydroxide", "physical_state": "Liquid / Aqueous Effluent"}]
                        },
                        {
                            "code": "06 09",
                            "label": "Wastes from phosphorus chemicals",
                            "materials": [{"code": "06 09 04", "label": "Calcium-based reaction wastes", "physical_state": "Damp Cake / Powder"}]
                        }
                    ]
                },
                {
                    "code": "10",
                    "label": "Wastes from thermal processes",
                    "subcategories": [
                        {
                            "code": "10 01",
                            "label": "Wastes from power stations and combustion plants",
                            "materials": [{"code": "10 01 02", "label": "Coal fly ash", "physical_state": "Fine Powder"}]
                        },
                        {
                            "code": "10 02",
                            "label": "Wastes from iron and steel industry",
                            "materials": [{"code": "10 02 02", "label": "Unprocessed slag", "physical_state": "Granular / Glassy Aggregate"}]
                        },
                        {
                            "code": "10 13",
                            "label": "Wastes from manufacture of glass & lime",
                            "materials": [{"code": "10 13 04", "label": "Wastes from calcination and hydration of lime", "physical_state": "Fine Slurry / Sludge"}]
                        }
                    ]
                },
                {
                    "code": "17",
                    "label": "Construction and demolition wastes",
                    "subcategories": [
                        {
                            "code": "17 08",
                            "label": "Gypsum-based construction material",
                            "materials": [{"code": "17 08 02", "label": "Gypsum-based construction materials", "physical_state": "Solid Panels / Crushed Core"}]
                        }
                    ]
                }
            ]
        }

    @classmethod
    def _get_static_code_fallback(cls, formatted_code: str) -> Dict[str, Any]:
        return {
            "ewc_code": formatted_code,
            "material_name": "EWC Classified Material",
            "rdf_uri": f"http://example.org/ews/Code_{formatted_code.replace(' ', '_')}",
            "hierarchy": {
                "chapter": {"code": formatted_code[:2], "label": "EWS Industry Chapter"},
                "subchapter": {"code": formatted_code[:5], "label": "EWS SubCategory"}
            },
            "chemical_properties": ["Silicates", "Inorganic Residue"],
            "symbiosis_applications": [
                {
                    "application_name": "Secondary Feedstock Re-utilization",
                    "target_industry": "Sustainable Manufacturing",
                    "transformation_route": "Direct industrial substitution",
                    "co2_abatement_factor": 1.2
                }
            ]
        }
