# Les jeux de Noël

| Écran | Adresse |
|---|---|
| Télé, d'où tu lances tout | https://corentin-bocquet.github.io/JEUX_NOEL/#/tv |
| Invités (QR code) | https://corentin-bocquet.github.io/JEUX_NOEL/#/play |
| Préparation, facultatif | https://corentin-bocquet.github.io/JEUX_NOEL/#/admin |

## La veille
- [ ] Ouvre la page Télé sur l'ordinateur, entre ton code, Démarrer. Le code n'est demandé qu'une fois par ordinateur.
- [ ] En bas, Préparer, puis Secrets : écris chaque secret et choisis son auteur. S'il n'a pas encore scanné, tape son prénom : il retrouvera son secret en tapant le même.
- [ ] Préparer, puis Questions : coupe ce qui ne te plaît pas, glisse les meilleures en haut, ajoute les tiennes.
- [ ] Fais une partie d'essai avec deux téléphones, puis clique sur Nouvelle soirée : joueurs et scores effacés, secrets et questions gardés.

Fais tout ça sans diffuser sur la télé : la page Préparer montre les secrets.

## Une heure avant
- [ ] Ordinateur branché sur secteur, mise en veille désactivée, notifications coupées, sur le même Wi-Fi que la télé.
- [ ] Ouvre l'adresse Télé dans Google Chrome et clique sur Démarrer : cela active le son et le plein écran.
- [ ] Menu ⋮ de Chrome, Caster, enregistrer et partager, Caster, choisis la télé, source « Caster l'onglet ».
- [ ] Garde un câble HDMI à portée de main. S'il y a du retard ou des saccades, branche-le : c'est plus fiable.
- [ ] Lance le Killer dès que tout le monde a scanné. Les retardataires jouent aux autres jeux, mais ne peuvent plus entrer dans la chasse.

## Pendant la soirée
Pour entrer, un invité scanne, tape son prénom, crée son personnage et appuie sur C'est moi. La télé montre les personnages en direct et compte ceux qui sont encore en création : laisse-leur une minute avant de lancer le premier jeu.
Sur la télé, clique sur un jeu, puis sur le gros bouton en bas à droite : il fait toujours l'étape suivante. La barre d'espace fait pareil. Un double appui ne saute rien.
Chaque jeu s'ouvre sur ses règles en trois images : lis-les à voix haute, puis lance.
La maison, en bas à gauche, ramène au menu.
Pas à l'aise avec le téléphone ? Deux personnes peuvent jouer ensemble sous un seul prénom, par exemple « Papi et Mamie ».

| Jeu | Durée | Bon moment |
|---|---|---|
| Le grand quiz | 10 questions, environ 10 minutes | Pour commencer, tout le monde comprend |
| Ça croustille | 1 minute par « Qui est le plus », 2 à 5 minutes par « Tu préfères » | Quand l'ambiance est lancée |
| Le quiz des secrets | 1 minute par secret | Au dessert |
| Les mimes | 1 minute par tour | Pour faire lever tout le monde |
| Le Killer | Toute la soirée, en parallèle | À lancer dès que tout le monde a scanné |

Aux mimes, la roue tire le mimeur au sort. Le chrono n'est qu'une indication : tu cliques sur Trouvé ou Pas trouvé, pendant ou après, et tu peux corriger tant que le mime suivant n'est pas lancé.

## Si ça plante

| Problème | Solution |
|---|---|
| Télé figée ou noire | Recharge la page (F5), clique sur Démarrer. La partie reprend au même endroit. |
| Le cast coupe | Arrête puis relance le cast, ou branche le HDMI. Les téléphones continuent sans la télé. |
| Un invité a perdu son profil | Il rescanne : son téléphone le reconnaît tout seul. S'il a changé de téléphone : Retrouver mon profil, avec son prénom et le code de secours de l'onglet Moi. |
| Il a oublié son code | Préparer, Joueurs, son nom, Nouveau code. |
| « Trop d'essais » | Attends 5 minutes, ou donne-lui un nouveau code dans Joueurs. |
| Quelqu'un est parti, ou un profil en trop | Au menu, clique sur son avatar : Absent un moment, ou Retirer de la soirée. |
| L'ordinateur lâche | Ouvre la page Préparation sur ton téléphone : elle pilote aussi les jeux. |
| Un vote traîne | Appuie sur Révéler. |
| Plus de Wi-Fi | Partage de connexion d'un téléphone. L'état est en ligne, rien n'est perdu. |
| Tout le monde affiche « Reconnexion » | Vérifie sur supabase.com que le projet n'est pas en pause, puis Restore. L'offre gratuite s'endort après 7 jours sans visite : ouvre l'appli la veille. |

## Développement
`npm install`, puis `npm run dev`. L'architecture et les tests sont décrits dans [CLAUDE.md](CLAUDE.md).
