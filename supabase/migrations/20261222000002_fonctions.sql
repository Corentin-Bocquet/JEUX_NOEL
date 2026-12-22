-- Fonctions internes (schéma privé) puis fonctions publiques jn_*.

create function jeux.normaliser(p text) returns text language sql immutable set search_path = '' as $$
  select translate(lower(trim(regexp_replace(coalesce(p, ''), '\s+', ' ', 'g'))),
    'àâäáãéèêëíîïìóôöòõúùûüÿçñ', 'aaaaaeeeeiiiiooooouuuuycn')
$$;

create function jeux.signaler() returns void language sql set search_path = '' as $$
  update public.jn_pulse set v = v + 1 where id = 1
$$;

-- Verrou unique : toutes les écritures passent l'une après l'autre.
create function jeux.verrouiller() returns jeux.partie language sql set search_path = '' as $$
  select * from jeux.partie where id = 1 for update
$$;

create function jeux.moi() returns uuid language sql stable set search_path = '' as $$
  select s.joueur_id from jeux.sessions s join jeux.joueurs j on j.id = s.joueur_id
  where s.uid = auth.uid() and not j.retire
$$;

create function jeux.est_admin() returns boolean language sql stable set search_path = '' as $$
  select exists (select 1 from jeux.admins where uid = auth.uid())
$$;

create function jeux.presents() returns setof jeux.joueurs language sql stable set search_path = '' as $$
  select * from jeux.joueurs where rejoint and not absent and not retire
$$;

-- Vrai si trop d'essais ratés récents pour cette clé.
create function jeux.trop_essais(p_cle text, p_max int) returns boolean language sql stable set search_path = '' as $$
  select count(*) >= p_max from jeux.essais where cle = p_cle and le > now() - interval '5 minutes'
$$;

create function jeux.erreur(p text) returns jsonb language sql immutable set search_path = '' as $$
  select jsonb_build_object('ok', false, 'erreur', p)
$$;

create function jeux.aller(p_phase text, p_secondes numeric default null) returns void language sql set search_path = '' as $$
  update jeux.partie set phase = p_phase, debut = clock_timestamp(),
    fin = case when p_secondes is null then null else clock_timestamp() + make_interval(secs => p_secondes) end
  where id = 1
$$;

-- Identifie l'étape exacte : un double appui sur "Suite" ne saute jamais d'étape.
create function jeux.etape() returns text language sql stable set search_path = '' as $$
  select p.jeu || ':' || p.phase || ':' || coalesce(p.manche_id::text, '') || ':' ||
    coalesce((select d.joueur_id::text from jeux.defenses d
      where d.manche_id = p.manche_id and d.statut = 'en_cours' and p.jeu = 'croustille'), '')
  from jeux.partie p where p.id = 1
$$;

---------------------------------------------------------------- Ça croustille

create function jeux.croustille_question(p_id text default null) returns void language plpgsql set search_path = '' as $$
declare q jeux.questions; m bigint;
begin
  if p_id is not null then
    select * into q from jeux.questions where id = p_id;
  else
    select * into q from jeux.questions where actif and not jouee order by ordre, id limit 1;
  end if;
  if q.id is null then
    update jeux.partie set manche_id = null where id = 1;
    perform jeux.aller('fin');
    return;
  end if;
  update jeux.questions set jouee = true where id = q.id;
  insert into jeux.manches (jeu, question_id, question, ouvert)
    values ('croustille', q.id, jsonb_build_object('id', q.id, 'type', q.type, 'texte', q.texte, 'a', q.option_a, 'b', q.option_b), clock_timestamp())
    returning id into m;
  update jeux.partie set jeu = 'croustille', manche_id = m where id = 1;
  perform jeux.aller('vote', (select duree_vote from jeux.partie));
end $$;

create function jeux.croustille_clore() returns void language plpgsql set search_path = '' as $$
declare m jeux.manches; r jsonb; na int; nb int; n int; tete int; camps int;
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
    select max(c) into tete from (select count(*) c from jeux.votes where manche_id = m.id group by choix) x;
    r := jsonb_build_object('camps', (select coalesce(jsonb_agg(jsonb_build_object('cle', choix, 'n', c,
        'pct', round(100.0 * c / n), 'votants', v) order by c desc, choix), '[]')
      from (select choix, count(*) c, jsonb_agg(votant order by le) v from jeux.votes where manche_id = m.id group by choix) x));
    if camps > 1 then
      insert into jeux.defenses (manche_id, joueur_id, position)
        select m.id, choix::uuid, row_number() over (order by random())
        from (select choix from jeux.votes where manche_id = m.id group by choix having count(*) = tete) x;
    end if;
  end if;

  update jeux.manches set resultat = r || jsonb_build_object('total', n, 'unanime', n > 0 and camps = 1) where id = m.id;
  perform jeux.aller('revelation');
end $$;

create function jeux.croustille_defense_suivante() returns void language plpgsql set search_path = '' as $$
declare m bigint; j uuid;
begin
  select manche_id into m from jeux.partie;
  update jeux.defenses set statut = 'fait' where manche_id = m and statut = 'en_cours';
  select d.joueur_id into j from jeux.defenses d join jeux.joueurs jo on jo.id = d.joueur_id
    where d.manche_id = m and d.statut = 'attente' and not jo.retire order by d.position limit 1;
  if j is null then
    perform jeux.aller('bilan');
  else
    update jeux.defenses set statut = 'en_cours' where manche_id = m and joueur_id = j;
    -- 2 secondes d'entrée en scène avant que le chrono ne démarre à l'écran.
    perform jeux.aller('defense', (select duree_defense + 2 from jeux.partie));
  end if;
end $$;

create function jeux.croustille_mots(p jsonb) returns void language plpgsql set search_path = '' as $$
declare m bigint; w text;
begin
  select manche_id into m from jeux.partie;
  if m is null or jsonb_typeof(p) is distinct from 'array' then return; end if;
  for w in select left(trim(x), 24) from jsonb_array_elements_text(p) x loop
    if w <> '' and (select count(*) from jeux.mots where manche_id = m) < 4
      and not exists (select 1 from jeux.mots where manche_id = m and jeux.normaliser(mot) = jeux.normaliser(w)) then
      insert into jeux.mots (manche_id, mot) values (m, w);
    end if;
  end loop;
