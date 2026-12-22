# Les jeux de Noël

| Écran | Adresse |
|---|---|
| Télé | https://corentin-bocquet.github.io/JEUX_NOEL/#/tv |
| Invités (QR code) | https://corentin-bocquet.github.io/JEUX_NOEL/#/play |
| Télécommande | https://corentin-bocquet.github.io/JEUX_NOEL/#/admin |

## La veille
- [ ] Ouvre la télécommande sur ton téléphone et entre ton code. Change-le dans Réglages si tu veux.
- [ ] Joueurs : réserve les prénoms des invités (facultatif). Secrets : ajoute les tiens, supprime les exemples.
- [ ] Envoie l'adresse Invités à tes proches : chacun crée son profil et dépose ses secrets dans l'onglet Moi. Tu ne les vois pas, tu peux donc jouer.
- [ ] Questions : coupe celles qui fâchent, glisse les meilleures en haut.
- [ ] Fais une partie d'essai avec deux téléphones, puis Réglages, Tout remettre à zéro, « Votes, scores et Killer ».

## Une heure avant
- [ ] Ordinateur branché sur secteur, mise en veille désactivée, notifications coupées, sur le même Wi-Fi que la télé.
- [ ] Ouvre l'adresse Télé dans Google Chrome et clique sur Démarrer : cela active le son et le plein écran.
- [ ] Menu ⋮ de Chrome, Caster, enregistrer et partager, Caster, choisis la télé, source « Caster l'onglet ».
- [ ] Garde un câble HDMI à portée de main. S'il y a du retard ou des saccades, branche-le : c'est plus fiable.
- [ ] Lance le Killer dès que tout le monde a scanné. Les retardataires jouent aux autres jeux, mais ne peuvent plus entrer dans la chasse.

## Pendant la soirée
Le gros bouton de la télécommande fait toujours l'étape suivante. Un double appui ne saute rien.
La maison ramène au lobby sans rien effacer.

## Si ça plante

| Problème | Solution |
|---|---|
| Télé figée ou noire | Recharge la page (F5), clique sur Démarrer. La partie reprend au même endroit. |
| Le cast coupe | Arrête puis relance le cast, ou branche le HDMI. Les téléphones continuent sans la télé. |
| Un invité a perdu son profil | Il rescanne, puis Retrouver mon profil, avec son prénom et son code. |
| Il a oublié son code | Télécommande, Joueurs, son nom, Nouveau code. |
| « Trop d'essais » | Attends 5 minutes, ou donne-lui un nouveau code dans Joueurs. |
| Quelqu'un est parti | Joueurs, coupe son interrupteur. Pour le Killer : son nom, Retirer du Killer. |
| Un vote traîne | Appuie sur Révéler. |
| Plus de Wi-Fi | Partage de connexion d'un téléphone. L'état est en ligne, rien n'est perdu. |
| Tout le monde affiche « Reconnexion » | Vérifie sur supabase.com que le projet n'est pas en pause, puis Restore. L'offre gratuite s'endort après 7 jours sans visite : ouvre l'appli la veille. |

## Développement
`npm install`, puis `npm run dev`. L'architecture et les tests sont décrits dans [CLAUDE.md](CLAUDE.md).
