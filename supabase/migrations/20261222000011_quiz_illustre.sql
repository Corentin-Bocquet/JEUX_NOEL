-- Grand quiz : une image par question, une explication à la révélation, des réponses moins évidentes.
-- Mimes plus simples, missions du Killer écrites avec le nom de la cible ({p}), « Tu préfères » pour tout le monde.
alter table jeux.quiz_questions add column image text, add column explication text;

create or replace function jeux.gq_question() returns void language plpgsql set search_path = '' as $$
declare pa jeux.partie; q jeux.quiz_questions; o text[]; b int; m bigint;
begin
  select * into pa from jeux.partie where id = 1;
  select * into q from jeux.quiz_questions where actif and not jouee order by ordre, id limit 1;
  if q.id is null or (select count(*) from jeux.manches where jeu = 'quiz' and session = pa.gq_session) >= pa.gq_nombre then
    update jeux.partie set gq_finie = true, manche_id = null where id = 1;
    perform jeux.aller('podium');
    return;
  end if;
  o := q.options;
  b := q.bonne;
  if q.type = 'choix' then
    -- Les réponses changent de place à chaque partie.
    select array_agg(x.t order by x.h), (array_position(array_agg(x.n order by x.h), q.bonne + 1) - 1) into o, b
      from (select t, n::int as n, random() as h from unnest(q.options) with ordinality u(t, n)) x;
  end if;
  update jeux.quiz_questions set jouee = true where id = q.id;
  insert into jeux.manches (jeu, session, question) values ('quiz', pa.gq_session, jsonb_build_object(
    'type', q.type, 'texte', q.texte, 'options', to_jsonb(o), 'bonne', b, 'mini', q.mini, 'maxi', q.maxi, 'unite', q.unite, 'double', q.double, 'image', q.image, 'explication', q.explication))
    returning id into m;
  update jeux.partie set manche_id = m where id = 1;
  perform jeux.aller('question', 5);
end $$;

create or replace function jeux.vue_gq(p jeux.partie) returns jsonb language sql stable set search_path = '' as $$
  select jsonb_build_object(
    'manche', m.id,
    'type', m.question ->> 'type',
    'texte', m.question ->> 'texte',
    'double', coalesce((m.question ->> 'double')::boolean, false),
    'image', m.question ->> 'image',
    'explication', case when p.phase = 'resultat' then m.question ->> 'explication' end,
    'numero', n.numero,
    'restantes', jeux.gq_restantes(p),
    'nombre', p.gq_nombre,
    'options', case when p.phase in ('reponse','resultat') then m.question -> 'options' end,
    'mini', (m.question ->> 'mini')::int, 'maxi', (m.question ->> 'maxi')::int, 'unite', m.question ->> 'unite',
    'repondu', (select coalesce(jsonb_agg(joueur_id), '[]') from jeux.quiz_reponses where manche_id = m.id),
    'bonne', case when p.phase in ('resultat','classement') then (m.question ->> 'bonne')::int end,
    'repartition', case when p.phase = 'resultat' and m.question ->> 'type' <> 'curseur' then
      (select coalesce(jsonb_object_agg(choix, c), '{}') from (select choix, count(*) c from jeux.quiz_reponses where manche_id = m.id group by choix) r) end,
    'valeurs', case when p.phase = 'resultat' and m.question ->> 'type' = 'curseur' then
      (select coalesce(jsonb_agg(jsonb_build_object('id', joueur_id, 'v', choix) order by points desc, ms), '[]') from jeux.quiz_reponses where manche_id = m.id) end,
    'classement', case when p.phase in ('resultat','classement','podium') then
      (select coalesce(jsonb_agg(jsonb_build_object('id', s.joueur_id, 'total', s.total, 'gain', s.gain, 'serie', s.serie) order by s.total desc, j.prenom), '[]')
       from jeux.quiz_scores s join jeux.joueurs j on j.id = s.joueur_id where s.session = p.gq_session and not j.retire) end)
  from (select count(*) as numero from jeux.manches where jeu = 'quiz' and session = p.gq_session) n
  left join jeux.manches m on m.id = p.manche_id
