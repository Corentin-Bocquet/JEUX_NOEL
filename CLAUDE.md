# Les jeux de Noël

Jeux de soirée : l'hôte lance et pilote tout depuis la télé (`#/tv`), chaque invité joue sur son téléphone (`#/play`). `#/admin` sert à préparer (secrets, questions, joueurs) et de télécommande de secours.
React, Vite, TypeScript, Tailwind, Motion, Supabase gratuit, GitHub Pages. Tout en français, 0 €.

## Règles
- Jamais de tiret long, ni dans le code ni dans les textes.
- Dépôt public : aucun nom d'invité, aucun secret de jeu, aucun code d'hôte, aucune clé `service_role`.
- Pas de phrase d'instruction évidente à l'écran. Les règles vont dans la bulle (i).
- Fiabilité avant fonctionnalités : l'état vit en base, les écrans ne font que l'afficher.

## Architecture
- `supabase/migrations/` : tout le jeu est là. Tables dans le schéma privé `jeux`, sans aucun accès direct. Le navigateur n'appelle que les fonctions `public.jn_*`.
- `jn_etat(vue)` renvoie l'état filtré selon qui demande. `jn_pulse` prévient les écrans qu'il faut relire.
- Les chronos avancent quand un écran relit l'état après l'échéance (`jeux.tic`). Il faut donc au moins un écran ouvert.
- `etape` accompagne chaque action de l'hôte : un double appui ne saute jamais d'étape.
- Les 5 jeux : le grand quiz (`quiz`, migration 4), Ça croustille, le quiz des secrets, le Killer, les mimes. `jn_etat` et `jn_admin` enveloppent `jeux.etat_base` et `jeux.admin_base`.
- Migration 6 : une enveloppe de plus, `jeux.etat_quiz` et `jeux.admin_quiz` (nouvelle soirée, verdict des mimes, secrets par prénom, vote parmi tous les joueurs).
- Migration 8 : « Qui est le plus » (type `capable`) n'a plus de défense, la télé nomme l'élu (`SUSPENSE_ELU`). Mimes : phase `roue` (`src/tv/Roue.tsx`) avant `pret`, et à la fin du temps `trouve` reste nul tant que l'hôte n'a pas tranché. Le mot ne passe sur la télé qu'après le verdict.
- Migration 10 : chaque mime a un `genre` (action, objet, animal, personnage, scene, film), affiché partout dès `pret` (`src/ui/Genre.tsx`). Une action commence par un verbe.
- `src/tv/Roue.tsx` : une seule roue (`useRoue`, `Disque`) pour les mimes et la révélation des secrets.
- `src/play/Personnage.tsx` : à la première arrivée, l'avatar porte `e: 1` tant que l'invité n'a pas validé. Un jeu lancé passe toujours devant.
- Reconnexion : prénom et code restent sur le téléphone, `Inscription.tsx` rejoue `jn_retrouver` tout seul si la session a disparu. Le code n'est montré que dans « Moi ».
- Killer : le plus souvent, c'est la cible qui fait la mission. `Rappel` (`KillerTv.tsx`) garde les règles à l'écran pendant la partie. Une mission doit pouvoir se provoquer à table sans gêner personne.
- `src/tv/Sapin.tsx` : le décor du Killer, en aplats comme les avatars, jamais réaliste. Les places des boules se calculent dans `KillerTv.tsx` (`Decor`), sur le sapin puis la guirlande. Soirée prévue pour 16 à 18 joueurs.
- `Avatar surpris` : yeux écarquillés et bouche bée, seulement à la révélation d'un secret, jamais sur la roue.
- Migration 11 : chaque question du grand quiz a une `image` (un nom de `src/ui/Vignette.tsx`, jamais la réponse dessinée) et une `explication`, envoyée seulement au `resultat`. Modifier une question efface les deux. Les questions trop faciles sont éteintes, pas supprimées.
- Migration 12 : la liste validée par l'hôte (22 croustille, 13 quiz, 8 mimes, 16 missions) remplace tout. Ne rien ajouter ni reformuler sans lui demander. Les missions disent « ta cible » telles quelles.
- Migration 13 : le tribunal des secrets (`src/tv/Tribunal.tsx`), phases `barre`, `jury`, `verdict` après `resultat`. Facultatif : `suite` depuis `resultat` va toujours au classement, `barre.ouvrir` lance le procès, `barre.duree` règle le temps de parole (gardé en base). Une objection par personne, votes anonymes, égalité = gracié, aucun point en jeu. Peines dans `jeux.peines`.
- Migration 14 : les gages du tribunal, choisis par l'hôte (ne pas en ajouter sans lui). Trois se dansent : `src/lib/gages.ts` lit l'extrait officiel iTunes en direct (30 s, aucun fichier dans le dépôt), 10 s après l'affichage du gage si le réglage « auto » est actif, sinon au bouton de la barre. `peine.autre` tire un autre gage.
- Migration 15 : « Tu préfères » tire au sort UNE personne de la minorité (phase `liste` = la roue, `Tirage` dans `Croustille.tsx`, puis `defense` = la barre). Les mots interdits ne servent plus. Images des secrets : table `jeux.secret_images`, lues une fois par manche par la télé (`jn_image`, `src/tv/ImageSecret.tsx`), ajoutées dans l'onglet Secrets. Elles ne vont jamais dans le dépôt : elles racontent des secrets.
- Migration 16 : les missions du Killer se modifient dans Questions, Killer (`#/admin/missions`). Il se lance dès 2 joueurs, pour l'essayer.
- Migration 17 : le trophée de la soirée (`lobby`, phase `sacre`, `src/tv/Sacre.tsx`) additionne les points du grand quiz et des secrets, `soiree` n'est envoyé qu'à la télé au menu. Bouton « Trophée de la soirée » dans la barre. Un secret se lit 7 s, le temps que l'enveloppe s'ouvre.
- Migration 18 : douze échanges validés par l'hôte (V14 à V17, P13 à P16, C11 à C14). Changer les choix d'une question efface image et explication (migration 19 les remet). Les questions sorties sont éteintes, pas supprimées. P15 et P16 sont prêtes mais éteintes.
- Migration 20 : six missions du Killer changées par l'hôte (17 à 22 entrent ; 2, 5, 9, 10, 14, 15 éteintes).
- `src/tv/Scenettes.tsx` : enveloppe, flammes (3 bonnes réponses de suite), boule de neige (personne n'a trouvé), traîneau (début d'un jeu), sueur (10 dernières secondes à la barre). Elles ne se rejouent pas si la télé est rechargée et se taisent si le système demande moins d'animations.
- `src/tv/Fetes.tsx` : votes en boules de neige (« Tu préfères »), marteau géant et secousse au verdict, boule qui se décroche (Killer, `Chute`), rideau et roses (mime trouvé), bougie des 5 dernières secondes (`Chiffre`, `Horloge`), chenille (tout le monde a trouvé), chocolat au dernier (podium, jamais en cas d'égalité), tir à la corde (égalité), cheminée (arrivée au menu), photo de famille (`src/lib/photo.ts`, bouton de la barre au menu, rien en base). Mêmes règles que les scénettes.
- Images des nouveaux secrets : l'hôte demande ici, on les dessine et on les pose en base. Aucune clé API payante.
- `src/play/des.ts` : le dé fait défiler les têtes, avec le seul bruit permis sur un téléphone.
- Son : seule la télé en fait, un téléphone qui sonne trahirait son joueur. `src/lib/musique.ts` joue une liste d'enregistrements par ambiance (`public/son`, licences dans `public/son/CREDITS.md`, aucune chanson sous droits : dépôt public) ou, à l'accueil, les fichiers ajoutés par l'hôte, gardés dans son navigateur, `src/lib/sons.ts` les effets et les réglages, `src/tv/ReglageSon.tsx` le bouton et les volumes. `decor()` dans `Tv.tsx` choisit la musique de chaque phase.
- `src/tv/Barre.tsx` : la barre de l'hôte, sous l'image et jamais dessus. Rien de secret ne passe par la vue `tv`.
- Révélation d'un secret : la télé d'abord, les téléphones attendent (`SUSPENSE`).
- `src/tv`, `src/play`, `src/admin` : les trois écrans. `src/ui` : Pépin, avatars, boules du Killer, règles en images, boutons. `src/lib/etat.ts` : synchronisation.
- `src/config.ts` : adresse et clé publique de Supabase.

## Vérifier
- `npm run build`
- `CODE_HOTE=... BASE_URL=... npm run test:e2e` : soirée à 10 joueurs. **Efface les joueurs et les parties.**
- `CODE_HOTE=... BASE_URL=... npm run test:securite` : tentatives de triche. Même avertissement.
- `node tests/mise-en-page.mjs [écrans] [vues]` : chaque écran avec un faux serveur, à 3, 10, 16, 18 et 24 joueurs. Repère chevauchements, textes coupés, éléments collés. Ne touche pas à la base. `data-pose` marque une superposition voulue, `data-dessin` un dessin.
- Regarder ensuite les captures dans `tests/captures/` (ignorées par git).
