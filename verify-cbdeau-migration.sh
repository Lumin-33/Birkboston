#!/bin/bash

# 🔍 Script de vérification - Migration CBDEau
# Vérifie que tous les fichiers requis sont présents et correctement configurés

echo "═════════════════════════════════════════════════════════════"
echo "  🔍 VÉRIFICATION MIGRATION CBDEAU.FR"
echo "═════════════════════════════════════════════════════════════"
echo ""

# Couleurs
GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Compteurs
TOTAL=0
PASSED=0
FAILED=0

# Fonction de test
check_file() {
    TOTAL=$((TOTAL + 1))
    if [ -f "$1" ]; then
        echo -e "${GREEN}✓${NC} $1"
        PASSED=$((PASSED + 1))
    else
        echo -e "${RED}✗${NC} $1"
        FAILED=$((FAILED + 1))
    fi
}

check_content() {
    TOTAL=$((TOTAL + 1))
    if grep -q "$2" "$1" 2>/dev/null; then
        echo -e "${GREEN}✓${NC} $1 contient '$2'"
        PASSED=$((PASSED + 1))
    else
        echo -e "${RED}✗${NC} $1 manque '$2'"
        FAILED=$((FAILED + 1))
    fi
}

echo "📁 Fichiers créés/modifiés:"
echo ""

check_file "lib/scrapers/scrape-collections-cbdeau.ts"
check_file "lib/scrapers/scrape-product-cbdeau.ts"
check_file "scripts/test-cbdeau-scraper.ts"
check_file "SCRAPER_CBDEAU_CONFIG.md"
check_file "MIGRATION_CBDEAU.md"

echo ""
echo "🔧 Vérifications de contenu:"
echo ""

# Vérifier que les imports sont corrects
check_content "app/api/scrape-collections/route.ts" "scrapeCollectionCbdeau"
check_content "app/api/scrape-collections/route.ts" "cbdeau.fr"
check_content "app/api/scrape-product/route.ts" "scrapeProductCbdeau"

# Vérifier les configurations
check_content "app/api/scrape-collections/route.ts" "https://www.cbdeau.fr"
check_content "app/api/scrape-collections/route.ts" "CBDEAU_COLLECTION_PATHS"

# Vérifier les exports
check_content "lib/scrapers/scrape-collections-cbdeau.ts" "export.*scrapeCollectionCbdeau"
check_content "lib/scrapers/scrape-product-cbdeau.ts" "export.*scrapeProductCbdeau"

echo ""
echo "═════════════════════════════════════════════════════════════"
echo "  📊 RÉSULTATS"
echo "═════════════════════════════════════════════════════════════"
echo ""
echo "Total des tests: $TOTAL"
echo -e "Réussis: ${GREEN}$PASSED${NC}"
echo -e "Échoués: ${RED}$FAILED${NC}"
echo ""

if [ $FAILED -eq 0 ]; then
    echo -e "${GREEN}✅ TOUS LES TESTS PASSED - Migration prête!${NC}"
    echo ""
    echo "📚 Prochaines étapes:"
    echo "  1. Exécuter: npx tsx scripts/test-cbdeau-scraper.ts"
    echo "  2. Tester l'API: curl 'http://localhost:3000/api/scrape-collections?onlyCollections=1'"
    echo "  3. Consulter: MIGRATION_CBDEAU.md"
    echo ""
    exit 0
else
    echo -e "${RED}❌ CERTAINS TESTS ONT ÉCHOUÉ - Vérifier l'installation${NC}"
    echo ""
    exit 1
fi