$$;

-- Une question réécrite par l'hôte perd l'image et l'explication de l'ancienne.
create function jeux.gq_reecrite() returns trigger language plpgsql set search_path = '' as $$
begin
  if (new.texte, new.bonne, new.options) is distinct from (old.texte, old.bonne, old.options)
    and new.explication is not distinct from old.explication then new.image := null; new.explication := null; end if;
  return new;
end $$;
revoke all on function jeux.gq_reecrite() from public, anon, authenticated;

insert into jeux.quiz_questions (id, type, texte, options, bonne, mini, maxi, unite, double, ordre, image, explication) values
  ('K35', 'choix', 'Quelle est la première chanson jouée dans l''espace ?', array['« Vive le vent »','« Joyeux anniversaire »','« Blue Moon »','« La Marseillaise »'], 0, null, null, null, false, 1, 'espace', 'En décembre 1965, deux astronautes annoncent un objet étrange, piloté par un homme en rouge. Puis ils sortent un harmonica et des grelots cachés à bord.'),
  ('K08', 'vraifaux', 'Le Père Noël a été inventé par Coca-Cola.', array['Vrai','Faux'], 1, null, null, null, false, 2, 'noel', 'Il portait déjà du rouge bien avant. La marque l''a seulement rendu célèbre, avec ses publicités lancées en 1931.'),
  ('K36', 'choix', 'Combien de bulles environ dans une flûte de champagne ?', array['Un million','Cent mille','Dix mille','Mille'], 0, null, null, null, false, 3, 'flute', 'Un physicien de Reims l''a calculé en 2014 : environ un million pour 10 cl. Avant lui, on parlait même de 15 millions.'),
  ('K13', 'vraifaux', 'Les rennes femelles portent aussi des bois.', array['Vrai','Faux'], 0, null, null, null, false, 4, 'renne', 'Elles les gardent tout l''hiver, alors que les mâles adultes les perdent avant Noël. L''équipe du Père Noël est donc sûrement féminine.'),
  ('K37', 'choix', 'Pourquoi l''armée américaine suit-elle le Père Noël depuis 1955 ?', array['Un faux numéro','Un pari perdu','Un radar en panne','Un ordre du président'], 0, null, null, null, false, 5, 'radar', 'Une publicité invitait les enfants à appeler le Père Noël. Ils sont tombés sur la défense aérienne, et le colonel a joué le jeu.'),
  ('K38', 'vraifaux', 'L''étoile de Noël, la plante rouge, est un poison mortel.', array['Vrai','Faux'], 1, null, null, null, false, 6, 'fleur', 'C''est une légende née à Hawaï en 1919. Sur plus de 22 000 cas étudiés, aucun mort. Elle peut juste irriter.'),
  ('K39', 'choix', 'En Norvège, que cache-t-on le soir de Noël ?', array['Les balais','Les miroirs','Les couteaux','Les bougies'], 0, null, null, null, false, 7, 'chalet', 'La légende dit que les sorcières sortent cette nuit-là et cherchent un balai à voler pour faire un tour.'),
  ('K05', 'curseur', 'Combien de jours séparent Noël de la Saint-Valentin ?', null, 51, 20, 100, 'jours', false, 8, 'calendrier', 'Un peu plus de sept semaines pour se faire pardonner un cadeau raté.'),
  ('K40', 'choix', 'En Catalogne, que fait-on à la bûche pour avoir ses cadeaux ?', array['On la tape avec un bâton','On la jette à la mer','On l''enterre au jardin','On la fait bénir'], 0, null, null, null, false, 9, 'buche', 'On la nourrit pendant des semaines, on lui met une couverture, puis on la tape en chantant pour qu''elle « ponde » les cadeaux.'),
  ('K41', 'vraifaux', 'Le mot « Christmas » n''apparaît jamais dans « Jingle Bells ».', array['Vrai','Faux'], 0, null, null, null, false, 10, 'disque', 'La chanson parle surtout d''une balade en traîneau. Noël n''est cité nulle part, ni dans le refrain ni dans les couplets.'),
  ('K42', 'choix', 'Dans « Le père Noël est une ordure », pour quoi Pierre prend-il le gilet de Thérèse ?', array['Une serpillière','Un tapis de bain','Un couvre-théière','Un panier pour chat'], 0, null, null, null, false, 11, 'gilet', 'Thérèse l''avait tricoté elle-même. Pierre se rattrape comme il peut, très poliment.'),
  ('K10', 'curseur', 'En quelle année sort « Last Christmas », de Wham! ?', null, 1984, 1960, 2010, null, true, 12, 'disque', 'Elle a attendu plus de 36 ans pour devenir numéro 1 au Royaume-Uni, en 2021.'),
  ('K43', 'choix', 'En Finlande, quel rendez-vous précède souvent le dîner du 24 ?', array['Le sauna','Un bain glacé','Une course de rennes','Un tour en forêt'], 0, null, null, null, false, 13, 'aurore', 'On y va en famille avant la nuit. La légende dit qu''ensuite, le sauna est réservé aux lutins et aux ancêtres.'),
  ('K44', 'vraifaux', 'La Bible dit que les Rois mages étaient trois.', array['Vrai','Faux'], 1, null, null, null, false, 14, 'desert', 'Elle ne donne aucun nombre. On en a compté trois à cause des cadeaux : l''or, l''encens et la myrrhe.'),
  ('K45', 'choix', 'En Espagne, qui apporte traditionnellement les cadeaux ?', array['Les Rois mages','Saint Nicolas','L''Enfant Jésus','Une vieille sorcière'], 0, null, null, null, false, 15, 'cadeau', 'Ils passent dans la nuit du 5 au 6 janvier, après de grands défilés où ils lancent des bonbons.'),
  ('K26', 'choix', 'Combien de raisins les Espagnols mangent-ils à minuit le 31 ?', array['12','7','24','31'], 0, null, null, null, false, 16, 'raisin', 'Un à chaque coup de minuit, pour avoir douze mois de chance. Il faut avaler vite.'),
  ('K46', 'choix', 'De quelle couleur devient le fond de l''œil des rennes en hiver ?', array['Bleu','Rouge','Vert','Blanc'], 0, null, null, null, false, 17, 'renne', 'Doré en été, bleu profond en hiver. Ça l''aide à mieux voir dans la nuit polaire.'),
  ('K47', 'vraifaux', 'C''est la reine Victoria qui a inventé le sapin de Noël.', array['Vrai','Faux'], 1, null, null, null, false, 18, 'sapin', 'Elle l''a mis à la mode. À Sélestat, en Alsace, un registre en parle dès 1521.'),
  ('K09', 'choix', 'Combien de desserts compte le Noël provençal ?', array['13','7','12','24'], 0, null, null, null, false, 19, 'gateau', 'Comme Jésus et ses douze apôtres à table. La tradition veut qu''on goûte à tout.'),
  ('K48', 'curseur', 'En quelle année sort « La Grande Vadrouille » ?', null, 1966, 1945, 1985, null, false, 20, 'cinema', 'Plus de 17 millions d''entrées : elle est restée plus de trente ans le plus gros succès en France.'),
  ('K27', 'choix', 'En Islande, qui dévore ceux qui n''ont pas de vêtement neuf à Noël ?', array['Un chat géant','Un troll','Un loup blanc','Une baleine'], 0, null, null, null, false, 21, 'volcan', 'Le chat de Noël est plus haut qu''une maison. Au moins, là-bas, personne ne se plaint de recevoir des chaussettes.'),
  ('K49', 'vraifaux', 'Les guirlandes électriques de Noël sont plus vieilles que la tour Eiffel.', array['Vrai','Faux'], 0, null, null, null, false, 22, 'ampoules', 'Un associé d''Edison en met 80 sur son sapin dès 1882. La tour Eiffel arrive en 1889.'),
  ('K50', 'choix', 'Pour qui a-t-on inventé Rodolphe, le renne au nez rouge ?', array['Un grand magasin','Un film de Disney','Une marque de bonbons','Un cirque'], 0, null, null, null, false, 23, 'renne', 'En 1939, un magasin de Chicago voulait un petit livre à offrir aux clients. La chanson n''est venue que dix ans plus tard.'),
  ('K28', 'choix', 'En Suède, qu''arrive-t-il souvent à la chèvre géante en paille ?', array['Quelqu''un y met le feu','Des élans la mangent','Elle gèle et se casse','Un village la vole'], 0, null, null, null, false, 24, 'chevre', 'Gävle en construit une depuis 1966. Elle a été détruite ou abîmée environ 40 fois, malgré les gardes et les caméras.'),
  ('K51', 'choix', 'D''où trois astronautes ont-ils lancé un joyeux Noël en 1968 ?', array['De l''orbite de la Lune','Du sol de la Lune','De la station Mir','D''une capsule en mer'], 0, null, null, null, false, 25, 'terre', 'Apollo 8 : les premiers humains à tourner autour de la Lune. Le premier pas n''aura lieu que l''été suivant.'),
  ('K23', 'vraifaux', 'En Ukraine, une toile d''araignée dans le sapin porte bonheur.', array['Vrai','Faux'], 0, null, null, null, false, 26, 'toile', 'Une légende raconte que des araignées ont décoré le sapin d''une veuve trop pauvre. Au matin, leurs toiles brillaient comme de l''or.'),
  ('K52', 'curseur', 'Combien de cadeaux en tout dans « Les douze jours de Noël » ?', null, 364, 50, 600, null, false, 27, 'cadeau', 'Presque un par jour de l''année, si on additionne tous les couplets de la chanson anglaise.'),
  ('K53', 'choix', 'D''après la légende, que cachait la toute première papillote de Lyon ?', array['Un mot d''amour','Une pièce en or','Un pétard','Une dent de lait'], 0, null, null, null, false, 28, 'papillote', 'Un apprenti aurait emballé des bonbons dans des mots doux pour sa belle. Son patron, M. Papillot, aurait gardé l''idée.'),
  ('K18', 'vraifaux', 'Au Japon, on mange souvent du poulet frit à Noël.', array['Vrai','Faux'], 0, null, null, null, false, 29, 'japon', 'Une publicité des années 70 a lancé la mode. Aujourd''hui, on réserve son seau de poulet des semaines à l''avance.'),
  ('K54', 'choix', 'De quelle ville vient le panettone ?', array['Milan','Turin','Venise','Naples'], 0, null, null, null, false, 30, 'brioche', 'La légende parle de Toni, un apprenti qui aurait sauvé un dessert brûlé : le « pan de Toni ».'),
  ('K55', 'vraifaux', 'La dinde vient de Turquie.', array['Vrai','Faux'], 1, null, null, null, false, 31, 'oie', 'Elle vient d''Amérique. En français, on l''appelait « poule d''Inde », car on croyait avoir trouvé les Indes.'),
  ('K19', 'choix', 'À Caracas, comment va-t-on à la messe de Noël ?', array['En patins à roulettes','À cheval','En bateau','En pyjama'], 0, null, null, null, false, 32, 'eglise', 'La tradition est si forte que des rues étaient fermées aux voitures le matin.'),
  ('K56', 'vraifaux', 'En 1927, le Père Noël a reçu un brevet de pilote aux États-Unis.', array['Vrai','Faux'], 0, null, null, null, false, 33, 'avion', 'Le ministère du Commerce le lui a remis devant les photographes, avec des cartes pour la nuit du 24.'),
  ('K57', 'choix', 'Où dit-on « Mele Kalikimaka » pour Joyeux Noël ?', array['À Hawaï','À Tahiti','À Madagascar','En Finlande'], 0, null, null, null, false, 34, 'bulle', 'C''est « Merry Christmas » prononcé à la façon d''Hawaï, où la langue n''a ni R ni S.'),
  ('K17', 'choix', 'Dans une crèche catalane, que fait le petit personnage caché ?', array['Ses besoins','La sieste','Il vole l''encens','Il boit du vin'], 0, null, null, null, false, 35, 'desert', 'Il s''appelle le caganer et il porte chance. On en vend même à l''image des célébrités.'),
  ('K58', 'choix', 'Quel faux légume cache-t-on dans le sapin aux États-Unis ?', array['Un cornichon','Un piment','Un petit pois','Une asperge'], 0, null, null, null, false, 36, 'sapin', 'Le premier qui le trouve gagne un cadeau en plus. Les Américains disent que ça vient d''Allemagne, où presque personne ne connaît.'),
  ('K33', 'vraifaux', 'En Angleterre, fêter Noël a déjà été interdit.', array['Vrai','Faux'], 0, null, null, null, false, 37, 'couronne', 'En 1647, le Parlement trouve la fête trop peu sérieuse. À Boston, on risquait même une amende.'),
  ('K31', 'choix', 'Que regardent des millions de Suédois le 24 décembre à 15 h ?', array['Donald Duck','La messe du roi','Un match de hockey','Fifi Brindacier'], 0, null, null, null, false, 38, 'tele', 'Le même dessin animé depuis plus de 60 ans. Beaucoup de familles calent le repas dessus.'),
  ('K59', 'choix', 'Quel empereur a été couronné le jour de Noël, en l''an 800 ?', array['Charlemagne','Clovis','Hugues Capet','Pépin le Bref'], 0, null, null, null, false, 39, 'couronne', 'À Rome, par le pape Léon III. Son biographe raconte qu''il ne s''y attendait pas.'),
  ('K60', 'choix', 'Combien de petits Pères Noël farceurs passent en Islande ?', array['13','3','7','24'], 0, null, null, null, false, 40, 'volcan', 'Ils arrivent un par nuit. Il y a le lécheur de cuillères, le claqueur de portes et le voleur de saucisses.'),
  ('K15', 'choix', 'Dans « Le père Noël est une ordure », où roule-t-on les doubitchous ?', array['Sous les aisselles','Sur la cuisse','Dans le cou','Entre deux assiettes'], 0, null, null, null, false, 41, 'papillote', 'M. Preskovitch le précise fièrement : roulés à la main, sous les aisselles.'),
  ('K34', 'choix', 'En Italie, qui apporte des cadeaux sur un balai le 6 janvier ?', array['Une sorcière','Un ramoneur','Une fée','Saint Nicolas'], 0, null, null, null, false, 42, 'chaussette', 'La Befana remplit les chaussettes de bonbons. Et de charbon pour les pénibles, souvent en sucre.'),
  ('K21', 'choix', '« Les Bronzés font du ski » : qu''y a-t-il au fond de la liqueur ?', array['Un crapaud','Une vipère','Un lézard','Une souris'], 0, null, null, null, false, 43, 'bouteille', 'Une liqueur d''échalote, servie avec une fondue qui n''en est pas vraiment une.'),
  ('K32', 'choix', 'Au Mexique, quel légume sculpte-t-on juste avant Noël ?', array['Le radis','La courge','La carotte','Le navet'], 0, null, null, null, false, 44, 'cactus', 'À Oaxaca, le 23 décembre, c''est la nuit des radis. Certains pèsent plusieurs kilos.'),
  ('K04', 'choix', 'Dans « Maman, j''ai raté l''avion », où part la famille ?', array['Paris','Londres','Rome','Miami'], 0, null, null, null, false, 45, 'avion', 'Le vieux film de gangsters que Kevin regarde n''existe pas : il a été tourné exprès.'),
  ('K30', 'choix', 'Quel est le code postal du Père Noël au Canada ?', array['H0H 0H0','N0E 1N0','R3N N3S','P0L 3N0'], 0, null, null, null, false, 46, 'lettre', 'Ho ho ho ! La poste canadienne répond pour de vrai aux enfants qui écrivent.'),
  ('K06', 'choix', 'Quel fruit recevait-on autrefois au pied du sapin ?', array['Une orange','Une grenade','Une banane','Une noix de coco'], 0, null, null, null, false, 47, 'cadeau', 'Rare et chère en hiver, c''était parfois le seul cadeau. Demandez aux plus sages de la table.'),
  ('K02', 'choix', 'Qui chante « Petit Papa Noël » en 1946 ?', array['Tino Rossi','Charles Trenet','Maurice Chevalier','Luis Mariano'], 0, null, null, null, false, 48, 'disque', 'Il la chante dans le film « Destins ». C''est l''un des disques français les plus vendus de tous les temps.'),
  ('K14', 'choix', 'Dans « Sissi », qui joue la mère de Romy Schneider ?', array['Sa vraie mère','Sa sœur','Sa tante','Sa voisine'], 0, null, null, null, false, 49, 'cinema', 'Magda Schneider était déjà une vedette. Elle joue la mère de Sissi dans les trois films.')
