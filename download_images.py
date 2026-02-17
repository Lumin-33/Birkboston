import os
import pandas as pd # type: ignore
import requests # type: ignore

# Charge le fichier CSV exporté de Supabase
df = pd.read_csv('produits.csv')

# Dossier de destination
output_dir = 'images_catalogue'
os.makedirs(output_dir, exist_ok=True)

# CSV recap (optionnel)
recap_csv = []

for idx, row in df.iterrows():
    img_url = row['image_url']
    prod_id = row['id']
    name = row['name']
    # Nom de fichier : {id}.jpg (ou l'extension trouvée)
    ext = os.path.splitext(img_url)[1].split('?')[0] or '.jpg'
    filename = f"{prod_id}{ext}"
    filepath = os.path.join(output_dir, filename)

    try:
        r = requests.get(img_url, timeout=10)
        if r.ok:
            with open(filepath, 'wb') as f:
                f.write(r.content)
            print(f"✅ {filename}")
            recap_csv.append({'id': prod_id, 'name': name, 'image_file': filename})
        else:
            print(f"❌ {filename} : code {r.status_code}")
    except Exception as e:
        print(f"⚠️  {filename} : erreur {e}")

# Recap CSV
recap_df = pd.DataFrame(recap_csv)
recap_df.to_csv('recap_images.csv', index=False)
print("\nImages téléchargées dans le dossier :", output_dir)
