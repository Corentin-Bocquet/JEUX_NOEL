-- « Qui est le plus... » : plus de défense, la télé montre l'élu. Les mimes : une roue désigne le mimeur,
-- et c'est toujours l'hôte qui dit si c'est trouvé. Contenu plus drôle, plus Noël, sans fâcher personne.

create or replace function jeux.croustille_clore() returns void language plpgsql set search_path = '' as $$
declare m jeux.manches; r jsonb; na int; nb int; n int; camps int;
begin
  select ma.* into m from jeux.manches ma join jeux.partie p on p.manche_id = ma.id;
  select count(*), count(distinct choix) into n, camps from jeux.votes where manche_id = m.id;

  if m.question ->> 'type' = 'prefere' then
    select count(*) filter (where choix = 'A'), count(*) filter (where choix = 'B') into na, nb
      from jeux.votes where manche_id = m.id;
    r := jsonb_build_object(
      'camps', jsonb_build_array(
        jsonb_build_object('cle', 'A', 'n', na, 'pct', case when n = 0 then 0 else round(100.0 * na / n) end,
          'votants', (select coalesce(jsonb_agg(votant order by le), '[]') from jeux.votes where manche_id = m.id and choix = 'A')),
        jsonb_build_object('cle', 'B', 'n', nb, 'pct', case when n = 0 then 0 else 100 - round(100.0 * na / n) end,
          'votants', (select coalesce(jsonb_agg(votant order by le), '[]') from jeux.votes where manche_id = m.id and choix = 'B'))));
    if camps = 2 then
      insert into jeux.defenses (manche_id, joueur_id, position)
        select m.id, votant, row_number() over (order by random()) from jeux.votes
        where manche_id = m.id and (na = nb or choix = case when na < nb then 'A' else 'B' end);
    end if;
  else
    r := jsonb_build_object('camps', (select coalesce(jsonb_agg(jsonb_build_object('cle', choix, 'n', c,
        'pct', round(100.0 * c / n), 'votants', v) order by c desc, choix), '[]')
      from (select choix, count(*) c, jsonb_agg(votant order by le) v from jeux.votes where manche_id = m.id group by choix) x));
  end if;

  update jeux.manches set resultat = r || jsonb_build_object('total', n, 'unanime', n > 0 and camps = 1) where id = m.id;
  perform jeux.aller('revelation');
end $$;

create or replace function jeux.mimes_suivant() returns jsonb language plpgsql set search_path = '' as $$
declare j uuid; e int; t bigint; mi int;
begin
  -- Les retardataires rejoignent la plus petite équipe.
  for j in select id from jeux.presents() p where not exists (select 1 from jeux.mimes_equipes q where q.joueur_id = p.id) loop
    insert into jeux.mimes_equipes values (j, (select case when count(*) filter (where equipe = 1) <= count(*) filter (where equipe = 2) then 1 else 2 end from jeux.mimes_equipes));
  end loop;
  select 3 - equipe into e from jeux.mimes_tours order by id desc limit 1;
  e := coalesce(e, 1 + floor(random() * 2)::int);
  j := null;
  select q.joueur_id into j from jeux.mimes_equipes q join jeux.presents() p on p.id = q.joueur_id
    where q.equipe = e order by (select count(*) from jeux.mimes_tours t where t.mimeur = q.joueur_id),
      -- Jamais deux fois de suite la même personne.
      q.joueur_id is not distinct from (select mimeur from jeux.mimes_tours where equipe = e order by id desc limit 1), random() limit 1;
  if j is null then return jeux.erreur('Une équipe est vide, remélange les équipes.'); end if;
  select m.id into mi from jeux.mimes m
    order by (select count(*) from jeux.mimes_tours t where t.mime_id = m.id), random() limit 1;
  insert into jeux.mimes_tours (mimeur, equipe, mime_id) values (j, e, mi) returning id into t;
  update jeux.partie set manche_id = t where id = 1;
  -- La roue tourne sur la télé, puis la partie avance seule. Une équipe d'une personne n'a rien à tirer au sort.
  if (select count(*) from jeux.mimes_equipes q join jeux.presents() p on p.id = q.joueur_id where q.equipe = e) > 1 then perform jeux.aller('roue', 7);
  else perform jeux.aller('pret'); end if;
  return jsonb_build_object('ok', true);