on conflict (id) do update set type = excluded.type, texte = excluded.texte, options = excluded.options, bonne = excluded.bonne, mini = excluded.mini,
  maxi = excluded.maxi, unite = excluded.unite, double = excluded.double, ordre = excluded.ordre, image = excluded.image, explication = excluded.explication;
create trigger gq_reecrite before update on jeux.quiz_questions for each row execute function jeux.gq_reecrite();
-- Trop faciles : éteintes, pas supprimées.
update jeux.quiz_questions set actif = false, ordre = 100 where id in ('K01', 'K03', 'K07', 'K11', 'K12', 'K16', 'K20', 'K22', 'K24', 'K25', 'K29');

insert into jeux.questions (id, type, texte, option_a, option_b, ordre) values
  ('Q01', 'prefere', 'Tu préfères', 'Revivre le Noël de tes 8 ans', 'Voir le Noël de dans vingt ans', 1),
  ('Q05', 'prefere', 'Tu préfères', 'Mettre le temps sur pause dix minutes par jour', 'Revenir dix minutes en arrière une fois par jour', 5),
  ('Q11', 'prefere', 'Tu préfères', 'Lire dans les pensées de tout le monde', 'Pouvoir devenir invisible', 11),
  ('Q13', 'prefere', 'Tu préfères', 'Ne plus jamais avoir froid', 'Ne plus jamais avoir sommeil', 13),
  ('Q17', 'prefere', 'Tu préfères', 'Savoir toujours quand on te ment', 'Pouvoir mentir sans jamais te faire prendre', 17),
  ('Q33', 'prefere', 'Tu préfères', 'Un Noël parfait tous les cinq ans', 'Un Noël moyen tous les ans', 33),
  ('Q37', 'prefere', 'Tu préfères', 'Vivre sans musique', 'Vivre sans films ni séries', 37),
  ('Q51', 'prefere', 'Tu préfères', 'Avoir de nouveau 15 ans, avec les boutons', 'Garder ton âge d''aujourd''hui pour toujours', 51),
  ('Q52', 'prefere', 'Tu préfères', 'Ne plus jamais pouvoir chuchoter', 'Ne plus jamais pouvoir parler fort', 52)
