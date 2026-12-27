# ADEL Immobilier

Site client (`/`), une page par bien (`/bien/AD-1001`), espace agence (`/admin`), démo de l'espace agence (`/admin?demo`).
Vite, Three.js, Supabase, Netlify. `npm install`, `npm run dev`, `npm test`, `npm run build`.

## Mise en route
1. Supabase > Authentication > Users > Add user : l'e-mail admin, un mot de passe, cocher « Auto Confirm User ».
2. Supabase > SQL Editor : coller tout `supabase/schema.sql`, Run. Le résultat doit dire « compte admin actif ».
3. Supabase > Authentication > Sign In / Providers : désactiver « Allow new users to sign up ».
4. `/admin` : changer le mot de passe dans Réglages, vérifier le numéro WhatsApp, ajouter la page Facebook, puis le premier bien.

Les biens d'exemple (images 3D) disparaissent dès qu'un vrai bien est publié.

## Annonces des propriétaires

`/#deposer` ouvre le formulaire, dont la dernière étape crée le compte. `/#compte` montre au propriétaire ses annonces, leurs vues, et lui laisse changer la disponibilité et les dates. Les annonces et leurs photos restent privées (table `submissions`, bucket `drops`) jusqu’à « Valider et publier » dans `/admin`.

Dans Supabase, Authentication : laisser les inscriptions ouvertes, et couper « Confirm email » ou brancher un SMTP, sinon les nouveaux comptes attendent un e-mail limité à quelques envois par heure. Mettre l’adresse du site dans URL Configuration pour le lien « mot de passe oublié ».

`/admin?demo` montre l’administration avec des données d’exemple.
