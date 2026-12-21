import os
import pandas as pd
import docx
from docx.shared import Inches, Pt, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.table import WD_TABLE_ALIGNMENT

OUTPUT_DIR = os.path.join(os.path.dirname(__file__), "manifests")
os.makedirs(OUTPUT_DIR, exist_ok=True)

def create_docx_manifest(filename, title, metadata, properties, reuse_options):
    doc = docx.Document()
    
    # Title
    p_title = doc.add_paragraph()
    run_title = p_title.add_run(f"INDUSTRIAL WASTE & CIRCULAR FEEDSTOCK MANIFEST\n{title}")
    run_title.bold = True
    run_title.font.size = Pt(16)
    p_title.alignment = WD_ALIGN_PARAGRAPH.CENTER
    
    doc.add_paragraph("=" * 60)
    
    # Section 1
    h1 = doc.add_heading("SECTION 1: PRODUCT & COMPANY IDENTIFICATION", level=1)
    for k, v in metadata.items():
        p = doc.add_paragraph()
        r_k = p.add_run(f"{k}: ")
        r_k.bold = True
        p.add_run(str(v))
        
    # Section 2 Table
    doc.add_heading("SECTION 2: PHYSICOCHEMICAL ASSAY & COMPOSITION", level=1)
    table = doc.add_table(rows=1, cols=2)
    table.alignment = WD_TABLE_ALIGNMENT.CENTER
    hdr_cells = table.rows[0].cells
    hdr_cells[0].text = "Parameter / Assay Metric"
    hdr_cells[1].text = "Verified Measured Value"
    for cell in hdr_cells:
        for p in cell.paragraphs:
            for r in p.runs:
                r.bold = True
                
    for k, v in properties.items():
        row_cells = table.add_row().cells
        row_cells[0].text = str(k)
        row_cells[1].text = str(v)
        
    # Section 3
    doc.add_heading("SECTION 3: RECOMMENDED SECONDARY USES & OFF-TAKE CHANNELS", level=1)
    for opt in reuse_options:
        doc.add_paragraph(f"• {opt}")
        
    doc.save(os.path.join(OUTPUT_DIR, filename))
    print(f"Generated DOCX: {filename}")

# 1. DOCX: Blast Furnace Slag
create_docx_manifest(
    "Blast_Furnace_Slag_Manifest.docx",
    "Granulated Blast Furnace Slag (GGBFS)",
    {
        "Material Name": "Granulated Blast Furnace Slag (GGBFS)",
        "Generating Facility": "Jamshedpur Integrated Steel Works",
        "Industry Sector": "Iron & Steel Metallurgy",
        "Dispatch Origin PIN": "831001",
        "EWC Catalogue Code": "10 02 02 (Blast furnace slag)"
    },
    {
        "Monthly Volume Available": "800 MT",
        "Acidity Profile": "10.5 pH",
        "Moisture Percentage": "4.5%",
        "Physical State": "Granulated Vitrified Silicate Sand",
        "Calcium Silicates (CaSiO3)": "42%",
        "Aluminosilicates (Al2O3-SiO2)": "34%",
        "Magnesium Oxide (MgO)": "10%"
    },
    [
        "High-Durability Marine Concrete & Sulfate-Resistant PPC Cement (65% Clinker Replacement)",
        "Engineered Road Sub-Base Aggregates for National Highway Infrastructure",
        "Geopolymer Concrete Precast Culverts & Paver Blocks"
    ]
)