on conflict (id) do update set option_a = excluded.option_a, option_b = excluded.option_b;

update jeux.mimes m set genre = x.genre, texte = x.texte from (values
  (10, 'film', 'Maman, j''ai raté l''avion'),
  (17, 'objet', 'Une bougie impossible à souffler'),
  (22, 'objet', 'Un appareil à raclette'),
  (23, 'objet', 'Une boule de Noël qui tombe du sapin'),
  (24, 'objet', 'Une guirlande qui clignote'),
  (25, 'objet', 'Un réveil le matin de Noël'),
  (27, 'animal', 'Un pingouin qui a froid'),
  (28, 'action', 'Danser un slow avec la dinde'),
  (31, 'personnage', 'Le Père Noël sur la balance'),
  (33, 'personnage', 'Le Père Noël qui danse le rock'),
  (34, 'action', 'Souffler sur une soupe brûlante'),
  (36, 'action', 'Porter un sapin beaucoup trop lourd'),
  (37, 'personnage', 'Un lutin qui a trop mangé'),
  (38, 'action', 'Croquer un nougat beaucoup trop dur'),
  (39, 'action', 'Secouer un cadeau pour deviner'),
  (40, 'animal', 'Un renne qui a le hoquet'),
  (41, 'action', 'Se brûler avec la raclette'),
  (42, 'film', 'La Reine des neiges'),
  (43, 'film', 'Titanic'),
  (44, 'personnage', 'Un enfant qui ouvre ses cadeaux'),
  (45, 'animal', 'Un chien qui vole la bûche'),
  (46, 'action', 'Rater le télésiège'),
  (51, 'action', 'Rentrer tard sans réveiller personne'),
  (52, 'animal', 'Un renne qui glisse sur la glace'),
  (57, 'personnage', 'Un chanteur de chorale qui chante faux'),
  (58, 'film', 'Rocky'),
  (60, 'film', 'Le Grinch')
) x(id, genre, texte) where m.id = x.id;

