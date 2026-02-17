# Front

⸻

## 🏠 PARTOUT
    [X] Menu catégories

### 🔐 Trust & Sécurité
	[X] Ajouter une bande “trust” en haut ou visible dès l’atterrissage avec :
	[X] Livraison offerte
	[X] Satisfaction garantie ou remboursé
	[X] Paiement sécurisé
	[X] Made in France
	[X] 80.000+ clients satisfaits
	[X] Afficher avec des icônes claires, inspiration à venir

### 🛍️ Section Produits
	[-] Créer une section produit listant tous les produits (mode grid responsive)
	[-] En attendant les collections, afficher tous les items dispos
	[X] CTA : chaque image et nom du produit doivent être cliquables et rediriger vers la page produit

### 🧾 Informations commerciales
	[X] Ajouter une bande info avec :
	[X] Infos livraison
	[X] Garantie satisfaction/remboursement
	[X] Paiement sécurisé
	[X] Chiffres de preuve sociale (ex: “80k clients satisfaits”)
	[X] Style bandeau ou icônes alignées (réf visuelle en attente)

### ❓ FAQ
	[X] Ajouter une section FAQ (dropdowns ou accordéons)
	[X] Voir exemple visuel en page 2
	[X] Doit être visible sans clic sur autre page

⸻

## 📄 PAGE PRODUIT (/produit/:slug)

### 🖼️ Media
	[X] Première image = full width mobile-first
	[X] Toutes les autres images à afficher (carrousel ou grid en dessous)

### 📛 Titre & Options
	[X] Le titre du produit et les options (taille, couleur, etc.) doivent être :
	[X] Full width
	[-] Centrés

### 📜 Contenu produit
	[X] Ajouter la description complète du produit

### 🛡️ Trust info bas de page
	[X] Réutiliser la même section “trust & info” que sur la page d’accueil, en bas de fiche produit

### 🧭 Guides
	[X] Ajouter 3 blocs accordéons :
	[X] Guide des tailles
	[X] Conseil d’entretien
	[X] Composition

⸻

## Upgrade graphiue ?
	[ ] GSAP


## 🔒 Sécurité — /api/search
	[ ] 400 si q et city absents
	[ ] 400 si month invalide (ex: 2025-13)
	[ ] 429 après rafale (>10 en 10s) par IP (clé: search:<shop>:<ip>)
	[ ] En-têtes Cache-Control présents: s-maxage ~30s, stale-while-revalidate
	[ ] Vérifier que limit<=100, offset<=1000
	[ ] Vérifier plafonds serveurs: events<=1000, sessions<=3000
	[ ] Charge: requêtes identiques tapées en rafale -> réponses servies du cache CDN (si actif)