end $$;

---------------------------------------------------------------- Quiz des secrets

create function jeux.quiz_question() returns void language plpgsql set search_path = '' as $$
declare s jeux.secrets; a uuid; o uuid[]; m bigint; se int;
begin
  select x.* into s from jeux.secrets x left join jeux.joueurs j on j.id = x.auteur
    where x.actif and not x.joue and (x.auteur is null or not j.retire)
    order by x.exemple, x.ordre, x.id limit 1;
  if s.id is null or (select count(*) from jeux.presents()) < 2 then
    update jeux.partie set quiz_finie = true, manche_id = null where id = 1;
    perform jeux.aller('podium');
    return;
  end if;
  -- Un exemple n'a pas d'auteur : on en tire un au hasard pour pouvoir tester.
  a := coalesce(s.auteur, (select id from jeux.presents() order by random() limit 1));
  select array_agg(id order by random()) into o from (
    select a as id union all
    (select id from jeux.presents() where id <> a order by random() limit 3)) x;
  select quiz_session into se from jeux.partie;
  update jeux.secrets set joue = true where id = s.id;
  insert into jeux.manches (jeu, session, secret_id, question, auteur, options)
    values ('secrets', se, s.id, jsonb_build_object('texte', s.texte), a, o) returning id into m;
  update jeux.partie set jeu = 'secrets', manche_id = m where id = 1;
  perform jeux.aller('secret', 5);
end $$;

create function jeux.quiz_ouvrir() returns void language plpgsql set search_path = '' as $$
begin
  perform jeux.aller('reponse', (select duree_reponse from jeux.partie));
  update jeux.manches set ouvert = clock_timestamp() where id = (select manche_id from jeux.partie);
end $$;

create function jeux.quiz_clore() returns void language plpgsql set search_path = '' as $$
declare m jeux.manches;
begin
  select ma.* into m from jeux.manches ma join jeux.partie p on p.manche_id = ma.id;
  insert into jeux.scores (session, joueur_id) select m.session, id from jeux.presents() on conflict do nothing;
  update jeux.scores s set
    gain = coalesce(r.points, 0),
    total = s.total + coalesce(r.points, 0),
    serie = case when s.joueur_id = m.auteur then s.serie when r.juste then s.serie + 1 else 0 end
  from (select sc.joueur_id, re.points, re.juste from jeux.scores sc
        left join jeux.reponses re on re.manche_id = m.id and re.joueur_id = sc.joueur_id
        where sc.session = m.session) r
  where s.session = m.session and s.joueur_id = r.joueur_id;
  update jeux.manches set resultat = '{}' where id = m.id;
  perform jeux.aller('resultat');
end $$;

---------------------------------------------------------------- Killer

create function jeux.killer_courant() returns bigint language sql stable set search_path = '' as $$
  select id from jeux.killer order by id desc limit 1
$$;

create function jeux.killer_lancer() returns jsonb language plpgsql set search_path = '' as $$
declare k bigint; ids uuid[]; mi text[]; n int; i int;
begin
  if exists (select 1 from jeux.killer where id = jeux.killer_courant() and statut = 'en_cours') then
    return jeux.erreur('Le Killer tourne déjà.');
  end if;
  select array_agg(id order by random()) into ids from jeux.presents();
  n := coalesce(array_length(ids, 1), 0);
  if n < 3 then return jeux.erreur('Il faut au moins 3 joueurs.'); end if;
  select array_agg(texte order by random()) into mi from jeux.missions;
  insert into jeux.killer default values returning id into k;
  for i in 1..n loop
    insert into jeux.killer_cartes (killer_id, joueur_id, cible, mission, cible_initiale, mission_initiale, position)
      values (k, ids[i], ids[i % n + 1], mi[(i - 1) % array_length(mi, 1) + 1],
              ids[i % n + 1], mi[(i - 1) % array_length(mi, 1) + 1], i);
  end loop;
  return jsonb_build_object('ok', true);
end $$;

create function jeux.killer_sortir(p_joueur uuid, p_type text) returns jsonb language plpgsql set search_path = '' as $$
declare k bigint; v jeux.killer_cartes; c jeux.killer_cartes; reste int;
begin
  select id into k from jeux.killer where id = jeux.killer_courant() and statut = 'en_cours';
  if k is null then return jeux.erreur('Aucun Killer en cours.'); end if;
  select * into v from jeux.killer_cartes where killer_id = k and joueur_id = p_joueur and vivant;
  if v.joueur_id is null then return jeux.erreur('Ce joueur est déjà éliminé.'); end if;
  select * into c from jeux.killer_cartes where killer_id = k and cible = p_joueur and vivant;

  update jeux.killer_cartes set vivant = false where killer_id = k and joueur_id = p_joueur;
  update jeux.killer_cartes set cible = v.cible, mission = v.mission where killer_id = k and joueur_id = c.joueur_id;
  update jeux.killer_demandes set statut = 'annulee'
    where killer_id = k and statut in ('attente','contestee') and (chasseur = p_joueur or cible = p_joueur);
  select count(*) into reste from jeux.killer_cartes where killer_id = k and vivant;
  insert into jeux.killer_evenements (killer_id, type, joueur_id, chasseur, mission, restants)
    values (k, p_type, p_joueur, case when p_type = 'elimine' then c.joueur_id end, case when p_type = 'elimine' then c.mission end, reste);
  if reste = 1 then
    update jeux.killer set statut = 'fini', gagnant = c.joueur_id, fini_le = now() where id = k;
    insert into jeux.killer_evenements (killer_id, type, joueur_id, restants) values (k, 'victoire', c.joueur_id, 1);
  end if;
  return jsonb_build_object('ok', true);
end $$;

---------------------------------------------------------------- Mimes

create function jeux.mimes_melanger() returns void language plpgsql set search_path = '' as $$
begin
  delete from jeux.mimes_tours where true;
  delete from jeux.mimes_equipes where true;
  insert into jeux.mimes_equipes (joueur_id, equipe)
    select id, 1 + (row_number() over (order by random()))::int % 2 from jeux.presents();
  update jeux.partie set manche_id = null where id = 1;
  perform jeux.aller('equipes');