end $$;

create or replace function jeux.tic() returns void language plpgsql set search_path = '' as $$
declare p jeux.partie;
begin
  p := jeux.verrouiller();
  if p.fin is null or p.fin + interval '400 milliseconds' > clock_timestamp() then return; end if;
  if p.jeu = 'croustille' and p.phase = 'vote' then perform jeux.croustille_clore();
  elsif p.jeu = 'croustille' and p.phase = 'liste' then perform jeux.croustille_defense_suivante();
  elsif p.jeu = 'secrets' and p.phase = 'secret' then perform jeux.quiz_ouvrir();
  elsif p.jeu = 'secrets' and p.phase = 'reponse' then perform jeux.quiz_clore();
  elsif p.jeu = 'quiz' and p.phase = 'depart' then perform jeux.gq_question();
  elsif p.jeu = 'quiz' and p.phase = 'question' then perform jeux.gq_ouvrir();
  elsif p.jeu = 'quiz' and p.phase = 'reponse' then perform jeux.gq_clore();
  elsif p.jeu = 'mimes' and p.phase = 'roue' then perform jeux.aller('pret');
  elsif p.jeu = 'mimes' and p.phase = 'mime' then perform jeux.aller('resultat');
  else return;
  end if;
  perform jeux.signaler();
end $$;

-- Le temps est écoulé mais l'hôte n'a pas tranché : le mot reste sur le téléphone du mimeur.
create or replace function jeux.vue_mimes(p jeux.partie) returns jsonb language sql stable set search_path = '' as $$
  select jsonb_build_object(
    'tour', t.id, 'mimeur', t.mimeur, 'equipe', t.equipe, 'trouve', t.trouve,
    'mot', case when p.phase = 'resultat' and t.trouve is not null then (select texte from jeux.mimes where id = t.mime_id) end,
    'equipes', (select coalesce(jsonb_agg(jsonb_build_object('id', e.joueur_id, 'equipe', e.equipe) order by j.prenom), '[]')
      from jeux.mimes_equipes e join jeux.joueurs j on j.id = e.joueur_id where not j.retire),
    'scores', jsonb_build_array(
      (select count(*) from jeux.mimes_tours where equipe = 1 and trouve),
      (select count(*) from jeux.mimes_tours where equipe = 2 and trouve)))
  from (select 1) x left join jeux.mimes_tours t on t.id = p.manche_id
$$;

create or replace function jeux.vue_moi(p jeux.partie, j uuid) returns jsonb language sql stable set search_path = '' as $$
  select jsonb_build_object(
    'id', jo.id, 'prenom', jo.prenom, 'avatar', jo.avatar,
    'vote', case when p.jeu = 'croustille' then (select choix from jeux.votes where manche_id = p.manche_id and votant = j) end,
    'reponse', case when p.jeu = 'secrets' then (select jsonb_build_object('choix', choix) ||
        case when p.phase in ('resultat','classement') then jsonb_build_object('juste', juste, 'points', points) else '{}' end
      from jeux.reponses where manche_id = p.manche_id and joueur_id = j) end,
    'secrets', (select coalesce(jsonb_agg(jsonb_build_object('id', id, 'texte', texte) order by ordre, id), '[]') from jeux.secrets where auteur = j and envoye),
    'mime', case when p.jeu = 'mimes' and p.phase in ('pret','mime','resultat') then
      (select m.texte from jeux.mimes_tours t join jeux.mimes m on m.id = t.mime_id
       where t.id = p.manche_id and t.mimeur = j and (p.phase <> 'resultat' or t.trouve is null)) end,
    'killer', (select jsonb_build_object('vivant', c.vivant,
        'cible', case when c.vivant and k.statut = 'en_cours' then c.cible end,
        'mission', case when c.vivant and k.statut = 'en_cours' then c.mission end,
        'envoyee', (select d.statut from jeux.killer_demandes d where d.killer_id = k.id and d.chasseur = j and d.cible = c.cible and d.statut in ('attente','contestee') limit 1),
        'recue', (select jsonb_build_object('id', d.id, 'chasseur', d.chasseur, 'mission', d.mission) from jeux.killer_demandes d
          where d.killer_id = k.id and d.cible = j and d.statut = 'attente' order by d.id limit 1))
      from jeux.killer_cartes c join jeux.killer k on k.id = c.killer_id where k.id = jeux.killer_courant() and c.joueur_id = j))
  from jeux.joueurs jo where jo.id = j