insert into jeux.missions (id, texte) values
  (1, 'Fais raconter ses pires vacances à {p}'),
  (2, 'Fais raconter son pire cadeau de Noël à {p}'),
  (3, 'Fais chanter une chanson de Noël à {p}'),
  (4, 'Fais dire « tu as raison » à {p}'),
  (5, 'Fais regarder {p} sous la table'),
  (6, 'Fais-toi prendre en photo par {p}'),
  (7, 'Fais trinquer {p} avec toi'),
  (8, 'Fais lever {p} pour aller te chercher quelque chose'),
  (9, 'Fais goûter ton assiette à {p}'),
  (10, 'Fais changer {p} de place'),
  (11, 'Fais imiter quelqu''un de la famille à {p}'),
  (12, 'Fais raconter une blague à {p}'),
  (13, 'Fais raconter une bêtise d''enfance à {p}'),
  (14, 'Fais expliquer une recette à {p}'),
  (15, 'Fais-toi faire un compliment par {p}'),
  (16, 'Fais mettre quelque chose sur la tête à {p}'),
  (17, 'Fais danser {p}, même trois secondes'),
  (18, 'Fais avouer une de ses peurs à {p}'),
  (19, 'Fais faire un compte à rebours à {p}'),
  (20, 'Fais parler {p} dans une langue étrangère'),
  (21, 'Fais faire une grimace à {p}'),
  (22, 'Fais raconter un rêve bizarre à {p}'),
  (23, 'Fais faire le bruit d''un animal à {p}'),
  (24, 'Fais jouer {p} à pierre, feuille, ciseaux'),
  (25, 'Fais citer trois rennes du Père Noël à {p}'),
  (26, 'Fais montrer ses chaussettes à {p}'),
  (27, 'Fais faire « ho ho ho » à {p}'),
  (28, 'Fais dire « je te l''avais dit » à {p}'),
  (29, 'Fais-toi donner un conseil par {p}'),
  (30, 'Fais siffler un air de Noël à {p}'),
  (31, 'Fais-toi taper dans la main par {p}'),
  (32, 'Fais raconter à {p} un Noël de son enfance')
on conflict (id) do update set texte = excluded.texte;
