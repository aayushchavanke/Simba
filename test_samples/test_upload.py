import urllib.request
import json
import uuid

def test_file_upload(file_name):
    url = "http://localhost:8000/api/upload-document"
    file_path = f"test_samples/manifests/{file_name}"
    boundary = f"----Boundary{uuid.uuid4().hex}"
    
    with open(file_path, "rb") as f:
        file_bytes = f.read()

    header = (
        f"--{boundary}\r\n"
        f"Content-Disposition: form-data; name=\"file\"; filename=\"{file_name}\"\r\n"
        f"Content-Type: application/octet-stream\r\n\r\n"
    ).encode("utf-8")
    
    footer = f"\r\n--{boundary}--\r\n".encode("utf-8")
    payload = header + file_bytes + footer

    req = urllib.request.Request(
        url,
        data=payload,
        headers={"Content-Type": f"multipart/form-data; boundary={boundary}"}
    )

    with urllib.request.urlopen(req) as resp:
        data = json.loads(resp.read())
        print(f"[OK] [{file_name}] Upload Success:")
        print(f"   - Material Extracted: {data['extracted_resource']['material_name']}")
        print(f"   - Quantity: {data['extracted_resource']['quantity_tons']} MT")
        print(f"   - EWC Code: {data['extracted_resource']['ewc_code']}")
        print(f"   - Synergy Matches: {len(data['synergy_matches'])} partners found\n")

if __name__ == "__main__":
    test_file_upload("Sugarcane_Bagasse_Manifest.csv")
    test_file_upload("Coal_Fly_Ash_Datasheet.xlsx")
    test_file_upload("Spent_Brewery_Grain_Log.csv")
