-- Ça croustille, version famille : on se taquine, mais rien sur l'argent, les ex, le contenu des téléphones ou qui pense quoi de qui.
update jeux.questions q set texte = x.texte, option_a = x.a, option_b = x.b, actif = true
from (values
  ('Q01', 'Tu préfères', 'Chanter une chanson choisie par la table', 'Danser un slow avec ton voisin de droite'),
  ('Q02', 'Qui est le plus capable de se perdre avec le GPS allumé ?', null, null),
  ('Q03', 'Tu préfères', 'Porter un pull de Noël moche tout le mois de janvier', 'Sortir en chaussons de lutin pendant une semaine'),
  ('Q04', 'Qui est le plus capable de dire « je n''ai plus faim » puis de se resservir trois fois ?', null, null),
  ('Q05', 'Tu préfères', 'Parler en rimes toute la soirée', 'Chuchoter toute la soirée'),
  ('Q06', 'Qui est le plus capable de tricher à un jeu de société en jurant que non ?', null, null),
  ('Q07', 'Tu préfères', 'Passer Noël coincé dans un ascenseur avec le Père Noël', 'Passer Noël dans un igloo avec toute la famille'),
  ('Q08', 'Qui est le plus capable de s''endormir avant le dessert ?', null, null),
  ('Q09', 'Tu préfères', 'Ne plus jamais être en retard', 'Ne plus jamais attendre les autres'),
  ('Q11', 'Tu préfères', 'Raconter ta plus grosse bêtise d''enfance', 'Laisser quelqu''un d''ici la raconter à ta place'),
  ('Q15', 'Tu préfères', 'Que quelqu''un d''ici choisisse tes tenues pendant un an', 'Que quelqu''un d''ici choisisse tes vacances pendant dix ans'),
  ('Q16', 'Qui est le plus capable de trouver une excuse pour ne pas danser ?', null, null),
  ('Q17', 'Tu préfères', 'Revivre ta pire honte à l''école', 'Revivre tes pires vacances'),
  ('Q19', 'Tu préfères', 'Avoir raison, mais que personne ne te croie', 'Avoir tort, mais que tout le monde te suive'),
  ('Q20', 'Qui est le plus capable de gagner au loto et de perdre le ticket ?', null, null),
  ('Q21', 'Tu préfères', 'Recevoir des chaussettes à chaque Noël', 'Ne plus jamais avoir de surprise à Noël'),
  ('Q23', 'Tu préfères', 'Avoir un fou rire pendant un discours sérieux', 'Pleurer devant un dessin animé au cinéma'),
  ('Q26', 'Qui est le plus capable d''acheter un truc inutile juste parce qu''il est en promo ?', null, null),
  ('Q27', 'Tu préfères', 'Vivre un an sans machine à laver', 'Vivre un an sans frigo'),
  ('Q28', 'Qui est le plus capable de commenter un film du début à la fin ?', null, null),
  ('Q31', 'Tu préfères', 'Refaire ta pire coupe de cheveux', 'Remettre ta pire tenue de soirée'),
  ('Q32', 'Qui est le plus capable de répondre à un message trois semaines plus tard ?', null, null),
  ('Q34', 'Qui est le plus capable de bouder après avoir perdu à un jeu ?', null, null),
  ('Q35', 'Tu préfères', 'Commencer tous tes repas par le dessert', 'Finir tous tes repas par la soupe'),
  ('Q37', 'Tu préfères', 'Faire toute la vaisselle de Noël', 'Porter un toast de deux minutes, debout, maintenant'),
  ('Q38', 'Qui est le plus capable de faire du charme pour une deuxième part de bûche ?', null, null),
  ('Q40', 'Qui est le plus capable d''oublier la dinde dans le four ?', null, null)
) x(id, texte, a, b)
where q.id = x.id;
