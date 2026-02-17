# 📊 Comparaison BirkBoston vs TicketsMaster - Bestshowroom

## 🎯 Pages et Composants - État Actuel

### ✅ Pages Converties vers BirkBoston

| Page | Fichier | Ancien Composant | Nouveau Composant | Status |
|------|---------|-----------------|-------------------|--------|
| **Home** | `home/page.tsx` | `TMHome` (TicketsMaster) | `BirkBostonHomepage` | ✅ CONVERTI |
| **FAQ** | `faq/page.tsx` | `TicketsMasterFAQ` | `BirkBostonFaQPage` | ✅ CONVERTI |
| **Alertes/Newsletters** | `alertes-newsletters/page.tsx` | `TicketsMasterAlertes` | `BirkBostonContactPage` | ✅ CONVERTI |

### ⏳ Pages Toujours en TicketsMaster

| Page | Fichier | Composant | Type | Notes |
|------|---------|-----------|------|-------|
| **Festivals** | `festivals/page.tsx` | `Festivals` (TM) | Client | Peut migrer |
| **Sport** | `sport/page.tsx` | `Sport` (TM) | Server | Peut migrer |
| **Search** | `search/page.tsx` | `SearchResultsClient` | Client | Spécifique |
| **Événements** | `events/[slug]/page.tsx` | ? | ? | À vérifier |
| **Billing** | `billing/page.tsx` | ? | Server | À vérifier |
| **Cart/Checkout** | `cart/page.tsx`, `checkout/page.tsx` | ? | ? | À vérifier |

---

## 📁 Comparaison Composants BirkBoston

### Composants Disponibles

```
BirkBoston/
├── Homepage.tsx                 ✅ HOME PAGE
├── ProductPage.tsx              ✅ PAGES PRODUITS
├── FaQPage.tsx                  ✅ FAQ / HELP
├── ContactPageSolena.tsx        ✅ NEWSLETTERS / CONTACT
├── BillingPage.tsx              ✅ FACTURATION
├── LegalMentionPage.tsx         ✅ MENTIONS LÉGALES
├── TermsShopPage.tsx            ✅ CGV
├── ShippingTracker.tsx          📦 SUIVI COLIS
├── ReviewsSection.tsx           ⭐ AVIS CLIENTS
└── section/
    ├── Faq.tsx                  FAQ SECTION
    ├── ProductCard.tsx          CARTE PRODUIT
    ├── ModalProduct.tsx         MODAL PRODUIT
    ├── PaymentMethodsSolena.tsx ✅ PAIEMENT
    ├── DeliveryGaranted.tsx     ✅ LIVRAISON/GARANTIE
    ├── PrincipalMarques.tsx     🏷️ MARQUES PRINCIPALES
    ├── TestimonualsStats.tsx    📊 STATS/TÉMOIGNAGES
    ├── ContactSection.tsx       📧 CONTACT
    └── ...
```

---

## 🔄 Structure des Pages - Avant/Après

### Pattern Ancien (TicketsMaster)
```tsx
// Direct client component or via TMTemplate wrapper
import TMHome from "@/components/templates/TicketsMaster/screens/Home";

export default function Page() {
  return <TMHome locale={locale} shopSlug="freshmode" />;
}
```

### Pattern Nouveau (BirkBoston) ✅
```tsx
// Server component qui récupère les données
export default async function Page({ params }: Props) {
  const currentShop = await getShopBySlug("freshmode");
  return <HomeClient locale={locale} shop={currentShop} />;
}

// Client wrapper qui passe les props correctement
'use client';
export default function HomeClient({ shop, locale }) {
  return <BirkBostonHomepage shop={{ slug, name, settings, ... }} locale={locale} />;
}
```

---

## 📋 Props Attendues par BirkBoston

Tous les composants BirkBoston attendent cette structure:

```typescript
{
  locale: string;                          // 'fr', 'en', etc.
  
  shop: {
    slug: string;                          // "freshmode"
    name?: string;                         // "Freshmode"
    id?: string;
    reviews?: Review[];
    settings?: {
      navbar?: {
        logoUrl?: string;
        cartItemCount?: number;
        navLinks?: { label: string; href: string }[];
      };
      videoReels?: { 
        cover?: string; 
        src?: string; 
        href?: string; 
        title?: string; 
      }[];
    };
  };
  
  themeConfig?: {
    colors?: { 
      primary?: string;      // Couleur principale
      secondary?: string;    // Couleur secondaire (ex: #196063)
    };
    components?: string[];
    template?: string;
  };
  
  children?: ReactNode;                    // Optional
}
```

---

## 🎨 Couleurs BirkBoston

Par défaut:
- **Primary**: `#ffffff` (Blanc)
- **Secondary**: `#196063` (Brun/Or)
- **Gold Stars**: `#F5B301`
- **Background**: Blanc

---

## ✨ Prochaines Étapes

1. **Vérifier les autres pages**
   - [ ] Festivals → BirkBoston compatible?
   - [ ] Sport → BirkBoston compatible?
   - [ ] Événements détail → ProductPage?
   - [ ] Billing → BillingPage?

2. **Configurer les settings du shop**
   - [ ] navbar settings (logo, links, cart count)
   - [ ] videoReels pour sections
   - [ ] theme_config avec couleurs

3. **Tester rendu**
   - [ ] Home page → Produits chargent?
   - [ ] Carousels → Scrollent?
   - [ ] FAQ → Affiche?
   - [ ] Newsletter → Fonctionne?

4. **Optimisations**
   - [ ] Lazy load des images produits
   - [ ] Cache API produits
   - [ ] Error boundaries