end $$;

create function jeux.mimes_suivant() returns jsonb language plpgsql set search_path = '' as $$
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
    where q.equipe = e order by (select count(*) from jeux.mimes_tours t where t.mimeur = q.joueur_id), random() limit 1;
  if j is null then return jeux.erreur('Une équipe est vide, remélange les équipes.'); end if;
  select m.id into mi from jeux.mimes m
    order by (select count(*) from jeux.mimes_tours t where t.mime_id = m.id), random() limit 1;
  insert into jeux.mimes_tours (mimeur, equipe, mime_id) values (j, e, mi) returning id into t;
  update jeux.partie set manche_id = t where id = 1;
  perform jeux.aller('pret');
  return jsonb_build_object('ok', true);
end $$;

---------------------------------------------------------------- Horloge

-- N'importe quel écran qui demande l'état après l'échéance fait avancer la partie.
-- Marge de 400 ms pour laisser arriver les votes de la dernière seconde.
create function jeux.tic() returns void language plpgsql set search_path = '' as $$
declare p jeux.partie;
begin
  p := jeux.verrouiller();
  if p.fin is null or p.fin + interval '400 milliseconds' > clock_timestamp() then return; end if;
  if p.jeu = 'croustille' and p.phase = 'vote' then perform jeux.croustille_clore();
  elsif p.jeu = 'croustille' and p.phase = 'liste' then perform jeux.croustille_defense_suivante();
  elsif p.jeu = 'secrets' and p.phase = 'secret' then perform jeux.quiz_ouvrir();
  elsif p.jeu = 'secrets' and p.phase = 'reponse' then perform jeux.quiz_clore();
  elsif p.jeu = 'mimes' and p.phase = 'mime' then perform jeux.aller('resultat');
  else return;
  end if;
  perform jeux.signaler();
end $$;

-- Tout le monde (vu depuis moins de 2 minutes) a répondu : inutile d'attendre la fin du chrono.
create function jeux.tous_ont_joue(p_manche bigint, p_jeu text) returns boolean language sql stable set search_path = '' as $$
  select not exists (
    select 1 from jeux.presents() j where j.vu_le > now() - interval '2 minutes'
      and not exists (select 1 from jeux.votes v where p_jeu = 'croustille' and v.manche_id = p_manche and v.votant = j.id)
      and not exists (select 1 from jeux.reponses r where p_jeu = 'secrets' and r.manche_id = p_manche and r.joueur_id = j.id))
$$;

---------------------------------------------------------------- Vues

create function jeux.vue_croustille(p jeux.partie) returns jsonb language sql stable set search_path = '' as $$
  select jsonb_build_object(
    'manche', m.id,
    'question', m.question,
    'numero', (select count(*) from jeux.questions where jouee and actif),
    'total', (select count(*) from jeux.questions where actif),
    'votants', (select coalesce(jsonb_agg(votant), '[]') from jeux.votes where manche_id = m.id),
    'resultat', case when p.phase <> 'vote' then m.resultat end,
    'defenses', (select coalesce(jsonb_agg(jsonb_build_object('joueur', joueur_id, 'statut', statut) order by position), '[]') from jeux.defenses where manche_id = m.id),
    'mots', (select coalesce(jsonb_agg(mot order by id), '[]') from jeux.mots where manche_id = m.id))
  from (select 1) x left join jeux.manches m on m.id = p.manche_id
$$;

create function jeux.vue_quiz(p jeux.partie) returns jsonb language sql stable set search_path = '' as $$
  select jsonb_build_object(
    'manche', m.id,
    'texte', m.question ->> 'texte',
    'numero', (select count(*) from jeux.manches where jeu = 'secrets' and session = p.quiz_session),
    'restants', (select count(*) from jeux.secrets s left join jeux.joueurs j on j.id = s.auteur where s.actif and not s.joue and (s.auteur is null or not j.retire)),
    'options', case when p.phase <> 'secret' then to_jsonb(m.options) end,
    'repondu', (select coalesce(jsonb_agg(joueur_id), '[]') from jeux.reponses where manche_id = m.id),
    'auteur', case when p.phase in ('resultat','classement') then m.auteur end,
    'repartition', case when p.phase in ('resultat','classement') then
      (select coalesce(jsonb_object_agg(choix, n), '{}') from (select choix, count(*) n from jeux.reponses where manche_id = m.id group by choix) r) end,
    'classement', case when p.phase in ('resultat','classement','podium') then
      (select coalesce(jsonb_agg(jsonb_build_object('id', s.joueur_id, 'total', s.total, 'gain', s.gain, 'serie', s.serie) order by s.total desc, j.prenom), '[]')
       from jeux.scores s join jeux.joueurs j on j.id = s.joueur_id where s.session = p.quiz_session and not j.retire) end)
  from (select 1) x left join jeux.manches m on m.id = p.manche_id
$$;

create function jeux.vue_killer() returns jsonb language sql stable set search_path = '' as $$
  select jsonb_build_object(
    'statut', k.statut,
    'gagnant', k.gagnant,
    'joueurs', (select jsonb_agg(jsonb_build_object('id', c.joueur_id, 'vivant', c.vivant) order by j.prenom)
      from jeux.killer_cartes c join jeux.joueurs j on j.id = c.joueur_id where c.killer_id = k.id),
    'annonces', (select coalesce(jsonb_agg(jsonb_build_object('id', e.id, 'type', e.type, 'joueur', e.joueur_id, 'restants', e.restants,
        'age', extract(epoch from now() - e.le)) order by e.id), '[]')
      from (select * from jeux.killer_evenements where killer_id = k.id order by id desc limit 6) e),
    -- La chaîne n'est publiée qu'une fois la partie finie.
    'recap', case when k.statut = 'fini' then (select coalesce(jsonb_agg(jsonb_build_object(
        'joueur', e.joueur_id, 'chasseur', e.chasseur, 'mission', e.mission, 'type', e.type) order by e.id), '[]')
      from jeux.killer_evenements e where e.killer_id = k.id and e.type <> 'victoire') end)
  from jeux.killer k where k.id = jeux.killer_courant()