$$;

create or replace function public.jn_admin(p_action text, p jsonb default '{}') returns jsonb
language plpgsql security definer set search_path = '' as $$
declare pa jeux.partie; r jsonb; t text; i uuid; ok boolean;
begin
  if not jeux.est_admin() then return jeux.erreur('Accès refusé.'); end if;
  pa := jeux.verrouiller();
  if p ? 'etape' and p ->> 'etape' is distinct from jeux.etape() then
    return jsonb_build_object('ok', true, 'ignore', true);
  end if;

  if p_action = 'soiree.nouvelle' then
    if p ->> 'confirmation' is distinct from 'EFFACER' then return jeux.erreur('Confirmation manquante.'); end if;
    perform jeux.admin_quiz('reset', '{"confirmation":"EFFACER","tout":false}');
    delete from jeux.sessions where true;
    -- L'auteur d'un secret reste réservé : il retrouve sa place en tapant le même prénom.
    delete from jeux.joueurs j where j.retire or not exists (select 1 from jeux.secrets s where s.auteur = j.id);
    update jeux.joueurs set rejoint = false, absent = false, code_hash = null, vu_le = null where true;

  elsif p_action = 'mimes.verdict' then
    if pa.jeu <> 'mimes' or pa.phase not in ('mime','resultat') then return jeux.erreur('Pas maintenant.'); end if;
    update jeux.mimes_tours set trouve = coalesce((p ->> 'trouve')::boolean, false) where id = pa.manche_id;
    if pa.phase = 'mime' then perform jeux.aller('resultat'); end if;

  elsif p_action = 'suite' and pa.jeu = 'mimes' and pa.phase = 'roue' then perform jeux.aller('pret');

  elsif p_action = 'suite' and pa.jeu = 'mimes' and pa.phase = 'resultat' and not p ? 'trouve' then
    select trouve into ok from jeux.mimes_tours where id = pa.manche_id;
    if ok is null then return jeux.erreur('Trouvé ou pas trouvé ?'); end if;
    return jeux.admin_quiz(p_action, p || jsonb_build_object('trouve', ok));

  elsif p_action = 'lancer' and p ->> 'jeu' = 'mimes' then
    r := jeux.admin_quiz(p_action, p);
    -- Les règles d'abord, les équipes ensuite.
    delete from jeux.mimes_equipes where true;
    perform jeux.aller('accueil');

  elsif p_action = 'secret.sauver' and p ->> 'auteur' is null and length(trim(coalesce(p ->> 'prenom', ''))) > 0 then
    t := trim(p ->> 'prenom');
    if length(t) > 14 then return jeux.erreur('Un prénom de 1 à 14 lettres.'); end if;
    if length(trim(coalesce(p ->> 'texte', ''))) not between 4 and 160 then return jeux.erreur('Entre 4 et 160 caractères.'); end if;
    select id into i from jeux.joueurs where cle = jeux.normaliser(t) and not retire;
    if i is null then insert into jeux.joueurs (prenom, cle) values (t, jeux.normaliser(t)) returning id into i; end if;
    return jeux.admin_quiz(p_action, (p - 'prenom') || jsonb_build_object('auteur', i));

  else return jeux.admin_quiz(p_action, p);
  end if;

  perform jeux.signaler();
  return jsonb_build_object('ok', true);
end $$;

---------------------------------------------------------------- Ça croustille : 50 questions

