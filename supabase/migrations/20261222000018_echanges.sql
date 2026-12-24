-- Échanges validés par l'hôte : les questions sorties sont éteintes, pas supprimées.
update jeux.quiz_questions set actif = false where id in ('V06', 'V09', 'V12', 'V13');
insert into jeux.quiz_questions (id, type, texte, options, bonne, ordre, image, explication)
select v.id, 'choix', v.texte, v.options, 0, coalesce((select q.ordre from jeux.quiz_questions q where q.id = v.place), v.secours), v.image, v.explication
from (values
  ('V14', 'V06', 6, 'Qu''a-t-on brûlé devant la cathédrale de Dijon en 1951 ?', array['Une effigie du Père Noël', 'Une effigie du Père Fouettard', 'Un sapin de 15 mètres', 'Des catalogues de jouets'], 'eglise', 'Le 23 décembre 1951, des membres du clergé l''accusent de voler la vedette à la Nativité. Le lendemain, il réapparaît sur le toit de la mairie.'),
  ('V15', 'V09', 9, 'Quel repas de Noël des millions de Japonais mangent-ils ?', array['Du poulet frit KFC', 'Des hamburgers McDonald''s', 'Des ramen instantanés', 'Du curry'], 'japon', 'Tout part d''une publicité de 1974. Aujourd''hui, environ 3,6 millions de familles suivent la tradition.'),
  ('V16', 'V13', 13, 'À Caracas, comment va-t-on traditionnellement à la messe de Noël ?', array['En rollers', 'À vélo', 'Pieds nus', 'En pyjama'], 'ampoules', 'Avant Noël, des rues sont même fermées aux voitures tôt le matin pour laisser passer les patineurs.'),
  ('V17', 'V12', 12, 'Que contient le kiviak, un plat d''hiver du Groenland ?', array['Des centaines d''oiseaux fermentés dans un phoque', 'Du requin enterré pendant des mois', 'Une tête de mouton fumée', 'De la peau de baleine crue'], 'terre', 'Les oiseaux sont cousus entiers dans la peau du phoque, puis fermentent plusieurs mois sous des pierres.')
) as v(id, place, secours, texte, options, image, explication)
on conflict (id) do nothing;

-- Des mauvais choix plus difficiles.
update jeux.quiz_questions set options = array['On la frappe avec un bâton', 'On l''arrose de vin', 'On l''enterre au jardin', 'On la décore de bougies'] where id = 'V02';
update jeux.quiz_questions set options = array['Une trêve locale avec échanges et récits de foot', 'Un cessez-le-feu signé par les états-majors', 'Un échange officiel de prisonniers', 'Une messe commune ordonnée par le pape'] where id = 'V05';
update jeux.quiz_questions set options = array['Aller au sauna', 'Pêcher sous la glace', 'Allumer un grand feu de joie', 'Faire un tournoi de cartes'] where id = 'V11';

-- Ça croustille. P15 et P16 attendent qu'une place se libère.
update jeux.questions set actif = false where id in ('P02', 'P12', 'C04', 'C06', 'C09', 'C10');
insert into jeux.questions (id, type, texte, option_a, option_b, ordre, actif)
select v.id, v.type, v.texte, v.a, v.b, coalesce((select q.ordre from jeux.questions q where q.id = v.place), v.secours), v.actif
from (values
  ('P13', 'prefere', 'P02', 3, 'Tu préfères', 'Sentir la raclette en permanence', 'Entendre Mariah Carey en permanence', true),
  ('P14', 'prefere', 'P12', 22, 'Tu préfères', 'Clignoter comme une guirlande quand tu mens', 'Clignoter comme une guirlande quand quelqu''un te plaît', true),
  ('P15', 'prefere', null, 23, 'Tu préfères', 'Savoir la date de ta mort', 'Savoir la cause de ta mort', false),
  ('P16', 'prefere', null, 24, 'Tu préfères', 'Être la personne la plus drôle de la table', 'Être la personne la plus intelligente de la table', false),
  ('C11', 'capable', 'C04', 8, 'Qui est le plus susceptible de rejoindre une secte sans s''en rendre compte ?', null, null, true),
  ('C12', 'capable', 'C06', 12, 'Qui est le plus susceptible de devenir président par accident ?', null, null, true),
  ('C13', 'capable', 'C09', 18, 'Qui est le plus susceptible de rire à un enterrement ?', null, null, true),
  ('C14', 'capable', 'C10', 20, 'Qui est le plus susceptible de raconter la même histoire trois fois ce soir ?', null, null, true)
) as v(id, type, place, secours, texte, a, b, actif)
on conflict (id) do nothing;
