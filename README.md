# sabb_nailss — site de réservation pour prothésiste ongulaire

Site vitrine premium et système de réservation en ligne complet : les clientes choisissent leur prestation, voient uniquement les créneaux réellement libres, réservent en quelques secondes et reçoivent leur confirmation par e-mail. L’administratrice gère tout depuis un espace privé, sans toucher au code.

Projet personnel de démonstration, prévu pour `sabb-nailss.ch`. Un bandeau « Site de démonstration » s'affiche en haut des pages (désactivable dans **Admin → Paramètres**). Textes, tarifs, horaires et coordonnées se modifient dans **Admin → Paramètres** et **Admin → Contenus du site**.

---

## Ce qui est inclus

**Site public** (pensé d’abord pour le mobile)
- Accueil avec visuel « cinq ongles », prestations phares, atelier, galerie, étapes de réservation, avis, prochain créneau libre en direct
- Pages Prestations et tarifs, Galerie, L’atelier, Questions fréquentes, Contact, Conditions de réservation (annulation, retards, acompte, données personnelles)
- Bouton « Prendre rendez-vous » toujours accessible au pouce sur mobile

**Réservation en ligne**
1. Choix de la prestation, description, prix, durée et options (french, chrome, dépose…)
2. Calendrier : seuls les jours et horaires réellement libres s’affichent
3. Coordonnées (mémorisées sur le téléphone pour la prochaine fois), précisions, code promo
4. Récapitulatif puis confirmation, ou paiement de l’acompte si activé
5. Page « Mon rendez-vous » : ajout à l’agenda (.ics), annulation en ligne dans les délais

**Garanties techniques**
- Double réservation impossible : vérification dans une transaction verrouillée **et** contrainte d’exclusion PostgreSQL (deux rendez-vous actifs ne peuvent physiquement pas se chevaucher)
- Disponibilités calculées en direct à chaque affichage (horaires, pauses, congés, temps de battement, délai minimum, rendez-vous existants)
- Gestion correcte du fuseau horaire et des changements d’heure été/hiver

**Espace admin** (`/admin`)
- Tableau de bord du jour, demandes à valider, mise à jour en direct à chaque nouvelle réservation
- Agenda jour / semaine / mois ; accepter, refuser, déplacer, modifier, annuler (avec remboursement de l’acompte), marquer effectué ou absente
- Ajout manuel d’un rendez-vous (téléphone, Instagram…) avec suggestion des créneaux libres
- Fiches clientes : coordonnées, notes privées (allergies, préférences), historique, appel et WhatsApp en un geste
- Prestations, catégories, options, prix, durées, photos
- Horaires de travail (plusieurs plages par jour), vacances, jours de fermeture, blocages de quelques heures
- Règles : intervalle des créneaux, battement entre clientes, délai minimum, horizon de réservation
- Codes promo (pourcentage ou montant, dates, limite d’utilisation, montant minimum)
- Contenus : textes et photos de l’accueil, galerie, avis, FAQ
- Messages du formulaire de contact
- Statistiques sur 6 mois : rendez-vous, chiffre d’affaires, panier moyen, prestations phares, jours les plus demandés, annulations et absences
- Paramètres : identité, politique d’annulation, validation manuelle ou automatique, acompte, notifications, mot de passe

**Notifications** (via Resend)
- Cliente : confirmation (ou demande reçue), validation, modification, annulation, rappel automatique
- Atelier : nouvelle réservation, annulation par une cliente, message de contact

**Acompte en ligne** (facultatif, via Stripe) : carte, Apple Pay, Google Pay, TWINT selon votre compte Stripe. Le créneau est retenu 35 minutes pendant le paiement puis libéré automatiquement s’il n’aboutit pas.

---

## Aperçu immédiat (sans rien configurer)

```bash
npm install
npm run dev
```

Ouvrez http://localhost:3000. Sans Supabase, le site tourne en **mode aperçu** avec des données d’exemple et des créneaux simulés (rien n’est enregistré). L’espace admin s’active une fois Supabase connecté.