# 2. DOCX: Coal Fly Ash
create_docx_manifest(
    "Coal_Fly_Ash_Specification.docx",
    "Coal Fly Ash (Class F Pozzolanic Silica)",
    {
        "Material Name": "Coal Fly Ash (Class F Silica)",
        "Generating Facility": "Bhilai Super Thermal Power Station",
        "Industry Sector": "Thermal Power Generation",
        "Dispatch Origin PIN": "492001",
        "EWC Catalogue Code": "10 01 02 (Coal fly ash)"
    },
    {
        "Monthly Volume Available": "650 MT",
        "Acidity Profile": "9.4 pH",
        "Moisture Percentage": "2.2%",
        "Physical State": "Dry Pozzolanic Powder (45μm particle size)",
        "Reactive Silicates (SiO2)": "58%",
        "Alumina (Al2O3)": "27%",
        "Iron Oxide (Fe2O3)": "8%"
    },
    [
        "Portland Pozzolana Cement (PPC) 40% Direct Clinker Substitution",
        "Autoclaved Aerated Concrete (AAC) Lightweight Building Blocks",
        "Alkali-Activated Geopolymer Structural Pavers"
    ]
)

# 3. DOCX: Spent Brewery Grain
create_docx_manifest(
    "Spent_Brewery_Grain_Datasheet.docx",
    "Brewer Spent Grain (High Protein Mash)",
    {
        "Material Name": "Brewer Spent Grain (High Protein Mash)",
        "Generating Facility": "Bangalore Craft Brewery Ltd",
        "Industry Sector": "Brewing, Malting & Distillation",
        "Dispatch Origin PIN": "560025",
        "EWC Catalogue Code": "02 07 04 (Brewing spent grains)"
    },
    {
        "Monthly Volume Available": "180 MT",
        "Acidity Profile": "5.8 pH",
        "Moisture Percentage": "64.0%",
        "Physical State": "Damp Organic Spent Mash (High Moisture Cake)",
        "Crude Protein": "28%",
        "Dietary Fiber": "46%",
        "Beta-Glucan": "Organic Biopolymers"
    },
    [
        "High-Protein Livestock Feed & Dairy Nutrition Pellets (Soy Meal Replacement)",
        "Anaerobic Digestion for Compressed Bio-Gas (CBG / Biomethane)",
        "Organic Mushroom Substrate & Soil Compost"
    ]
)

# 4. DOCX: Phosphogypsum
create_docx_manifest(
    "Phosphogypsum_Chemical_Report.docx",
    "Phosphogypsum (Calcium Sulfate Dihydrate)",
    {
        "Material Name": "Phosphogypsum (Calcium Sulfate Dihydrate)",
        "Generating Facility": "Gujarat Chemical & Fertilizer Complex",
        "Industry Sector": "Phosphoric Acid & Fertilizers",
        "Dispatch Origin PIN": "382010",
        "EWC Catalogue Code": "06 09 04 (Phosphorus reaction waste)"
    },
    {
        "Monthly Volume Available": "420 MT",
        "Acidity Profile": "3.2 pH",
        "Moisture Percentage": "22.0%",
        "Physical State": "Crystalline Dihydrate Cake (CaSO4·2H2O)",
        "Calcium Sulfate Dihydrate": "93%",
        "Residual Phosphates": "1.2%",
        "Free Moisture": "22.0%"
    },
    [
        "Synthetic Gypsum Drywall Plasterboards & Acoustic Ceiling Tiles",
        "Cement Retarder replacing Mined Natural Mineral Gypsum",
        "Sodic Agricultural Soil Reclamation & Calcium Amendment"
    ]
)

# 5. DOCX: Sugarcane Bagasse
create_docx_manifest(
    "Sugarcane_Bagasse_Assay.docx",
    "Sugarcane Bagasse (Cellulosic Pulp Feedstock)",
    {
        "Material Name": "Sugarcane Bagasse (Cellulosic Pulp)",
        "Generating Facility": "Satara Agro-Refinery Unit #4",
        "Industry Sector": "Sugar Refining & Bio-Ethanol",
        "Dispatch Origin PIN": "411001",
        "EWC Catalogue Code": "02 01 03 (Plant-tissue biomass)"
    },
    {
        "Monthly Volume Available": "320 MT",
        "Acidity Profile": "6.4 pH",
        "Moisture Percentage": "46.0%",
        "Physical State": "Fibrous Biomass Cake (Lignocellulosic Fiber)",
        "Cellulose Content": "48%",
        "Hemicellulose": "24%",
        "Lignin": "20%"
    },
    [
        "Biodegradable Molded Pulp Food Packaging & Tableware",
        "Cellulosic Corrugated Packaging & Paper Board",
        "Natural Lignocellulosic Reinforcement for Automotive Bio-Composites"
    ]
)

