#!/bin/bash

output="dashboard-modifications.txt"
> "$output"

echo "📦 Compilation des fichiers modifiés en cours..."

files=(
  app/[locale]/checkout/page.tsx
  app/[locale]/dashboard/orders/page.tsx
  app/[locale]/dashboard/page.tsx
  app/[locale]/dashboard/products/page.tsx
  app/[locale]/dashboard/shops/page.tsx
  app/[locale]/dashboard/stats/page.tsx
  app/[locale]/layout.tsx
  app/[locale]/login/page.tsx
  app/[locale]/merci/page.tsx
  app/[locale]/page.tsx
  app/[locale]/supplier/page.tsx
  app/api/quick-signup/route.ts
  app/api/track/route.ts
  components/auth/LoginForm.tsx
  components/auth/RequireAdmin.tsx
  components/dashboard/dashboard-overview.tsx
  components/dashboard/orders-overview.tsx
  components/dashboard/products-overview.tsx
  components/dashboard/stats-overview.tsx
  lib/scrapers/scrape-product.ts
  lib/supabase/client.ts
  lib/supabase/server-client.ts
  middleware.ts
  package.json
  types/supabase.types.ts
  components/dashboard/shops-overview.tsx
  components/dashboard/supplier-orders.tsx
  components/dashboard/suppliers-overview.tsx
  components/dashboard/visits-chart.tsx
  hooks/use-dashboard-data.ts
)

for f in "${files[@]}"; do
  if [[ -f "$f" ]]; then
    echo -e "\n\n========== FICHIER: $f ==========\n" >> "$output"
    cat "$f" >> "$output"
  else
    echo -e "\n\n❌ FICHIER NON TROUVÉ : $f" >> "$output"
  fi
done

echo "✅ Fichier généré : $output"