insert into jeux.questions (id, type, texte, option_a, option_b, ordre) values
  ('Q01', 'prefere', 'Tu préfères', 'Chanter « Petit Papa Noël » debout sur ta chaise', 'Danser un slow avec ton voisin de droite', 1),
  ('Q02', 'capable', 'Qui est le plus susceptible de lancer le débat politique avant le dessert ?', null, null, 2),
  ('Q03', 'prefere', 'Tu préfères', 'Porter un pull de Noël moche tout le mois de janvier', 'Faire tes courses déguisé en renne pendant une semaine', 3),
  ('Q04', 'capable', 'Qui est le plus susceptible de vouloir ouvrir ses cadeaux en premier ?', null, null, 4),
  ('Q05', 'prefere', 'Tu préfères', 'Parler en rimes jusqu''au dessert', 'Finir toutes tes phrases par « ho ho ho » jusqu''au dessert', 5),
  ('Q06', 'capable', 'Qui est le plus susceptible de dire « il ne fallait pas » en pensant qu''il ne fallait vraiment pas ?', null, null, 6),
  ('Q07', 'prefere', 'Tu préfères', 'Rester coincé dans la cheminée avec le Père Noël', 'Rester coincé dans l''ascenseur avec toute la famille', 7),
  ('Q08', 'capable', 'Qui est le plus susceptible de s''endormir la bouche ouverte avant la bûche ?', null, null, 8),
  ('Q09', 'prefere', 'Tu préfères', 'Avoir le nez qui clignote quand un cadeau te déçoit', 'Fondre en larmes à chaque cadeau réussi', 9),
  ('Q10', 'capable', 'Qui est le plus susceptible de proposer son aide pile quand la vaisselle est finie ?', null, null, 10),
  ('Q11', 'prefere', 'Tu préfères', 'Raconter ta plus grosse bêtise d''enfance', 'Laisser quelqu''un d''ici la raconter à ta place', 11),
  ('Q12', 'capable', 'Qui est le plus susceptible de se resservir trois fois après avoir dit « je n''ai plus faim » ?', null, null, 12),
  ('Q13', 'prefere', 'Tu préfères', 'Dire tout haut ce que tu penses de chaque plat', 'Te resservir trois fois du plat que tu aimes le moins', 13),
  ('Q14', 'capable', 'Qui est le plus susceptible d''offrir un cadeau en espérant pouvoir l''emprunter ?', null, null, 14),
  ('Q15', 'prefere', 'Tu préfères', 'Que quelqu''un d''ici choisisse tes tenues pendant un an', 'Que quelqu''un d''ici choisisse ta prochaine coupe de cheveux', 15),
  ('Q16', 'capable', 'Qui est le plus susceptible de recaser un cadeau à la personne qui le lui avait offert ?', null, null, 16),
  ('Q17', 'prefere', 'Tu préfères', 'Revivre ta pire honte à l''école', 'Refaire ton pire spectacle de fin d''année, ici, ce soir', 17),
  ('Q18', 'capable', 'Qui est le plus susceptible de revendre son cadeau avant même la fin de la bûche ?', null, null, 18),
  ('Q19', 'prefere', 'Tu préfères', 'Avoir toujours raison, mais que personne ne te croie', 'Avoir toujours tort, mais que tout le monde te suive', 19),
  ('Q20', 'capable', 'Qui est le plus susceptible d''acheter tous ses cadeaux le 24 à 18 h 45 ?', null, null, 20),
  ('Q21', 'prefere', 'Tu préfères', 'Recevoir des chaussettes à chaque Noël, à vie', 'Recevoir un cadeau génial, mais le partager avec ton voisin de gauche', 21),
  ('Q22', 'capable', 'Qui est le plus susceptible de finir la soirée debout sur une chaise à chanter du Johnny ?', null, null, 22),
  ('Q23', 'prefere', 'Tu préfères', 'Avoir un fou rire pendant un discours très sérieux', 'Pleurer devant un dessin animé quand la lumière se rallume', 23),
  ('Q24', 'capable', 'Qui est le plus susceptible de dire « j''arrive » en étant encore en pyjama ?', null, null, 24),
  ('Q25', 'prefere', 'Tu préfères', 'Passer Noël sans téléphone', 'Passer Noël sans dessert', 25),
  ('Q26', 'capable', 'Qui est le plus susceptible de tricher ce soir et de le jurer sur la tête de la dinde ?', null, null, 26),
  ('Q27', 'prefere', 'Tu préfères', 'Éplucher les patates pour trente personnes', 'Faire la conversation à trente inconnus', 27),
  ('Q28', 'capable', 'Qui est le plus susceptible de commenter le film de Noël du début à la fin ?', null, null, 28),
  ('Q29', 'prefere', 'Tu préfères', 'Avoir une musique de suspense dès que tu te lèves', 'Être applaudi chaque fois que tu sors des toilettes', 29),
  ('Q30', 'capable', 'Qui est le plus susceptible de pleurer devant un téléfilm de Noël et d''accuser les oignons ?', null, null, 30),
  ('Q31', 'prefere', 'Tu préfères', 'Ressortir ta pire coupe de cheveux sur la photo de famille', 'Ressortir ta pire tenue de soirée sur la photo de famille', 31),
  ('Q32', 'capable', 'Qui est le plus susceptible de répondre à « joyeux Noël » le 4 janvier ?', null, null, 32),
  ('Q33', 'prefere', 'Tu préfères', 'Faire une déclaration d''amour à la dinde', 'Présenter tes excuses à la dinde, à genoux', 33),
  ('Q34', 'capable', 'Qui est le plus susceptible de bouder jusqu''au Nouvel An après avoir perdu ce soir ?', null, null, 34),
  ('Q35', 'prefere', 'Tu préfères', 'Manger de la bûche à tous les repas pendant un mois', 'Ne plus jamais manger de bûche', 35),
  ('Q36', 'capable', 'Qui est le plus susceptible de disparaître aux toilettes au moment de débarrasser ?', null, null, 36),
  ('Q37', 'prefere', 'Tu préfères', 'Faire toute la vaisselle de Noël', 'Porter un toast de deux minutes, debout, maintenant', 37),
  ('Q38', 'capable', 'Qui est le plus susceptible de raconter la même histoire qu''à Noël dernier, mot pour mot ?', null, null, 38),
  ('Q39', 'prefere', 'Tu préfères', 'Ne plus jamais manger de fromage', 'Ne plus jamais manger de chocolat', 39),
  ('Q40', 'capable', 'Qui est le plus susceptible de carboniser la dinde et de dire que c''est la recette ?', null, null, 40),
  ('Q41', 'prefere', 'Tu préfères', 'Être le renne qui tire le traîneau', 'Être le lutin qui emballe tout le 24 à 23 h', 41),
  ('Q42', 'capable', 'Qui est le plus susceptible d''avoir fini son calendrier de l''Avent le 2 décembre ?', null, null, 42),
  ('Q43', 'prefere', 'Tu préfères', 'Avoir des guirlandes à la place des cheveux', 'Avoir des boules de Noël à la place des oreilles', 43),
  ('Q44', 'capable', 'Qui est le plus susceptible de lancer une chorégraphie que personne n''a demandée ?', null, null, 44),
  ('Q45', 'prefere', 'Tu préfères', 'Fêter Noël tous les mois', 'Fêter ton anniversaire tous les mois, avec un an de plus à chaque fois', 45),
  ('Q46', 'capable', 'Qui est le plus susceptible de donner des conseils en cuisine sans toucher une casserole ?', null, null, 46),
  ('Q47', 'prefere', 'Tu préfères', 'Rire comme le Père Noël jusqu''à la fin de tes jours', 'Marcher comme un pingouin jusqu''à la fin de tes jours', 47),
  ('Q48', 'capable', 'Qui est le plus susceptible de se faire virer de l''atelier du Père Noël pour bavardage ?', null, null, 48),
  ('Q49', 'prefere', 'Tu préfères', 'Mettre ta photo de classe la plus ratée sur la carte de vœux', 'Faire de ton pire fou rire la sonnerie de toute la famille', 49),
  ('Q50', 'capable', 'Qui est le plus susceptible de craquer en premier dans un chalet sans Wi-Fi ?', null, null, 50)
