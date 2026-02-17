# 🔀 Comparaison Side-by-Side: Composants & Props

## 1️⃣ HOMEPAGE

### BirkBoston - Homepage.tsx
```tsx
'use client';

export default function BirkBostonHomepage({
  themeConfig,
  shop,
  locale,
}: {
  themeConfig?: {
    colors?: { primary?: string; secondary?: string };
    components?: string[];
    template?: string;
  };
  shop: {
    slug: string;
    name?: string;
    reviews?: Review[];
    settings?: {
      navbar?: {
        logoUrl?: string;
        cartItemCount?: number;
        navLinks?: { label: string; href: string }[];
      };
      videoReels?: { cover?: string; src?: string; href?: string }[];
    };
  };
  locale: string;
}) {
  // Affiche: Hero, Produits (2 carousels), Avis, FAQ, Newsletter
}
```

### TicketsMaster - Home.tsx (Ancien)
```tsx
// Import styles, utilise TMTemplate wrapper
export default function TicketsMasterHome({
  locale,
  shopSlug,
  hero,
  highlights,
  events,
}: {
  locale: string;
  shopSlug: string;
  hero?: { ... };
  highlights?: any[];
  events?: any[];
}) {
  // Affiche: Hero, Événements/Billets
}
```

### Différences
| Aspect | BirkBoston | TicketsMaster |
|--------|-----------|--------------|
| **Type** | Client component autonome | Server-side data nécessaire |
| **Data** | Récupère API produits | Reçoit data props |
| **Style** | Thème brun/doré (luxe) | Thème évènementiel |
| **Contenu** | Produits, avis, FAQ | Événements, billets |
| **Footer** | GlobalFooter intégré | External |

---

## 2️⃣ FAQ

### BirkBoston - FaQPage.tsx
```tsx
'use client';

export default function BirkBostonFaQPage({
  themeConfig,
  shop,
  locale,
  children,
}: {
  themeConfig?: { colors?: { ... } };
  shop: {
    slug: string;
    name?: string;
    settings?: { ... };
  };
  locale: string;
  children?: ReactNode;
}) {
  // Layout complet: Header, FAQ Section, Footer
  // Utilisations:
  // - GlobalHeader (nav)
  // - FaqSection (contenu)
  // - GlobalFooter
}
```

### TicketsMaster - FAQ.tsx (Ancien)
```tsx
export default function TicketsMasterFAQ({
  locale,
  shopSlug,
}: {
  locale: string;
  shopSlug: string;
}) {
  // Plus basique, wrappé dans TMTemplate
}
```

### Similarities
| Aspect | BirkBoston | TicketsMaster |
|--------|-----------|--------------|
| **Purpose** | FAQ page | FAQ page |
| **Layout** | Full-page | Wrapped in template |
| **Styling** | BirkBoston theme | TM theme |

---

## 3️⃣ NEWSLETTER/CONTACT

### BirkBoston - ContactPageSolena.tsx
```tsx
'use client';

export default function BirkBostonProductPage({
  themeConfig,
  shop,
  locale,
  children,
}: {
  themeConfig?: { colors?: { ... } };
  shop: {
    slug: string;
    name?: string;
    settings?: { navbar?: NavbarSettings; ... };
  };
  locale: string;
  children?: ReactNode;
}) {
  // Contient:
  // - NavigationBar
  // - ContactSection (email form)
  // - PaymentMethods (affiche paiements acceptés)
  // - GlobalFooter
}
```

### TicketsMaster - AlertesNewsletters.tsx (Ancien)
```tsx
export default function TicketsMasterAlertes({
  locale,
  shopSlug,
}: {
  locale: string;
  shopSlug: string;
}) {
  // Plus simple
}
```

### Comparaison
| Aspect | BirkBoston | TicketsMaster |
|--------|-----------|--------------|
| **Contenu** | Newsletter + Paiements | Newsletter seul |
| **Design** | Complet | Simple |
| **Upsell** | Affiche méthodes paiement | Non |

---

## 4️⃣ COMPOSANTS SECTIONS

### Disponibles dans BirkBoston

#### ProductCard.tsx
```tsx
export default function ProductCard({
  index,
  product,
  colorPrimary,
  onSelect,
  onQuickView,
}: {
  index: number;
  product: {
    slug?: string;
    id?: string;
    name?: string;
    price?: number;
    old_price?: number;
    image_url?: string;
    images?: any[];
    review_count?: number;
    rating?: number;
  };
  colorPrimary: string; // ex: #196063
  onSelect: (product: any) => void;
  onQuickView: (product: any) => void;
}) {
  // Affiche: Image, Nom, Prix, Rating, Boutons
}
```

