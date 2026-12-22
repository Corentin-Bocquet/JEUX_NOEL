# Les jeux de Noël

Jeux de soirée : la télé affiche (`#/tv`), chaque invité joue sur son téléphone (`#/play`), l'hôte pilote (`#/admin`).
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
- `src/tv`, `src/play`, `src/admin` : les trois écrans. `src/ui` : Pépin, avatars, boutons. `src/lib/etat.ts` : synchronisation.
- `src/config.ts` : adresse et clé publique de Supabase.

## Vérifier
- `npm run build`
- `CODE_HOTE=... BASE_URL=... npm run test:e2e` : soirée à 10 joueurs. **Efface les joueurs et les parties.**
- `CODE_HOTE=... BASE_URL=... npm run test:securite` : tentatives de triche. Même avertissement.
- Regarder ensuite les captures dans `tests/captures/` (ignorées par git).
