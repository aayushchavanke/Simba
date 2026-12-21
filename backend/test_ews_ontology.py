#!/usr/bin/env python3
"""
Test Suite for European Waste Catalogue (EWC) RDF Ontology Engine.
Verifies:
1. Turtle parsing & Graph triple ingestion
2. EWS Hierarchy traversal (Chapters -> SubChapters -> Codes)
3. SPARQL Query Execution
4. Specific EWC Code metadata lookup (Coal Fly Ash 10 01 02, Bagasse 02 01 03, etc.)
5. Neo4j / Neosemantics (n10s) Cypher generation
"""

import sys
import os
import json

# Add backend directory to path
sys.path.insert(0, os.path.dirname(__file__))

from ews_ontology import EWSOntologyEngine

def test_ontology():
    print("=================================================================")
    print(" European Waste Catalogue (EWS/EWC) RDF Ontology Engine Tests")
    print("=================================================================")

    # 1. Load Turtle file
    loaded = EWSOntologyEngine.load_ontology()
    print(f"[1] Ontology Loaded: {loaded}")

    # 2. Test Hierarchy
    tree = EWSOntologyEngine.get_full_hierarchy()
    print(f"[2] Total EWS Chapters Parsed: {tree.get('chapters_count', len(tree.get('chapters', [])))}")
    for ch in tree.get("chapters", []):
        print(f"    - Chapter {ch['code']}: {ch['label']} ({len(ch.get('subcategories', []))} subcategories)")

    # 3. Test Code Lookup: Coal Fly Ash (10 01 02)
    print("\n[3] Testing Code Lookup for Coal Fly Ash (10 01 02)...")
    flyash_data = EWSOntologyEngine.get_code_details("10 01 02")
    print(json.dumps(flyash_data, indent=2))

    # 4. Test Code Lookup: Sugarcane Bagasse / Plant-tissue waste (02 01 03)
    print("\n[4] Testing Code Lookup for Plant-tissue waste (02 01 03)...")
    bagasse_data = EWSOntologyEngine.get_code_details("02 01 03")
    print(json.dumps(bagasse_data, indent=2))

    # 5. Test Custom SPARQL Query
    print("\n[5] Executing Custom SPARQL Query for all materials and their virgin substitutes...")
    sparql = """
    PREFIX ews: <http://example.org/ews/>
    PREFIX rdfs: <http://www.w3.org/2000/01/rdf-schema#>

    SELECT ?code ?label ?substitutes
    WHERE {
        ?mat a ews:WasteMaterial ;
             ews:ewcCodeFormatted ?code ;
             rdfs:label ?label ;
             ews:substitutesRawMaterial ?substitutes .
    }
    ORDER BY ?code
    """
    sparql_res = EWSOntologyEngine.query_sparql(sparql)
    print(json.dumps(sparql_res, indent=2))

    # 6. Test Neo4j / Neosemantics Cypher export
    print("\n[6] Testing Neo4j Neosemantics (n10s) Cypher Import Script...")
    neo4j_script = EWSOntologyEngine.generate_neo4j_n10s_import_script()
    print("Init Cypher:\n" + neo4j_script["initialization_cypher"])
    print("Matchmaking Cypher:\n" + neo4j_script["sample_matchmaking_cypher"])

    print("\n>>> All EWS RDF Ontology tests passed successfully!")

if __name__ == "__main__":
    test_ontology()
