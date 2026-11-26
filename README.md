# Template e-commerce VBWEB

Boutique Next.js 16 prête à décliner : catalogue, panier, paiement Stripe
(carte, Apple Pay, Google Pay), commande sans compte, espace client, admin,
blog alimenté par PHARE, SEO complet. Neutre (noir, gris, blanc) : on
l'habille par client, sans toucher à la mécanique.

## Démarrer en local (2 minutes)

```bash
npm install
npm run dev        # http://localhost:3000
```

Sans `MONGODB_URI`, une base MongoDB **en mémoire** démarre toute seule avec
un catalogue de démonstration. Pour l'admin, poser `ADMIN_EMAIL` et
`ADMIN_PASSWORD` dans `.env.local` (voir `.env.example`), puis `/admin`.

> Ne jamais mettre la base de production d'un client dans `.env.local` pour
> développer : le catalogue de démonstration ne s'installe que sur une base
> locale et vide, mais tout le reste écrirait en direct chez le client.

## Nouveau site client : la check-list

1. **Identité** : `src/config/site.ts` (nom, accroche, description, pays,
   menu, frais de port et délai de retour par défaut, modules actifs).
2. **Icônes et image de partage** : `npm run brand -- --logo chemin/logo.png`
   (ou `npm run brand` pour un monogramme). Produit `icon.png`,
   `apple-icon.png`, `favicon.ico` (carrés, RGBA) et `public/og.png`.
3. **Couleurs** : le noir `gray-900` est l'accent partout ; la charte des
   e-mails est dans `src/lib/email-layout.ts` (`EMAIL_COLORS`).
4. **Variables Netlify** : celles de `.env.example`. `NEXT_PUBLIC_APP_URL`
   doit être l'adresse finale (canonical, sitemap, e-mails).
5. **Stripe** : clés live, puis webhook `https://<domaine>/api/webhooks/stripe`
   (`payment_intent.succeeded`, `payment_intent.payment_failed`). En
   production, une clé de test est refusée : le client verrait « payé » sans
   être débité.
6. **Resend** : domaine vérifié, expéditeur `contact@<domaine>`. Tester depuis
   **Admin > E-mails** avec une adresse qui n'est pas celle du compte Resend :
   recevoir les notifications de la boutique ne prouve rien.
7. **Réglages** (admin) : nom, e-mail de contact (reçoit commandes et messages),
   frais de port, TVA, mentions légales, politique de retour, Search Console.
8. **Textes légaux** : Admin > Contenu, compléter les mentions entre crochets
   (hébergeur, médiateur, directeur de publication).
9. **PHARE** : poser `PHARE_WEBHOOK_SECRET`, déclarer le site dans PHARE
   (route `/api/phare/publish`, articles sous `/blog`).
10. **Avant d'ouvrir** : commande réelle de bout en bout (petit montant puis
    remboursement), e-mail de confirmation reçu, `/sitemap.xml`,
    `/robots.txt`, `/llms.txt`, une fiche produit testée dans le test des
    résultats enrichis de Google.

## Où modifier quoi

| Besoin | Fichier |
|---|---|
| Nom, menu, frais de port, modules | `src/config/site.ts` |
| Adresses des pages (`/boutique`, `/produit/...`) | `src/lib/routes.ts` |
| Calcul des prix, variantes, port, TVA, remises | `src/lib/pricing.ts` (testé) |
| Panier (serveur) | `src/lib/cart.ts` |
| Devis de commande et paiement | `src/lib/checkout.ts`, `src/app/api/checkout/` |
| Validation d'une commande payée | `src/lib/orders.ts` |
| Métadonnées et données structurées | `src/lib/seo.ts` |
| E-mails transactionnels | `src/lib/emails.ts`, `src/lib/email.ts` |
| Textes légaux par défaut | `src/lib/legal.ts` |
| Rendu des articles (sommaire, tableaux) | `src/lib/article-html.ts` (testé) |
| Accueil | `src/app/(shop)/page.tsx` |
| Fiche produit | `src/app/(shop)/produit/[slug]/page.tsx` |
| Catalogue et catégories | `src/components/shop/Catalog.tsx` |

Les textes de l'accueil, de la boutique, du blog, du contact, de la 404 et
les pages légales se modifient aussi dans **Admin > Contenu** : le code garde
le texte par défaut, la base ne stocke que les écarts (vider un champ rend le
texte d'origine).

## Ce que fait le template

**Vente** : variantes avec prix et stock propres, stock vérifié à l'ajout et
au paiement, commande sans compte (compte facultatif), Apple Pay et Google
Pay, codes promo (pourcentage, montant, livraison offerte, restriction par
produit ou catégorie, limite par client), barre de livraison offerte, barre
d'achat collante sur mobile, alerte de retour en stock, favoris, vus
récemment, avis clients modérés, point relais Mondial Relay, facture PDF à
numérotation continue, e-mails de confirmation, d'expédition et de
notification boutique, suivi de commande sans compte.

**SEO** : pages rendues côté serveur, vraies pages catégorie (titre et
description SEO réglables), données structurées Product/Offer avec livraison,
retours et avis, fil d'Ariane, BlogPosting, OnlineStore et WebSite ; sitemap
avec images, `robots.txt` (aperçus Netlify fermés), `llms.txt`, canonical sur
chaque page, filtres et tris en `noindex`, anciennes adresses redirigées en
301, article : sommaire cliquable et tableaux lisibles.

**Fiabilité** : validation de commande atomique (webhook et page de
confirmation peuvent arriver ensemble), montant encaissé vérifié, journal de
tous les e-mails (Admin > E-mails), clés API jamais renvoyées au navigateur,
mesure d'audience chargée seulement après consentement.

## Commandes

```bash
npm run dev         # développement (base en mémoire si MONGODB_URI est vide)
npm run build       # build de production
npm run typecheck   # TypeScript
npm test            # tests (prix, signature R2, e-mails, articles, commandes)
npm run brand       # icônes et image de partage
```

## Dépendances

Volontairement peu nombreuses (240 paquets installés, outils de test compris,
contre 717 avant la refonte d'octobre 2026). Pas de SDK AWS (signature R2
écrite à la main, vérifiée contre l'exemple officiel d'AWS), pas de SDK
Resend (un appel HTTP), pas de bibliothèque de notifications, de graphiques
ni d'ESLint : `npm run typecheck` et `npm test` font foi.