#### ModalProduct.tsx
```tsx
export default function ProductModal({
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
}) {
  // Modal overlay pour quick-view produit
}
```

#### PaymentMethodsSolena.tsx
```tsx
export default function PaymentMethodsSolena() {
  // Affiche: Stripe, Mollie, PayPal, Klarna, Apple Pay, Google Pay
}
```

#### FaqSection.tsx
```tsx
export default function FaqSection() {
  // FAQ items statiques ou dynamiques
}
```

#### DeliveryGaranted.tsx
```tsx
export default function DeliveryAndGuarantees() {
  // Affiche: Livraison, Garantie, Return policy
}
```

---

## 🔗 CONNEXIONS DATA

### BirkBoston Homepage Flow

```
HomeClient (gets shop from server)
  ↓
  passes shop + locale to...
  ↓
BirkBostonHomepage
  ↓
  useEffect(() => {
    fetch(`/api/products/by-shop/${shop.slug}`)
  })
  ↓
  Products load into state
  ↓
  ProductCard components render
  ↓
  onSelect → navigate + scroll
  ↓
  onQuickView → open ProductModal
```

### TicketsMaster Homepage Flow

```
TMHome (receives data as props)
  ↓
  wrapped in TMTemplate
  ↓
  TMTemplate provides:
  - CSS variables (colors)
  - Fonts
  - Layout wrapper
  ↓
  Renders events from props
```

---

## 📋 PROPS REQUIREMENTS

### BirkBoston - Minimal Setup

```typescript
const minimumProps = {
  locale: "fr",
  shop: {
    slug: "freshmode",
    settings: {
      navbar: {
        logoUrl: "https://...",
        cartItemCount: 0,
        navLinks: [
          { label: "Home", href: "/fr/freshmode/home" },
          { label: "FAQ", href: "/fr/freshmode/faq" },
        ]
      }
    }
  },
  themeConfig: {
    colors: {
      primary: "#ffffff",
      secondary: "#196063"
    }
  }
};
```

### TicketsMaster - Minimal Setup

```typescript
const minimumProps = {
  locale: "fr",
  shopSlug: "freshmode",
  hero: {
    title: "Événements",
    images: ["url1", "url2"]
  },
  events: [
    {
      slug: "event-1",
      artist: "Artist Name",
      image: "url",
      // ...
    }
  ]
};
```

---

## 🎯 QUAND UTILISER QUOI

| Besoin | Utiliser | Props |
|--------|----------|-------|
| **Vendre des PRODUITS** | BirkBoston | shop + locale |
| **Afficher des ÉVÉNEMENTS** | TicketsMaster | shopSlug + events |
| **Récit de produit détaillé** | BirkBoston/ProductPage | product + locale |
| **Détail événement** | TicketsMaster/Event | event + locale |
| **Paiement produits** | BirkBoston/Checkout | cart + locale |
| **Paiement billets** | TicketsMaster/Checkout | order + locale |
| **FAQ générale** | BirkBoston/FaQPage | shop + locale |
| **Conditions vente** | BirkBoston/TermsShopPage | shop + locale |

---

## ✅ CHECKLIST MIGRATION

Pour chaque page migrée:
- [ ] Créer page.tsx (server)
- [ ] Créer [PageName]Client.tsx (client wrapper)
- [ ] Fetch shop data côté server
- [ ] Passer shop + locale au client wrapper
- [ ] Client wrapper normalise props et appelle composant BirkBoston
- [ ] Tester URL
- [ ] Tester mobile
- [ ] Vérifier console (pas d'erreurs)
- [ ] Tester interactivité (clicks, forms)

---

## 🚀 Résultat pour Bestshowroom

**État actuel après migrations:**
- ✅ HOME: BirkBoston (e-commerce)
- ✅ FAQ: BirkBoston (e-commerce)
- ✅ ALERTES: BirkBoston (e-commerce)
- ⏳ CART: À décider
- ⏳ CHECKOUT: À décider
- ⏳ EVENTS: À décider (garder TM?)
- ⏳ FESTIVALS: À décider (garder TM?)

**Prochaines pages BirkBoston candidates:**
- ProductPage
- BillingPage
- TermsShopPage
- LegalMentionPage
- ShippingTracker
