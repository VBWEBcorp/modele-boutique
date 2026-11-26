@AGENTS.md

## Règles de design, d'animation et de référencement (valables pour tout site)

Ces règles s'appliquent à tous les sites, quel que soit l'outil de design utilisé
(design-taste-frontend, animate, find-animation-opportunities, Impeccable, etc.).
Le design ne doit jamais coûter du référencement.

### Ce qu'un passage design ne touche jamais, sauf demande explicite
- Les balises title et meta description, les balises canoniques, robots, hreflang.
- La hiérarchie des titres : un seul h1 par page, h2 et h3 dans l'ordre. Un titre ne change de balise que pour une raison de contenu, jamais pour le style (utiliser une classe).
- Les URLs, les redirections, le sitemap, le maillage interne, les données structurées JSON-LD.
- Le texte visible : un redesign ne supprime, ne raccourcit ni ne cache aucun contenu rédactionnel.

### Performance (Core Web Vitals)
- Le contenu au-dessus de la ligne de flottaison (h1, image principale, premier paragraphe) ne s'anime pas en entrée : jamais d'opacity 0 par défaut, pas de translation de départ. Il est lisible dès le premier rendu, sans JavaScript.
- Animer uniquement transform et opacity, jamais width, height, top, left, margin (cause de décalage de mise en page, CLS).
- Durées courtes (150 à 300 ms), courbe ease-out pour les entrées, et respect de prefers-reduced-motion.
- Aucune bibliothèque d'animation lourde pour un effet simple : CSS d'abord. Toute dépendance JS ajoutée est signalée à l'utilisateur avec son poids.
- Polices : next/font (ou font-display: swap), deux familles au maximum, sous-ensemble latin, pas de chargement depuis un CDN externe quand on peut l'héberger.
- Images : dimensions width et height toujours renseignées, loading="lazy" sauf l'image principale (priority/fetchpriority="high"), formats modernes.
- Ne pas masquer du texte derrière un onglet, un accordéon ou un carrousel qui ne l'a pas dans le HTML rendu côté serveur.

### Avant de dire que c'est fini
- Vérifier dans un navigateur (Playwright) : un seul h1, aucun décalage visible au chargement, version mobile 375 px, formulaires et liens testés.
- Dire clairement ce qui a changé côté HTML (balises, titres, texte) et ce qui n'a changé que côté style.
- Ne rien déployer sans demande explicite.

