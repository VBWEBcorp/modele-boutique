# Boutique en ligne (paiement Stripe, espace d'administration) : démarrer un site client

Ce dépôt est un modèle de départ en Next.js, utilisé en production pour des sites de PME. Il est fourni tel quel, sans historique, et ne contient aucune clé : tout se règle dans un fichier `.env.local` que vous créez.

## 1. Créer la copie du site de votre client

Sur GitHub, bouton **« Use this template »** puis **« Create a new repository »** : choisissez votre compte, le nom du client, et **Private**. Vous avez alors votre propre dépôt, indépendant de celui-ci.

Puis, sur votre machine ou votre serveur :

```bash
git clone git@github.com:<votre-compte>/<nom-du-client>.git
cd <nom-du-client>
npm install
cp .env.example .env.local     # puis remplir les valeurs
npm run dev
```

Il faut Node 22 ou plus récent.

## 2. Ce que vous ouvrez avant tout

- **README.md** : le mode d'emploi complet (où modifier quoi, comment vérifier, la liste de contrôle avant mise en ligne).
- **CLAUDE.md** : les règles que Claude Code applique quand il travaille dans ce dossier (référencement, interface, textes, design sans perte de référencement). Claude le lit tout seul.

## 3. Les services à ouvrir pour chaque client

Base de données MongoDB Atlas (une base par site), stockage d'images Cloudflare R2 (un espace par site), envoi des formulaires par Resend (domaine du client vérifié), hébergement Netlify. Les variables à remplir sont listées dans `.env.example`. Ne mettez jamais une clé dans le code ni dans un commit.

## 4. Ce qui est propre à l'agence d'origine

- La route `/api/phare/publish` et l'adresse d'images `app.vbweb.fr` dans `next.config.ts` servent à l'outil SEO de l'agence d'origine. Sans secret `PHARE_WEBHOOK_SECRET`, la route refuse tout : vous pouvez la laisser ou la retirer.
- Remplacez tout crédit « VBWEB » en pied de page par le vôtre.

## 5. Le design, pour que le site ne fasse pas « fait par une IA »

Ces skills sont publics et gratuits. Collez cette consigne une fois dans Claude Code, sur votre serveur :

```
Installe pour Claude Code, au niveau utilisateur (disponibles dans tous mes projets), ces skills de design depuis leurs dépôts officiels, en suivant le README de chacun :
1. design-taste-frontend : https://github.com/Leonxlnx/taste-skill (npx skills add https://github.com/Leonxlnx/taste-skill --skill "design-taste-frontend")
2. Les skills d'Emil Kowalski, au moins emil-design-eng, animate, review-animations et find-animation-opportunities : https://github.com/emilkowalski/skills (npx skills@latest add emilkowalski/skills)
3. unslop : https://github.com/heydamir/unslop (claude plugin install unslop --marketplace heydamir/unslop)
Vérifie ensuite qu'ils apparaissent dans la liste des skills et dis-moi ce qui est installé. Puis ajoute dans mon ~/.claude/CLAUDE.md : « Avant de dessiner un site client, utiliser le skill design-taste-frontend et proposer une direction en cinq lignes avant de coder. Le design ne doit jamais coûter de référencement : appliquer les règles du CLAUDE.md du projet. »
```

Ensuite, pour chaque site : « utilise le skill design-taste-frontend et propose-moi une direction en cinq lignes avant de coder ». Pour reprendre un écran qui a l'air généré : « /unslop ».
