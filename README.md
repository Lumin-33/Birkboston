# LUMIN33 Solena Dashboard Template

Ce dépôt est un template GitHub pour un dashboard permettant de créer des boutiques en ligne.

## Structure du projet

```
.
├── assets/                # Images, icônes, logos, etc.
├── public/                # Fichiers statiques accessibles publiquement
├── styles/                # Fichiers de styles (CSS, SCSS, etc.)
├── config/                # Fichiers de configuration du projet
├── test/                  # Tests unitaires et d'intégration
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
- Un dossier `assets/` pour les images, icônes et logos de la boutique
- Un dossier `public/` pour les fichiers statiques accessibles publiquement (favicon, robots.txt, etc.)
- Un dossier `styles/` pour les fichiers de styles (CSS, SCSS, etc.)
- Un dossier `config/` pour la configuration du projet (ex : variables d'environnement, paramètres globaux)
- Un dossier `test/` pour les tests unitaires et d'intégration
- Un dossier `layout/` pour les éléments globaux (header, footer, tracking)
- Un dossier `section/` pour les sections modulaires de la boutique
- Un dossier `utils/` pour les utilitaires (ex : gestion du panier)


## Installation et démarrage

1. Clonez ce dépôt :
   ```bash
   git clone <url-du-repo>
   ```
2. Installez les dépendances :
   ```bash
   npm install --prefix ./config
   ```
3. Démarrez le projet en mode développement :
   ```bash
   npm run dev --prefix ./config
   ```
4. Pour lancer les tests :
   ```bash
   npm run test --prefix ./config
   ```

Les fichiers de configuration nécessaires se trouvent dans le dossier `config/` :
- `package.json` : Dépendances et scripts
- `tsconfig.json` : Configuration TypeScript
- `jest.config.js` : Configuration des tests
- `example.env` : Exemple de variables d'environnement

Pour plus de détails, consultez `config/INSTALL.md`.

## Contribution

Les contributions sont les bienvenues ! N'hésitez pas à ouvrir une issue ou une pull request.

## Licence

Voir le fichier LICENSE.