on conflict (id) do update set type = excluded.type, texte = excluded.texte, option_a = excluded.option_a, option_b = excluded.option_b;

---------------------------------------------------------------- grand quiz : des traditions vraies, mais absurdes

insert into jeux.quiz_questions (id, type, texte, options, bonne, mini, maxi, unite, double, ordre) values
  ('K01', 'choix', 'Quel est le problème de Rodolphe, le petit renne ?', array['Son nez rouge brille','Il a le vertige','Il ronfle en vol','Il est allergique à la neige'], 0, null, null, null, false, 1),
  ('K03', 'vraifaux', 'En Australie, le Père Noël débarque en plein été.', array['Vrai','Faux'], 0, null, null, null, false, 3),
  ('K15', 'choix', 'Dans « Le père Noël est une ordure », où roule-t-on les doubitchous ?', array['Sous les aisselles','Dans la farine','Dans la neige','Entre deux chaussons'], 0, null, null, null, false, 15),
  ('K17', 'choix', 'Dans une crèche catalane, que fait le petit personnage caché ?', array['Ses besoins','La sieste','La vaisselle','Un selfie'], 0, null, null, null, false, 17),
  ('K19', 'choix', 'À Caracas, comment va-t-on à la messe de Noël ?', array['En patins à roulettes','À dos de lama','En luge','En pyjama'], 0, null, null, null, false, 19),
  ('K21', 'choix', '« Les Bronzés font du ski » : qu''y a-t-il au fond de la liqueur ?', array['Un crapaud','Un dentier','Une chaussette','Un gant de ski'], 0, null, null, null, false, 21),
  ('K23', 'vraifaux', 'En Ukraine, une toile d''araignée dans le sapin porte bonheur.', array['Vrai','Faux'], 0, null, null, null, false, 23),
  ('K27', 'choix', 'En Islande, qui dévore ceux qui n''ont pas de vêtement neuf à Noël ?', array['Un chat géant','Un renne jaloux','Un vendeur de pulls','Un bonhomme de neige'], 0, null, null, null, false, 27),
  ('K28', 'choix', 'En Suède, qu''arrive-t-il souvent à la chèvre de Noël géante, en paille ?', array['Quelqu''un y met le feu','Elle s''envole','Elle est mangée','Elle se marie'], 0, null, null, null, false, 28),
  ('K30', 'choix', 'Quel est le code postal du Père Noël au Canada ?', array['H0H 0H0','N0E 1N0','R3N N3S','B0B 0B0'], 0, null, null, null, false, 30),
  ('K31', 'choix', 'Que regardent des millions de Suédois le 24 décembre à 15 h ?', array['Donald Duck','La météo','Le foot','Une bûche qui brûle'], 0, null, null, null, false, 31),
  ('K32', 'choix', 'Au Mexique, quel légume sculpte-t-on juste avant Noël ?', array['Le radis','La patate','Le chou','Le poireau'], 0, null, null, null, false, 32),
  ('K33', 'vraifaux', 'En Angleterre, fêter Noël a déjà été interdit.', array['Vrai','Faux'], 0, null, null, null, false, 33),
  ('K34', 'choix', 'En Italie, qui apporte des cadeaux sur un balai le 6 janvier ?', array['Une sorcière','Un facteur','Le pape','Une aspiratrice'], 0, null, null, null, false, 34)
