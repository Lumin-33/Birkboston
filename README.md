# LUMIN33 Solena Dashboard Template

Ce dépôt est un template GitHub pour un dashboard permettant de créer des boutiques en ligne.

## Structure du projet

```
.
├── BillingPage.tsx
├── ContactPageSolena.tsx
├── FaQPage.tsx
├── Homepage.tsx
├── index.tsx
├── LegalMentionPage.tsx
├── LICENSE
├── loading.tsx
├── ProductPage.tsx
├── ReviewsSection.tsx
├── ShippingTracker.tsx
├── TermsShopPage.tsx
├── layout/
│   ├── GlobalFooter.tsx
│   ├── GlobalHeader.tsx
│   └── Tracking.tsx
├── section/
│   ├── CarouselProduct.tsx
│   ├── ContactSection.tsx
│   ├── DeliveryGaranted.tsx
│   ├── Faq.tsx
│   ├── GeneralShopCondition.tsx
│   ├── LegalMention.tsx
│   ├── ModalProduct.tsx
│   ├── PaymentMethodsSolena.tsx
│   ├── PrincipalMarques.tsx
│   ├── ProductCard.tsx
│   ├── ProduitQuickViewProduct.tsx
│   ├── Protal.tsx
│   ├── SvgComponent.tsx
│   └── TestimonualsStats.tsx
├── utils/
│   └── openCart.ts
```

## Description

Ce template propose une architecture modulaire pour développer rapidement un dashboard de gestion de boutique en ligne. Il inclut :

- Des pages principales (Accueil, FAQ, Mentions légales, Conditions générales, etc.)
- Des composants réutilisables pour l'affichage des produits, le suivi des livraisons, les avis clients, etc.
- Un dossier `layout/` pour les éléments globaux (header, footer, tracking)
- Un dossier `section/` pour les sections modulaires de la boutique
- Un dossier `utils/` pour les utilitaires (ex : gestion du panier)

## Utilisation

1. Clonez ce dépôt :
   ```bash
   git clone <url-du-repo>
   ```
2. Installez les dépendances et démarrez le projet selon votre stack (React, Next.js, etc.)

## Contribution

Les contributions sont les bienvenues ! N'hésitez pas à ouvrir une issue ou une pull request.

## Licence

Voir le fichier LICENSE.