# Also generate standard CSV and XLSX
# 1. Sugarcane Bagasse CSV/XLSX
bagasse_data = {
    "Stream_Identifier": ["Sugarcane Bagasse (Cellulosic Fiber Pulp)"],
    "Monthly_Quantity_Tons": [320.0],
    "Acidity_pH": [6.4],
    "Moisture_Percent": [46.0],
    "Origin_Pincode": ["411001"],
    "Facility_Name": ["Satara Agro-Refinery Unit #4"],
    "Industry_Sector": ["Sugar Refining & Bio-Ethanol"],
    "EWC_Catalogue_Code": ["02 01 03"],
}
pd.DataFrame(bagasse_data).to_csv(os.path.join(OUTPUT_DIR, "Sugarcane_Bagasse_Manifest.csv"), index=False)
pd.DataFrame(bagasse_data).to_excel(os.path.join(OUTPUT_DIR, "Sugarcane_Bagasse_Assay.xlsx"), index=False)

# 2. Fly Ash CSV/XLSX
flyash_data = {
    "Material_Name": ["Coal Fly Ash (Class F Pozzolanic Silica)"],
    "Quantity_MT": [650.0],
    "pH_Level": [9.4],
    "Moisture_Percentage": [2.2],
    "Location_ZIP": ["492001"],
    "Power_Plant": ["Bhilai Super Thermal Power Station"],
    "Industry_Type": ["Thermal Power & Utilities"],
    "EWC_Code": ["10 01 02"],
}
pd.DataFrame(flyash_data).to_csv(os.path.join(OUTPUT_DIR, "Coal_Fly_Ash_Report.csv"), index=False)
pd.DataFrame(flyash_data).to_excel(os.path.join(OUTPUT_DIR, "Coal_Fly_Ash_Datasheet.xlsx"), index=False)

# 3. Slag CSV
slag_data = {
    "Material_Description": ["Granulated Blast Furnace Slag (GGBFS)"],
    "Quantity_Tons": [800.0],
    "pH": [10.5],
    "Moisture_Percent": [4.5],
    "Location_Code": ["831001"],
    "Plant": ["Jamshedpur Integrated Steel Works"],
    "Industry": ["Iron & Steel Metallurgy"],
    "EWC": ["10 02 02"]
}
pd.DataFrame(slag_data).to_csv(os.path.join(OUTPUT_DIR, "Blast_Furnace_Slag_Manifest.csv"), index=False)

# 4. Spent Grain CSV/XLSX
spentgrain_data = {
    "Product_Name": ["Brewer Spent Grain (High-Protein Mash)"],
    "Net_Tonnage": [180.0],
    "pH_Reading": [5.8],
    "Moisture_Content": [64.0],
    "ZIP_Code": ["560025"],
    "Brewery_Name": ["Bangalore Craft Brewery Ltd"],
    "Sector": ["Brewing, Malting & Distillation"],
    "EWC_Code": ["02 07 04"]
}
pd.DataFrame(spentgrain_data).to_csv(os.path.join(OUTPUT_DIR, "Spent_Brewery_Grain_Log.csv"), index=False)
pd.DataFrame(spentgrain_data).to_excel(os.path.join(OUTPUT_DIR, "Spent_Brewery_Grain_Manifest.xlsx"), index=False)

print("All sample manifests (DOCX, CSV, XLSX) generated successfully!")