on conflict (id) do update set type = excluded.type, texte = excluded.texte, options = excluded.options, bonne = excluded.bonne,
  mini = excluded.mini, maxi = excluded.maxi, unite = excluded.unite, double = excluded.double;

---------------------------------------------------------------- 60 mimes

insert into jeux.mimes (id, texte) values
  (1, 'Faire semblant d''adorer un pull affreux'),
  (2, 'Le Père Noël coincé dans la cheminée'),
  (3, 'Ouvrir une huître qui se défend'),
  (4, 'Skier pour la première fois'),
  (5, 'Découper une dinde encore congelée'),
  (6, 'Accrocher l''étoile et tomber dans le sapin'),
  (7, 'Un renne qui refuse de décoller'),
  (8, 'Un bonhomme de neige qui fond'),
  (9, 'Marcher sur du verglas avec les courses'),
  (10, 'Emballer un vélo'),
  (11, 'Démêler la guirlande de l''an dernier'),
  (12, 'Un selfie de famille raté'),
  (13, 'S''endormir à table sans se faire remarquer'),
  (14, 'Perdre une bataille de boules de neige'),
  (15, 'Enfiler un pull trois tailles trop petit'),
  (16, 'Goûter un plat immangeable en souriant'),
  (17, 'Passer la douane avec du foie gras sous le pull'),
  (18, 'Un karaoké après trois coupes de champagne'),
  (19, 'Un Père Noël qui a mal au dos'),
  (20, 'Chercher ses lunettes posées sur son nez'),
  (21, 'Un chat qui attaque le sapin'),
  (22, 'Changer la couche d''un bébé qui gigote'),
  (23, 'Un cours de yoga après la bûche'),
  (24, 'Courir après son train avec une bûche'),
  (25, 'Monter un meuble sans la notice'),
  (26, 'Une demande en mariage, genou bloqué'),
  (27, 'Un pingouin en retard'),
  (28, 'Le discours de tonton qui ne finit jamais'),
  (29, 'Un bouchon de champagne qui casse le lustre'),
  (30, 'Danser la macarena avec une assiette pleine'),
  (31, 'Un vampire chez le dentiste'),
  (32, 'Faire la queue aux toilettes, très urgent'),
  (33, 'Un serveur qui porte dix assiettes'),
  (34, 'Se réveiller et découvrir qu''on est le 26'),
  (35, 'Un enfant qui fait semblant de dormir'),
  (36, 'Un sapin géant dans une toute petite voiture'),
  (37, 'Un lutin qui fait grève'),
  (38, 'Une dent collée dans le nougat'),
  (39, 'Chercher un cadeau trop bien caché'),
  (40, 'Un robot en panne qui sert le café'),
  (41, 'Se brûler avec la raclette et faire comme si de rien n''était'),
  (42, 'Un astronaute qui a envie de faire pipi'),
  (43, 'Tricher aux cartes, très mal'),
  (44, 'Un créneau sous les yeux de toute la famille'),
  (45, 'Un chien qui ne veut pas sortir'),
  (46, 'Prendre un télésiège pour la première fois'),
  (47, 'Un lutin qui emballe des cadeaux à la chaîne'),
  (48, 'Perdre son pain dans la fondue'),
  (49, 'Une dinde qui s''échappe du four'),
  (50, 'Un renne qui a le mal de l''air'),
  (51, 'Rentrer à 4 h du matin sans réveiller personne'),
  (52, 'Un moustique en pleine nuit'),
  (53, 'Marcher pieds nus sur un jouet'),
  (54, 'Voler le dernier petit four'),
  (55, 'Ouvrir un paquet avec beaucoup trop de scotch'),
  (56, 'Faire la bise à une moustache qui pique'),
  (57, 'Un chanteur d''opéra qui a le hoquet'),
  (58, 'Un fantôme enrhumé'),
  (59, 'Faire rentrer la bûche dans un frigo plein'),
  (60, 'Gagner au loto et devoir le cacher')