---

## Mise en ligne, pas à pas (environ 45 minutes)

### 1. Supabase (base de données et connexion admin)

1. Créez un compte sur [supabase.com](https://supabase.com) puis un projet. Choisissez une région européenne (Zurich ou Francfort).
2. Ouvrez **SQL Editor** et exécutez, **dans cet ordre**, le contenu de :
   1. `supabase/migrations/0001_schema.sql`
   2. `supabase/migrations/0002_storage_realtime.sql`
   3. `supabase/seed.sql` (données de départ, toutes modifiables ensuite)
   4. `supabase/migrations/0003_public_rpc.sql` (réservation possible avec la seule clé publique)
   5. `supabase/content-sabb-nailss.sql` (vrais tarifs, règles et réalisations de Sabb_nailss)
   6. `supabase/migrations/0004_push_notifications.sql` (notifications sur le téléphone ; remplacez l’adresse de la fonction si votre projet n’est pas `wihjklzpzckbumtuarrx`)
3. **Authentication → Sign In / Providers** : désactivez « Allow new users to sign up » (seule l’administratrice doit pouvoir se connecter).
4. **Authentication → URL Configuration** :
   - Site URL : `https://sabb-nailss.ch`
   - Redirect URLs : ajoutez `https://sabb-nailss.ch/admin/auth/callback`
5. **Project Settings → API Keys** : notez l’URL du projet, la clé publique (*publishable* ou *anon*) et la clé secrète (*secret* ou *service_role*).

### 2. Variables d’environnement

Copiez `.env.example` en `.env.local` et remplissez-le. Puis créez votre compte administrateur :

```bash
npm run create-admin -- vous@exemple.ch "UnMotDePasseSolide"
```

### 3. Notifications sur le téléphone (recommandé)

Chaque nouvelle réservation et chaque annulation par une cliente arrive en notification sur le téléphone, sans e-mail ni SMS.

1. Déployez la fonction : `supabase functions deploy notify-admin --no-verify-jwt` (ou via le tableau de bord Supabase). Aucun secret à ajouter : elle crée elle-même ses clés.
2. Sur le téléphone, ouvrez `https://sabb-nailss.ch/admin` :
   - **iPhone** : Safari → Partager → « Sur l’écran d’accueil », puis ouvrez l’app « sabb admin » depuis l’icône.
   - **Android** : Chrome suffit (ou menu ⋮ → « Installer l’application »).
3. Dans le tableau de bord, touchez **Activer les notifications**. Une notification de test arrive aussitôt.

### 3 bis. E-mails avec Resend (facultatif)

1. Créez un compte sur [resend.com](https://resend.com), ajoutez votre nom de domaine et les enregistrements DNS demandés.
2. Créez une clé API → `RESEND_API_KEY`.
3. `EMAIL_FROM` : par exemple `"sabb_nailss <rendez-vous@sabb-nailss.ch>"` (adresse du domaine vérifié).
4. Conseillé : dans Supabase, **Authentication → Emails → SMTP Settings**, branchez le SMTP de Resend pour que l’e-mail « mot de passe oublié » parte de votre domaine.

### 4. Hébergement sur Vercel

1. Poussez ce dossier sur un dépôt GitHub, puis importez-le sur [vercel.com](https://vercel.com).
2. Ajoutez toutes les variables de `.env.local` dans **Settings → Environment Variables**, avec `NEXT_PUBLIC_SITE_URL` = votre adresse finale.
3. Générez une valeur aléatoire pour `CRON_SECRET` (par ex. `openssl rand -hex 32`).
4. Déployez, puis branchez votre nom de domaine dans **Settings → Domains**.

Les rappels sont envoyés par une tâche planifiée Vercel (`vercel.json`), chaque jour à 16 h UTC (17 h en hiver, 18 h en été à Genève), pour tous les rendez-vous des 30 heures suivantes (réglable dans l’admin). Pour un rappel plus précis, appelez `/api/cron/reminders` toutes les heures depuis [cron-job.org](https://cron-job.org) avec l’en-tête `Authorization: Bearer VOTRE_CRON_SECRET`.

### 5. Acompte avec Stripe (facultatif)

1. Sur [stripe.com](https://stripe.com), récupérez la clé secrète → `STRIPE_SECRET_KEY`.
2. **Developers → Webhooks** : ajoutez l’URL `https://sabb-nailss.ch/api/stripe/webhook` avec les événements `checkout.session.completed` et `checkout.session.expired`. Copiez le secret de signature → `STRIPE_WEBHOOK_SECRET`.
3. Activez TWINT dans **Settings → Payment methods** si vous le souhaitez.
4. Redéployez, puis activez l’acompte dans **Admin → Paramètres → Acompte en ligne**.

---

## Premiers réglages dans l’admin

- [ ] **Paramètres** : nom, adresse, téléphone, Instagram, moyens de paiement, politique d’annulation
- [ ] **Disponibilités** : vos vrais horaires, vos prochaines vacances, battement entre clientes
- [ ] **Prestations** : vos tarifs, durées et options ; une photo par prestation si possible
- [ ] **Contenus → Accueil** : cinq gros plans d’ongles pour le visuel d’accueil, votre présentation, une photo de l’atelier
- [ ] **Contenus → Galerie** : remplacez les emplacements dessinés par vos réalisations
- [ ] **Contenus → Avis** : publiez de vrais avis reçus (la section reste masquée tant qu’il n’y en a pas)
- [ ] Faites une réservation test depuis votre téléphone, vérifiez les e-mails, puis annulez-la
- [ ] Mettez le lien du site dans votre bio Instagram et vos réponses automatiques

---

## Pour les développeurs

| Élément | Technologie |
| --- | --- |
| Application | Next.js 16 (App Router, Server Actions), React 19, TypeScript |
| Style et animations | Tailwind CSS 4, Framer Motion, polices Fraunces et Figtree auto-hébergées |
| Données et connexion | Supabase (PostgreSQL, RLS, Auth, Storage, Realtime) |
| E-mails / paiements | Resend (API HTTP) / Stripe Checkout + webhook |

```
app/(site)/            pages publiques (statiques, régénérées toutes les 60 s ou dès une modification admin)
app/(booking)/reserver tunnel de réservation
app/admin/             espace administrateur (protégé par proxy.ts + vérification serveur + RLS)
app/admin/_actions/    Server Actions de l’admin
app/api/               disponibilités, devis, réservation, annulation, contact, webhook Stripe, rappels
components/            interface (site, réservation, admin)
lib/                   données, dates et fuseaux horaires, e-mails, Stripe, Supabase
supabase/              schéma SQL, règles de sécurité, fonctions métier, données de départ
scripts/               test de la base (PGlite) et création du compte admin
```

- `npm run test:db` : teste hors ligne le schéma SQL (créneaux, double réservation, battement, promo, acompte, blocages, sécurité RLS).
- `npm run build` : build de production.
- La logique sensible (calcul des créneaux, prix, remise, acompte, réservation) vit dans PostgreSQL (`get_available_slots`, `compute_quote`, `create_booking`) : une seule source de vérité, appelée uniquement côté serveur.

## Bon à savoir

- Pour changer d’horaire, la cliente annule puis reprend un créneau ; l’administratrice, elle, peut déplacer directement un rendez-vous (la cliente est prévenue).
- Les rappels sont envoyés par e-mail. Un rappel SMS ou WhatsApp nécessiterait un service payant supplémentaire (Twilio, par exemple).
- Les visuels « finitions » (rouge laque, chrome, marbre…) sont des dessins provisoires : ils disparaissent dès que vous importez vos photos.
- Le texte de la page Conditions (rubrique données personnelles) est un modèle : faites-le relire si besoin pour votre situation.