$$;

create function jeux.vue_mimes(p jeux.partie) returns jsonb language sql stable set search_path = '' as $$
  select jsonb_build_object(
    'tour', t.id, 'mimeur', t.mimeur, 'equipe', t.equipe, 'trouve', t.trouve,
    'mot', case when p.phase = 'resultat' then (select texte from jeux.mimes where id = t.mime_id) end,
    'equipes', (select coalesce(jsonb_agg(jsonb_build_object('id', e.joueur_id, 'equipe', e.equipe) order by j.prenom), '[]')
      from jeux.mimes_equipes e join jeux.joueurs j on j.id = e.joueur_id where not j.retire),
    'scores', jsonb_build_array(
      (select count(*) from jeux.mimes_tours where equipe = 1 and trouve),
      (select count(*) from jeux.mimes_tours where equipe = 2 and trouve)))
  from (select 1) x left join jeux.mimes_tours t on t.id = p.manche_id
$$;

create function jeux.vue_moi(p jeux.partie, j uuid) returns jsonb language sql stable set search_path = '' as $$
  select jsonb_build_object(
    'id', jo.id, 'prenom', jo.prenom, 'avatar', jo.avatar,
    'vote', case when p.jeu = 'croustille' then (select choix from jeux.votes where manche_id = p.manche_id and votant = j) end,
    'reponse', case when p.jeu = 'secrets' then (select jsonb_build_object('choix', choix) ||
        case when p.phase in ('resultat','classement') then jsonb_build_object('juste', juste, 'points', points) else '{}' end
      from jeux.reponses where manche_id = p.manche_id and joueur_id = j) end,
    'secrets', (select coalesce(jsonb_agg(jsonb_build_object('id', id, 'texte', texte) order by ordre, id), '[]') from jeux.secrets where auteur = j and envoye),
    'mime', case when p.jeu = 'mimes' and p.phase in ('pret','mime') then
      (select m.texte from jeux.mimes_tours t join jeux.mimes m on m.id = t.mime_id where t.id = p.manche_id and t.mimeur = j) end,
    'killer', (select jsonb_build_object('vivant', c.vivant,
        'cible', case when c.vivant and k.statut = 'en_cours' then c.cible end,
        'mission', case when c.vivant and k.statut = 'en_cours' then c.mission end,
        'envoyee', (select d.statut from jeux.killer_demandes d where d.killer_id = k.id and d.chasseur = j and d.cible = c.cible and d.statut in ('attente','contestee') limit 1),
        'recue', (select jsonb_build_object('id', d.id, 'chasseur', d.chasseur, 'mission', d.mission) from jeux.killer_demandes d
          where d.killer_id = k.id and d.cible = j and d.statut = 'attente' order by d.id limit 1))
      from jeux.killer_cartes c join jeux.killer k on k.id = c.killer_id where k.id = jeux.killer_courant() and c.joueur_id = j))
  from jeux.joueurs jo where jo.id = j
$$;

create function jeux.vue_admin() returns jsonb language sql stable set search_path = '' as $$
  select jsonb_build_object(
    'joueurs', (select coalesce(jsonb_agg(jsonb_build_object('id', id, 'prenom', prenom, 'avatar', avatar, 'rejoint', rejoint, 'absent', absent,
        'vu', extract(epoch from now() - vu_le)::int) order by prenom), '[]') from jeux.joueurs where not retire),
    'questions', (select coalesce(jsonb_agg(jsonb_build_object('id', id, 'type', type, 'texte', texte, 'a', option_a, 'b', option_b, 'actif', actif, 'jouee', jouee) order by ordre, id), '[]') from jeux.questions),
    -- Un secret envoyé par un invité reste masqué : l'hôte joue aussi.
    'secrets', (select coalesce(jsonb_agg(jsonb_build_object('id', s.id, 'texte', case when s.envoye then null else s.texte end,
        'auteur', s.auteur, 'exemple', s.exemple, 'envoye', s.envoye, 'actif', s.actif, 'joue', s.joue) order by s.exemple, s.ordre, s.id), '[]')
      from jeux.secrets s left join jeux.joueurs j on j.id = s.auteur where s.auteur is null or not j.retire),
    'demandes', (select coalesce(jsonb_agg(jsonb_build_object('id', id, 'chasseur', chasseur, 'cible', cible, 'mission', mission, 'statut', statut) order by id), '[]')
      from jeux.killer_demandes where killer_id = jeux.killer_courant() and statut in ('attente','contestee')))
$$;

---------------------------------------------------------------- API publique

create function public.jn_etat(p_vue text default 'play') returns jsonb
language plpgsql security definer set search_path = '' as $$
declare p jeux.partie; j uuid; adm boolean;
begin
  if auth.uid() is null then return jeux.erreur('Session absente.'); end if;
  select * into p from jeux.partie where id = 1;
  if p.fin is not null and p.fin + interval '400 milliseconds' <= clock_timestamp() then
    perform jeux.tic();
    select * into p from jeux.partie where id = 1;
  end if;
  j := jeux.moi();
  adm := jeux.est_admin();
  if p_vue = 'play' and j is not null then
    update jeux.joueurs set vu_le = now() where id = j and (vu_le is null or vu_le < now() - interval '15 seconds');
  end if;
  return jsonb_build_object(
    'ok', true,
    'maintenant', round(extract(epoch from clock_timestamp()) * 1000),
    'v', (select v from public.jn_pulse where id = 1),
    'jeu', p.jeu, 'phase', p.phase, 'etape', jeux.etape(),
    'debut', round(extract(epoch from p.debut) * 1000), 'fin', round(extract(epoch from p.fin) * 1000),
    'durees', jsonb_build_object('vote', p.duree_vote, 'defense', p.duree_defense, 'reponse', p.duree_reponse, 'mime', p.duree_mime),
    'ordre', to_jsonb(p.ordre_jeux),
    'joueurs', (select coalesce(jsonb_agg(jsonb_build_object('id', id, 'prenom', prenom, 'avatar', avatar, 'absent', absent) order by cree_le, id), '[]')
      from jeux.joueurs where rejoint and not retire),
    'croustille', case when p.jeu = 'croustille' then jeux.vue_croustille(p) end,
    'secrets', case when p.jeu = 'secrets' then jeux.vue_quiz(p) end,
    'killer', jeux.vue_killer(),
    'mimes', case when p.jeu = 'mimes' then jeux.vue_mimes(p) end,
    'est_admin', adm,
    'moi', case when p_vue = 'play' and j is not null then jeux.vue_moi(p, j) end,
    'admin', case when p_vue = 'admin' and adm then jeux.vue_admin() end);