on conflict (id) do update set texte = excluded.texte;

---------------------------------------------------------------- 24 missions du Killer

insert into jeux.missions (id, texte) values
  (1, 'avouer son pire cadeau reçu'),
  (2, 'critiquer un plat'),
  (3, 'raconter ses pires vacances'),
  (4, 'faire un selfie en grimaçant'),
  (5, 'dire « à mon époque »'),
  (6, 'avouer un cadeau refilé à quelqu''un d''autre'),
  (7, 'chanter une phrase d''une chanson de Noël'),
  (8, 'dire « tu as raison »'),
  (9, 'imiter quelqu''un de la famille'),
  (10, 'avouer un mensonge à ses parents'),
  (11, 'porter un toast debout'),
  (12, 'dire « ho ho ho »'),
  (13, 'accepter de faire la vaisselle'),
  (14, 'faire un compliment sur une tenue'),
  (15, 'resservir quelqu''un à boire'),
  (16, 'raconter une blague nulle'),
  (17, 'parler la bouche pleine'),
  (18, 'donner un bout de son dessert'),
  (19, 'regarder sous la table'),
  (20, 'dire « c''était mieux avant »'),
  (21, 'se mettre un objet sur la tête'),
  (22, 'applaudir tout seul'),
  (23, 'faire trois pas de danse'),
  (24, 'bâiller')
on conflict (id) do update set texte = excluded.texte;

do $$
declare f regprocedure;
begin
  for f in select p.oid::regprocedure from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.proname in ('jn_etat','jn_admin') loop
    execute format('revoke all on function %s from public, anon', f);
    execute format('grant execute on function %s to authenticated', f);
  end loop;
  for f in select p.oid::regprocedure from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'jeux' loop
    execute format('revoke all on function %s from public, anon, authenticated', f);
  end loop;
end $$;
