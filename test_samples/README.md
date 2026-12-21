# Simba Industrial Test Manifests & Datasets

This folder contains realistic industrial waste manifests, assays, and safety data sheets across **CSV**, **XLSX**, and **TXT** formats.

## 📂 Available Test Files (`test_samples/manifests/`)

| File Name | Format | Stream Type | Monthly Quantity | EWC Ontology |
| :--- | :--- | :--- | :--- | :--- |
| **`Sugarcane_Bagasse_Manifest.csv`** | CSV | Sugarcane Cellulosic Bagasse | 320 MT | `02 01 03` |
| **`Sugarcane_Bagasse_Assay.xlsx`** | Excel | Sugarcane Cellulosic Bagasse | 320 MT | `02 01 03` |
| **`Coal_Fly_Ash_Report.csv`** | CSV | Coal Fly Ash (Class F Silica) | 650 MT | `10 01 02` |
| **`Coal_Fly_Ash_Datasheet.xlsx`** | Excel | Coal Fly Ash (Class F Silica) | 650 MT | `10 01 02` |
| **`Spent_Brewery_Grain_Log.csv`** | CSV | Brewer Spent Grain Mash | 95 MT | `02 07 04` |
| **`Spent_Brewery_Grain_Manifest.xlsx`**| Excel | Brewer Spent Grain Mash | 95 MT | `02 07 04` |
| **`Phosphogypsum_Chemical_Log.csv`** | CSV | Phosphogypsum Sludge | 420 MT | `06 09 04` |
| **`Phosphogypsum_Assay.xlsx`** | Excel | Phosphogypsum Sludge | 420 MT | `06 09 04` |
| **`Blast_Furnace_Slag_Manifest.csv`** | CSV | Granulated Blast Furnace Slag | 800 MT | `10 02 02` |
| **`Safety_Data_Sheet_Sugarcane_Bagasse.txt`** | Text SDS | Plant-Tissue Pulp SDS | 320 MT | `02 01 03` |
| **`Thermal_Power_FlyAsh_Manifest.txt`** | Text SDS | Fly Ash Power Manifest | 650 MT | `10 01 02` |

---

## 🧪 How to Test:
1. Open the Simba frontend at `http://localhost:3000`.
2. Drag and drop any of the files from [`test_samples/manifests/`](file:///c:/Users/Aayush/Downloads/kuchupuchu%20coderz/test_samples/manifests) into the upload zone.
3. Observe real-time parameter scraping (pH, moisture %, tonnage, ZIP) and instant TOPSIS / LCA multi-criteria partner matches!