end $$;

create function public.jn_rejoindre(p_prenom text, p_avatar jsonb, p_code text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare c text := jeux.normaliser(p_prenom); j jeux.joueurs; i uuid;
begin
  if auth.uid() is null then return jeux.erreur('Session absente.'); end if;
  if length(c) < 1 or length(trim(p_prenom)) > 14 then return jeux.erreur('Un prénom de 1 à 14 lettres.'); end if;
  if p_code is null or p_code !~ '^[0-9]{4}$' then return jeux.erreur('Un code à 4 chiffres.'); end if;
  if jsonb_typeof(p_avatar) is distinct from 'object' or length(p_avatar::text) > 400 then return jeux.erreur('Avatar invalide.'); end if;
  perform jeux.verrouiller();
  if jeux.moi() is not null then return jsonb_build_object('ok', true); end if;
  select * into j from jeux.joueurs where cle = c and not retire;
  if j.rejoint then return jeux.erreur('deja_pris'); end if;
  if j.id is null then
    if (select count(*) from jeux.joueurs where not retire) >= 40 then return jeux.erreur('La salle est pleine.'); end if;
    insert into jeux.joueurs (prenom, cle) values (trim(p_prenom), c) returning id into i;
  else i := j.id; end if;
  update jeux.joueurs set avatar = p_avatar, code_hash = extensions.crypt(p_code, extensions.gen_salt('bf', 6)),
    rejoint = true, vu_le = now(), cree_le = now() where id = i;
  insert into jeux.sessions (uid, joueur_id) values (auth.uid(), i)
    on conflict (uid) do update set joueur_id = excluded.joueur_id;
  perform jeux.signaler();
  return jsonb_build_object('ok', true);
end $$;

create function public.jn_retrouver(p_prenom text, p_code text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare j jeux.joueurs; cu text := 'uid:' || auth.uid(); cj text;
begin
  if auth.uid() is null then return jeux.erreur('Session absente.'); end if;
  perform jeux.verrouiller();
  select * into j from jeux.joueurs where cle = jeux.normaliser(p_prenom) and not retire and rejoint;
  cj := 'joueur:' || coalesce(j.id::text, 'inconnu');
  if jeux.trop_essais(cu, 6) or (j.id is not null and jeux.trop_essais(cj, 12)) then
    return jeux.erreur('Trop d''essais. Réessaie dans 5 minutes.');
  end if;
  if j.id is null or j.code_hash is distinct from extensions.crypt(coalesce(p_code, ''), j.code_hash) then
    insert into jeux.essais (cle) values (cu), (cj);
    return jeux.erreur('Prénom ou code incorrect.');
  end if;
  delete from jeux.essais where cle in (cu, cj) or le < now() - interval '1 day';
  insert into jeux.sessions (uid, joueur_id) values (auth.uid(), j.id)
    on conflict (uid) do update set joueur_id = excluded.joueur_id;
  update jeux.joueurs set absent = false, vu_le = now() where id = j.id;
  perform jeux.signaler();
  return jsonb_build_object('ok', true);
end $$;

create function public.jn_avatar(p_avatar jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  if jeux.moi() is null then return jeux.erreur('Profil absent.'); end if;
  if jsonb_typeof(p_avatar) is distinct from 'object' or length(p_avatar::text) > 400 then return jeux.erreur('Avatar invalide.'); end if;
  perform jeux.verrouiller();
  update jeux.joueurs set avatar = p_avatar where id = jeux.moi();
  perform jeux.signaler();
  return jsonb_build_object('ok', true);
end $$;

create function public.jn_quitter() returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  delete from jeux.sessions where uid = auth.uid();
  return jsonb_build_object('ok', true);
end $$;

create function public.jn_voter(p_manche bigint, p_choix text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare p jeux.partie; j uuid := jeux.moi(); t text;
begin
  if j is null then return jeux.erreur('Profil absent.'); end if;
  p := jeux.verrouiller();
  if p.jeu <> 'croustille' or p.phase <> 'vote' or p.manche_id is distinct from p_manche
    or p.fin + interval '400 milliseconds' < clock_timestamp() then return jeux.erreur('Le vote est fermé.'); end if;
  select question ->> 'type' into t from jeux.manches where id = p_manche;
  if p_choix is null
    or (t = 'prefere' and p_choix not in ('A','B'))
    or (t = 'capable' and not exists (select 1 from jeux.presents() where id::text = p_choix)) then return jeux.erreur('Choix invalide.'); end if;
  insert into jeux.votes (manche_id, votant, choix) values (p_manche, j, p_choix)
    on conflict (manche_id, votant) do update set choix = excluded.choix, le = now();
  update jeux.joueurs set vu_le = now(), absent = false where id = j;
  if jeux.tous_ont_joue(p_manche, 'croustille') then perform jeux.croustille_clore(); end if;
  perform jeux.signaler();
  return jsonb_build_object('ok', true);
end $$;

create function public.jn_repondre(p_manche bigint, p_choix uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare p jeux.partie; m jeux.manches; j uuid := jeux.moi(); duree int; ms int; bon boolean; s int; pts int := 0;
begin
  if j is null then return jeux.erreur('Profil absent.'); end if;
  p := jeux.verrouiller();
  if p.jeu <> 'secrets' or p.phase <> 'reponse' or p.manche_id is distinct from p_manche
    or p.fin + interval '400 milliseconds' < clock_timestamp() then return jeux.erreur('Trop tard.'); end if;
  select * into m from jeux.manches where id = p_manche;
  if p_choix is null or not p_choix = any (m.options) then return jeux.erreur('Choix invalide.'); end if;
  duree := p.duree_reponse * 1000;
  ms := least(duree, greatest(0, extract(epoch from clock_timestamp() - m.ouvert) * 1000)::int);
  bon := p_choix = m.auteur and j <> m.auteur;
  if bon then
    select serie into s from jeux.scores where session = m.session and joueur_id = j;
    -- 1000 points au plus vite, 500 à la dernière seconde, puis bonus de série.
    pts := round(1000 * (1 - ms::numeric / duree / 2)) + least(coalesce(s, 0), 5) * 100;
  end if;
  insert into jeux.reponses (manche_id, joueur_id, choix, ms, juste, points)
    values (p_manche, j, p_choix, ms, bon, pts) on conflict do nothing;
  update jeux.joueurs set vu_le = now(), absent = false where id = j;
  if jeux.tous_ont_joue(p_manche, 'secrets') then perform jeux.quiz_clore(); end if;
  perform jeux.signaler();
  return jsonb_build_object('ok', true);
end $$;

create function public.jn_secret_envoyer(p_texte text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare j uuid := jeux.moi(); t text := trim(coalesce(p_texte, ''));
begin
  if j is null then return jeux.erreur('Profil absent.'); end if;
  if length(t) < 4 or length(t) > 160 then return jeux.erreur('Entre 4 et 160 caractères.'); end if;
  perform jeux.verrouiller();
  if (select count(*) from jeux.secrets where auteur = j and envoye) >= 3 then return jeux.erreur('3 secrets maximum.'); end if;
  insert into jeux.secrets (texte, auteur, envoye, ordre) values (t, j, true, (select coalesce(max(ordre), 0) + 1 from jeux.secrets));
  perform jeux.signaler();
  return jsonb_build_object('ok', true);
end $$;

create function public.jn_secret_retirer(p_id uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  perform jeux.verrouiller();
  delete from jeux.secrets where id = p_id and envoye and auteur = jeux.moi();
  perform jeux.signaler();
  return jsonb_build_object('ok', true);
end $$;

create function public.jn_killer_reussie(p_cible uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare j uuid := jeux.moi(); c jeux.killer_cartes;
begin
  if j is null then return jeux.erreur('Profil absent.'); end if;
  perform jeux.verrouiller();
  select ca.* into c from jeux.killer_cartes ca join jeux.killer k on k.id = ca.killer_id
    where k.id = jeux.killer_courant() and k.statut = 'en_cours' and ca.joueur_id = j and ca.vivant;
  if c.joueur_id is null then return jeux.erreur('Tu ne joues plus.'); end if;
  -- La cible a pu changer entre l'affichage et l'appui : on n'accuse jamais la mauvaise personne.
  if c.cible is distinct from p_cible then return jeux.erreur('Ta cible vient de changer.'); end if;
  if not exists (select 1 from jeux.killer_demandes where killer_id = c.killer_id and chasseur = j and statut in ('attente','contestee')) then
    insert into jeux.killer_demandes (killer_id, chasseur, cible, mission) values (c.killer_id, j, c.cible, c.mission);
  end if;
  perform jeux.signaler();
  return jsonb_build_object('ok', true);
end $$;

create function public.jn_killer_repondre(p_demande bigint, p_ok boolean) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare j uuid := jeux.moi(); d jeux.killer_demandes; r jsonb;
begin
  perform jeux.verrouiller();
  select * into d from jeux.killer_demandes where id = p_demande and cible = j and statut = 'attente' and killer_id = jeux.killer_courant();
  if d.id is null then return jeux.erreur('Demande déjà traitée.'); end if;
  if p_ok then
    update jeux.killer_demandes set statut = 'acceptee' where id = d.id;
    r := jeux.killer_sortir(j, 'elimine');
  else
    update jeux.killer_demandes set statut = 'contestee' where id = d.id;
    r := jsonb_build_object('ok', true);
  end if;
  perform jeux.signaler();
  return r;
end $$;

create function public.jn_mime_demarrer() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare p jeux.partie;
begin
  p := jeux.verrouiller();
  if p.jeu <> 'mimes' or p.phase <> 'pret' or not exists (select 1 from jeux.mimes_tours where id = p.manche_id and mimeur = jeux.moi()) then
    return jeux.erreur('Pas maintenant.'); end if;
  perform jeux.aller('mime', p.duree_mime);
  perform jeux.signaler();
  return jsonb_build_object('ok', true);
end $$;

create function public.jn_admin_entrer(p_code text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare h text; cu text := 'admin:' || auth.uid();
begin
  if auth.uid() is null then return jeux.erreur('Session absente.'); end if;
  perform jeux.verrouiller();
  if jeux.trop_essais(cu, 6) or jeux.trop_essais('admin', 60) then return jeux.erreur('Trop d''essais. Réessaie dans 5 minutes.'); end if;
  select code_admin into h from jeux.partie;
  if h is null or h is distinct from extensions.crypt(coalesce(p_code, ''), h) then
    insert into jeux.essais (cle) values (cu), ('admin');
    return jeux.erreur('Code incorrect.');
  end if;
  insert into jeux.admins (uid) values (auth.uid()) on conflict do nothing;
  return jsonb_build_object('ok', true);
end $$;

create function public.jn_admin(p_action text, p jsonb default '{}') returns jsonb
language plpgsql security definer set search_path = '' as $$
declare pa jeux.partie; r jsonb := jsonb_build_object('ok', true); i uuid; t text; d jeux.killer_demandes;
begin
  if not jeux.est_admin() then return jeux.erreur('Accès refusé.'); end if;
  pa := jeux.verrouiller();
  if p ? 'etape' and p ->> 'etape' is distinct from jeux.etape() then
    return jsonb_build_object('ok', true, 'ignore', true);
  end if;

  case p_action
  ---------------------------------------- navigation
  when 'lobby' then
    update jeux.partie set jeu = 'lobby', manche_id = null where id = 1;
    perform jeux.aller('accueil');

  when 'lancer' then
    t := p ->> 'jeu';
    if t is null or t not in ('croustille','secrets','killer','mimes') then return jeux.erreur('Jeu inconnu.'); end if;
    update jeux.partie set jeu = t, manche_id = null where id = 1;
    perform jeux.aller('accueil');
    if t = 'croustille' and not exists (select 1 from jeux.questions where actif and not jouee) then
      update jeux.questions set jouee = false where true;
    elsif t = 'secrets' then
      if pa.quiz_finie then update jeux.partie set quiz_finie = false, quiz_session = quiz_session + 1 where id = 1; end if;
      if not exists (select 1 from jeux.secrets where actif and not joue) then update jeux.secrets set joue = false where true; end if;
    elsif t = 'mimes' and (select count(*) from jeux.presents()) >= 2 then
      perform jeux.mimes_melanger();
    end if;

  when 'suite' then
    if pa.jeu = 'croustille' then
      case pa.phase
        when 'vote' then perform jeux.croustille_clore();
        when 'revelation' then
          if exists (select 1 from jeux.defenses where manche_id = pa.manche_id) then
            perform jeux.aller('liste', (select 3 + 0.5 * count(*) from jeux.defenses where manche_id = pa.manche_id));
          else perform jeux.croustille_question(); end if;
        when 'liste' then perform jeux.croustille_defense_suivante();
        when 'defense' then
          perform jeux.croustille_mots(p -> 'mots');
          perform jeux.croustille_defense_suivante();
        when 'fin' then
          update jeux.partie set jeu = 'lobby' where id = 1;
          perform jeux.aller('accueil');
        else perform jeux.croustille_question();
      end case;
    elsif pa.jeu = 'secrets' then
      case pa.phase
        when 'secret' then perform jeux.quiz_ouvrir();
        when 'reponse' then perform jeux.quiz_clore();
        when 'resultat' then perform jeux.aller('classement');
        when 'podium' then
          update jeux.partie set jeu = 'lobby' where id = 1;
          perform jeux.aller('accueil');
        else
          if pa.phase = 'accueil' and (select count(*) from jeux.presents()) < 2 then return jeux.erreur('Il faut au moins 2 joueurs.'); end if;
          perform jeux.quiz_question();
      end case;
    elsif pa.jeu = 'mimes' then
      case pa.phase
        when 'accueil' then
          if (select count(*) from jeux.presents()) < 2 then return jeux.erreur('Il faut au moins 2 joueurs.'); end if;
          perform jeux.mimes_melanger();
        when 'pret' then perform jeux.aller('mime', pa.duree_mime);
        when 'mime' then perform jeux.aller('resultat');
        when 'fin' then
          update jeux.partie set jeu = 'lobby', manche_id = null where id = 1;
          perform jeux.aller('accueil');
        else
          if pa.phase = 'resultat' then
            update jeux.mimes_tours set trouve = coalesce((p ->> 'trouve')::boolean, false) where id = pa.manche_id;
          end if;
          r := jeux.mimes_suivant();
      end case;
    end if;

  ---------------------------------------- Ça croustille
  when 'croustille.question' then perform jeux.croustille_question(p ->> 'id');
  when 'croustille.mots' then
    if pa.jeu = 'croustille' then perform jeux.croustille_mots(p -> 'mots'); end if;
  when 'croustille.mot_retirer' then delete from jeux.mots where manche_id = pa.manche_id and pa.jeu = 'croustille' and mot = p ->> 'mot';
  when 'rallonge' then
    update jeux.partie set fin = greatest(fin, clock_timestamp()) + interval '15 seconds' where id = 1 and fin is not null;

  ---------------------------------------- quiz
  when 'quiz.podium' then
    if pa.jeu = 'secrets' then
      update jeux.partie set quiz_finie = true, manche_id = null where id = 1;
      perform jeux.aller('podium');
    end if;

  ---------------------------------------- Killer
  when 'killer.lancer' then
    r := jeux.killer_lancer();
    if (r ->> 'ok')::boolean then
      update jeux.partie set jeu = 'killer', manche_id = null where id = 1;
      perform jeux.aller('accueil');
    end if;
  when 'killer.trancher' then
    select * into d from jeux.killer_demandes where id = (p ->> 'id')::bigint and statut in ('attente','contestee');
    if d.id is null then return jeux.erreur('Demande déjà traitée.'); end if;
    if (p ->> 'oui')::boolean then
      update jeux.killer_demandes set statut = 'acceptee' where id = d.id;
      r := jeux.killer_sortir(d.cible, 'elimine');
    else update jeux.killer_demandes set statut = 'refusee' where id = d.id; end if;
  when 'killer.retirer' then r := jeux.killer_sortir((p ->> 'id')::uuid, 'retire');
  when 'killer.arreter' then update jeux.killer set statut = 'fini', fini_le = now() where id = jeux.killer_courant() and statut = 'en_cours';

  ---------------------------------------- mimes
  when 'mimes.melanger' then perform jeux.mimes_melanger();
  when 'mimes.fin' then
    if pa.phase = 'resultat' and p ? 'trouve' then
      update jeux.mimes_tours set trouve = (p ->> 'trouve')::boolean where id = pa.manche_id;
    end if;
    if pa.jeu = 'mimes' then perform jeux.aller('fin'); end if;

  ---------------------------------------- joueurs
  when 'joueur.ajouter' then
    t := trim(coalesce(p ->> 'prenom', ''));
    if length(t) < 1 or length(t) > 14 then return jeux.erreur('Un prénom de 1 à 14 lettres.'); end if;
    if exists (select 1 from jeux.joueurs where cle = jeux.normaliser(t) and not retire) then return jeux.erreur('Ce prénom existe déjà.'); end if;
    insert into jeux.joueurs (prenom, cle) values (t, jeux.normaliser(t));
  when 'joueur.absent' then update jeux.joueurs set absent = (p ->> 'absent')::boolean where id = (p ->> 'id')::uuid;
  when 'joueur.code' then
    if p ->> 'code' !~ '^[0-9]{4}$' then return jeux.erreur('Un code à 4 chiffres.'); end if;
    update jeux.joueurs set code_hash = extensions.crypt(p ->> 'code', extensions.gen_salt('bf', 6)) where id = (p ->> 'id')::uuid and rejoint;
    delete from jeux.essais where cle = 'joueur:' || (p ->> 'id');
  when 'joueur.retirer' then
    i := (p ->> 'id')::uuid;
    if exists (select 1 from jeux.killer_cartes c join jeux.killer k on k.id = c.killer_id
      where k.id = jeux.killer_courant() and k.statut = 'en_cours' and c.joueur_id = i and c.vivant) then
      perform jeux.killer_sortir(i, 'retire');
    end if;
    delete from jeux.sessions where joueur_id = i;
    update jeux.joueurs set retire = true where id = i;

  ---------------------------------------- questions
  when 'question.actif' then update jeux.questions set actif = (p ->> 'actif')::boolean where id = p ->> 'id';
  when 'question.toutes' then update jeux.questions set actif = (p ->> 'actif')::boolean where true;
  when 'question.ordre' then
    update jeux.questions q set ordre = x.n from jsonb_array_elements_text(p -> 'ids') with ordinality x(id, n) where q.id = x.id;
  when 'question.rejouer' then update jeux.questions set jouee = false where p ->> 'id' is null or id = p ->> 'id';
  when 'question.supprimer' then delete from jeux.questions where id = p ->> 'id';
  when 'question.sauver' then
    if p ->> 'type' = 'prefere' then
      if length(trim(coalesce(p ->> 'a', ''))) < 1 or length(trim(coalesce(p ->> 'b', ''))) < 1 then return jeux.erreur('Il faut les deux choix.'); end if;
    elsif length(trim(coalesce(p ->> 'texte', ''))) < 4 then return jeux.erreur('La question est vide.'); end if;
    if length(coalesce(p ->> 'texte', '')) > 160 or length(coalesce(p ->> 'a', '')) > 120 or length(coalesce(p ->> 'b', '')) > 120 then return jeux.erreur('C''est trop long.'); end if;
    insert into jeux.questions (id, type, texte, option_a, option_b, ordre)
      values (coalesce(p ->> 'id', 'P' || substr(gen_random_uuid()::text, 1, 8)), p ->> 'type',
        case when p ->> 'type' = 'prefere' then 'Tu préfères' else trim(p ->> 'texte') end,
        nullif(trim(p ->> 'a'), ''), nullif(trim(p ->> 'b'), ''), (select coalesce(min(ordre), 1) - 1 from jeux.questions))
      on conflict (id) do update set type = excluded.type, texte = excluded.texte, option_a = excluded.option_a, option_b = excluded.option_b;

  ---------------------------------------- secrets
  when 'secret.sauver' then
    t := trim(coalesce(p ->> 'texte', ''));
    if length(t) < 4 or length(t) > 160 then return jeux.erreur('Entre 4 et 160 caractères.'); end if;
    if p ->> 'auteur' is null then return jeux.erreur('Choisis l''auteur.'); end if;
    if p ->> 'id' is null then
      insert into jeux.secrets (texte, auteur, ordre) values (t, (p ->> 'auteur')::uuid, (select coalesce(max(ordre), 0) + 1 from jeux.secrets));
    else
      update jeux.secrets set texte = t, auteur = (p ->> 'auteur')::uuid, exemple = false where id = (p ->> 'id')::uuid;
    end if;
  when 'secret.actif' then update jeux.secrets set actif = (p ->> 'actif')::boolean where id = (p ->> 'id')::uuid;
  when 'secret.supprimer' then delete from jeux.secrets where id = (p ->> 'id')::uuid;
  when 'secret.exemples' then delete from jeux.secrets where exemple;
  when 'secret.rejouer' then update jeux.secrets set joue = false where true;
  when 'secret.ordre' then
    update jeux.secrets s set ordre = x.n from jsonb_array_elements_text(p -> 'ids') with ordinality x(id, n) where s.id = x.id::uuid;
  when 'secret.voir' then
    return jsonb_build_object('ok', true, 'texte', (select texte from jeux.secrets where id = (p ->> 'id')::uuid));

  ---------------------------------------- réglages
  when 'ordre_jeux' then
    if (select array_agg(x order by x) from jsonb_array_elements_text(p -> 'ordre') x) is distinct from array['croustille','killer','mimes','secrets'] then
      return jeux.erreur('Ordre invalide.'); end if;
    update jeux.partie set ordre_jeux = array(select jsonb_array_elements_text(p -> 'ordre')) where id = 1;
  when 'code' then
    if coalesce(p ->> 'code', '') !~ '^[0-9]{6,12}$' then return jeux.erreur('Entre 6 et 12 chiffres.'); end if;
    update jeux.partie set code_admin = extensions.crypt(p ->> 'code', extensions.gen_salt('bf', 8)) where id = 1;
    delete from jeux.admins where uid <> auth.uid();
  when 'reset' then
    if p ->> 'confirmation' is distinct from 'EFFACER' then return jeux.erreur('Confirmation manquante.'); end if;
    delete from jeux.manches where true;
    delete from jeux.scores where true;
    delete from jeux.killer where true;
    delete from jeux.mimes_tours where true;
    delete from jeux.mimes_equipes where true;
    delete from jeux.essais where true;
    update jeux.questions set jouee = false where true;
    update jeux.secrets set joue = false where true;
    update jeux.partie set jeu = 'lobby', manche_id = null, quiz_session = 1, quiz_finie = false where id = 1;
    perform jeux.aller('accueil');
    if (p ->> 'tout')::boolean then
      delete from jeux.secrets where not exemple;
      delete from jeux.joueurs where true;
    end if;
  else return jeux.erreur('Action inconnue.');
  end case;

  perform jeux.signaler();
  return r;
end $$;

do $$
declare f regprocedure;
begin
  for f in select p.oid::regprocedure from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.proname like 'jn\_%' loop
    execute format('revoke all on function %s from public, anon', f);
    execute format('grant execute on function %s to authenticated', f);
  end loop;
  for f in select p.oid::regprocedure from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'jeux' loop
    execute format('revoke all on function %s from public, anon, authenticated', f);
  end loop;
end $$;
