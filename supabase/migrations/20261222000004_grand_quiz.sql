-- Le Grand Quiz : questions de Noël pour toute la famille.
-- Trois formats : quatre réponses, vrai ou faux, et le curseur (le plus proche gagne le plus).

create table jeux.quiz_questions (
  id text primary key,
  type text not null check (type in ('choix','vraifaux','curseur')),
  texte text not null,
  options text[],
  bonne int not null, -- rang de la bonne réponse (à partir de 0), ou valeur exacte pour un curseur
  mini int,
  maxi int,
  unite text,
  double boolean not null default false,
  actif boolean not null default true,
  jouee boolean not null default false,
  ordre int not null default 0
);
create table jeux.quiz_reponses (
  manche_id bigint not null references jeux.manches on delete cascade,
  joueur_id uuid not null references jeux.joueurs on delete cascade,
  choix int not null,
  ms int not null,
  juste boolean not null,
  points int not null,
  primary key (manche_id, joueur_id)
);
create table jeux.quiz_scores (
  session int not null,
  joueur_id uuid not null references jeux.joueurs on delete cascade,
  total int not null default 0,
  gain int not null default 0,
  serie int not null default 0,
  primary key (session, joueur_id)
);
alter table jeux.quiz_questions enable row level security;
alter table jeux.quiz_reponses enable row level security;
alter table jeux.quiz_scores enable row level security;
revoke all on jeux.quiz_questions, jeux.quiz_reponses, jeux.quiz_scores from public, anon, authenticated;

alter table jeux.partie
  add column gq_session int not null default 1,
  add column gq_finie boolean not null default false,
  add column gq_nombre int not null default 10,
  alter column duree_reponse set default 30,
  alter column ordre_jeux set default array['quiz','croustille','secrets','killer','mimes'];
-- 30 secondes : personne n'est pressé, et la manche se ferme dès que tout le monde a répondu.
update jeux.partie set duree_reponse = 30, ordre_jeux = array['quiz'] || ordre_jeux where not 'quiz' = any (ordre_jeux);

---------------------------------------------------------------- moteur

create function jeux.gq_question() returns void language plpgsql set search_path = '' as $$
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
    'type', q.type, 'texte', q.texte, 'options', to_jsonb(o), 'bonne', b, 'mini', q.mini, 'maxi', q.maxi, 'unite', q.unite, 'double', q.double))
    returning id into m;
  update jeux.partie set manche_id = m where id = 1;
  perform jeux.aller('question', 5);
end $$;

create function jeux.gq_ouvrir() returns void language plpgsql set search_path = '' as $$
begin
  perform jeux.aller('reponse', (select duree_reponse from jeux.partie));
  update jeux.manches set ouvert = clock_timestamp() where id = (select manche_id from jeux.partie);
end $$;

create function jeux.gq_clore() returns void language plpgsql set search_path = '' as $$
declare m jeux.manches;
begin
  select ma.* into m from jeux.manches ma join jeux.partie p on p.manche_id = ma.id;
  insert into jeux.quiz_scores (session, joueur_id) select m.session, id from jeux.presents() on conflict do nothing;
  update jeux.quiz_scores s set
    gain = coalesce(r.points, 0),
    total = s.total + coalesce(r.points, 0),
    serie = case when r.juste then s.serie + 1 else 0 end
  from (select sc.joueur_id, re.points, re.juste from jeux.quiz_scores sc
        left join jeux.quiz_reponses re on re.manche_id = m.id and re.joueur_id = sc.joueur_id
        where sc.session = m.session) r
  where s.session = m.session and s.joueur_id = r.joueur_id;
  perform jeux.aller('resultat');
end $$;

-- Vrai quand la manche en cours est la dernière de la partie.
create function jeux.gq_restantes(p jeux.partie) returns int language sql stable set search_path = '' as $$
  select least(
    (select count(*) from jeux.quiz_questions where actif and not jouee),
    greatest(0, p.gq_nombre - (select count(*) from jeux.manches where jeu = 'quiz' and session = p.gq_session)))::int
$$;

create function jeux.vue_gq(p jeux.partie) returns jsonb language sql stable set search_path = '' as $$
  select jsonb_build_object(
    'manche', m.id,
    'type', m.question ->> 'type',
    'texte', m.question ->> 'texte',
    'double', coalesce((m.question ->> 'double')::boolean, false),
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

---------------------------------------------------------------- raccords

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
  elsif p.jeu = 'mimes' and p.phase = 'mime' then perform jeux.aller('resultat');
  else return;
  end if;
  perform jeux.signaler();
end $$;

create or replace function jeux.tous_ont_joue(p_manche bigint, p_jeu text) returns boolean language sql stable set search_path = '' as $$
  select not exists (
    select 1 from jeux.presents() j where j.vu_le > now() - interval '2 minutes'
      and not exists (select 1 from jeux.votes v where p_jeu = 'croustille' and v.manche_id = p_manche and v.votant = j.id)
      and not exists (select 1 from jeux.quiz_reponses r where p_jeu = 'quiz' and r.manche_id = p_manche and r.joueur_id = j.id)
      and not exists (select 1 from jeux.reponses r where p_jeu = 'secrets' and r.manche_id = p_manche and r.joueur_id = j.id))
$$;

-- L'état d'origine, plus le Grand Quiz.
alter function public.jn_etat(text) rename to etat_base;
alter function public.etat_base(text) set schema jeux;
create function public.jn_etat(p_vue text default 'play') returns jsonb
language plpgsql security definer set search_path = '' as $$
declare r jsonb; p jeux.partie; j uuid;
begin
  r := jeux.etat_base(p_vue);
  if not (r ->> 'ok')::boolean then return r; end if;
  select * into p from jeux.partie where id = 1;
  -- Une autre action s'est glissée entre les deux lectures : on relit pour rester cohérent.
  if r ->> 'etape' is distinct from jeux.etape() then r := jeux.etat_base(p_vue); select * into p from jeux.partie where id = 1; end if;
  r := r || jsonb_build_object('quiz', case when p.jeu = 'quiz' then jeux.vue_gq(p) end);
  if jsonb_typeof(r -> 'moi') = 'object' then
    j := (r -> 'moi' ->> 'id')::uuid;
    r := jsonb_set(r, '{moi,quiz}', coalesce(case when p.jeu = 'quiz' then (
      select jsonb_build_object('choix', choix) || case when p.phase in ('resultat','classement') then jsonb_build_object('juste', juste, 'points', points) else '{}' end
      from jeux.quiz_reponses where manche_id = p.manche_id and joueur_id = j) end, 'null'));
  end if;
  if jsonb_typeof(r -> 'admin') = 'object' then
    r := jsonb_set(r, '{admin,quiz}', (select coalesce(jsonb_agg(jsonb_build_object('id', id, 'type', type, 'texte', texte, 'options', options, 'bonne', bonne,
      'mini', mini, 'maxi', maxi, 'unite', unite, 'double', double, 'actif', actif, 'jouee', jouee) order by ordre, id), '[]') from jeux.quiz_questions));
  end if;
  return r;
end $$;

create function public.jn_quiz_repondre(p_manche bigint, p_choix int) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare p jeux.partie; q jsonb; m jeux.manches; j uuid := jeux.moi(); duree int; ms int; ecart numeric; bon boolean; s int; pts int := 0;
begin
  if j is null then return jeux.erreur('Profil absent.'); end if;
  p := jeux.verrouiller();
  if p.jeu <> 'quiz' or p.phase <> 'reponse' or p.manche_id is distinct from p_manche
    or p.fin + interval '400 milliseconds' < clock_timestamp() then return jeux.erreur('Trop tard.'); end if;
  select * into m from jeux.manches where id = p_manche;
  q := m.question;
  duree := p.duree_reponse * 1000;
  ms := least(duree, greatest(0, extract(epoch from clock_timestamp() - m.ouvert) * 1000)::int);
  if q ->> 'type' = 'curseur' then
    if p_choix is null or p_choix < (q ->> 'mini')::int or p_choix > (q ->> 'maxi')::int then return jeux.erreur('Choix invalide.'); end if;
    -- Pile dessus : 1000 points. À un quart de la règle ou plus loin : rien.
    ecart := abs(p_choix - (q ->> 'bonne')::int)::numeric / ((q ->> 'maxi')::int - (q ->> 'mini')::int);
    pts := round(1000 * greatest(0, 1 - 4 * ecart));
    bon := pts >= 500;
  else
    if p_choix is null or p_choix < 0 or p_choix >= jsonb_array_length(q -> 'options') then return jeux.erreur('Choix invalide.'); end if;
    bon := p_choix = (q ->> 'bonne')::int;
    if bon then pts := round(1000 * (1 - ms::numeric / duree / 2)); end if;
  end if;
  if (q ->> 'double')::boolean then pts := pts * 2; end if;
  if bon then
    select serie into s from jeux.quiz_scores where session = m.session and joueur_id = j;
    pts := pts + least(coalesce(s, 0), 5) * 100;
  end if;
  insert into jeux.quiz_reponses (manche_id, joueur_id, choix, ms, juste, points)
    values (p_manche, j, p_choix, ms, bon, pts) on conflict do nothing;
  update jeux.joueurs set vu_le = now(), absent = false where id = j;
  if jeux.tous_ont_joue(p_manche, 'quiz') then perform jeux.gq_clore(); end if;
  perform jeux.signaler();
  return jsonb_build_object('ok', true);
end $$;

-- La télécommande d'origine, plus les actions du Grand Quiz.
alter function public.jn_admin(text, jsonb) rename to admin_base;
alter function public.admin_base(text, jsonb) set schema jeux;
create function public.jn_admin(p_action text, p jsonb default '{}') returns jsonb
language plpgsql security definer set search_path = '' as $$
declare pa jeux.partie; o text[]; k text;
begin
  if not jeux.est_admin() then return jeux.erreur('Accès refusé.'); end if;
  pa := jeux.verrouiller();
  if p ? 'etape' and p ->> 'etape' is distinct from jeux.etape() then
    return jsonb_build_object('ok', true, 'ignore', true);
  end if;

  if p_action = 'lancer' and p ->> 'jeu' = 'quiz' then
    update jeux.partie set jeu = 'quiz', manche_id = null where id = 1;
    perform jeux.aller('accueil');
    if pa.gq_finie or not exists (select 1 from jeux.quiz_scores where session = pa.gq_session) then
      update jeux.partie set gq_finie = false, gq_session = gq_session + 1 where id = 1;
      -- Pas assez de questions neuves pour une partie entière : on remet tout le paquet.
      if (select count(*) from jeux.quiz_questions where actif and not jouee) < pa.gq_nombre then
        update jeux.quiz_questions set jouee = false where true;
      end if;
    end if;

  elsif p_action = 'suite' and pa.jeu = 'quiz' then
    case pa.phase
      when 'accueil' then
        if (select count(*) from jeux.presents()) < 1 then return jeux.erreur('Personne n''a encore scanné.'); end if;
        if jeux.gq_restantes(pa) = 0 then return jeux.erreur('Aucune question active.'); end if;
        perform jeux.aller('depart', 4);
      when 'depart' then perform jeux.gq_question();
      when 'question' then perform jeux.gq_ouvrir();
      when 'reponse' then perform jeux.gq_clore();
      -- Après la dernière question, pas de classement : le suspense tient jusqu'au podium.
      when 'resultat' then
        if jeux.gq_restantes(pa) = 0 then perform jeux.gq_question(); else perform jeux.aller('classement'); end if;
      when 'classement' then perform jeux.gq_question();
      else
        update jeux.partie set jeu = 'lobby', manche_id = null where id = 1;
        perform jeux.aller('accueil');
    end case;

  elsif p_action = 'gq.podium' then
    if pa.jeu = 'quiz' then
      update jeux.partie set gq_finie = true, manche_id = null where id = 1;
      perform jeux.aller('podium');
    end if;
  elsif p_action = 'gq.nombre' then
    update jeux.partie set gq_nombre = least(100, greatest(3, (p ->> 'nombre')::int)) where id = 1;
  elsif p_action = 'gq.actif' then update jeux.quiz_questions set actif = (p ->> 'actif')::boolean where id = p ->> 'id';
  elsif p_action = 'gq.toutes' then update jeux.quiz_questions set actif = (p ->> 'actif')::boolean where true;
  elsif p_action = 'gq.rejouer' then update jeux.quiz_questions set jouee = false where true;
  elsif p_action = 'gq.supprimer' then delete from jeux.quiz_questions where id = p ->> 'id';
  elsif p_action = 'gq.ordre' then
    update jeux.quiz_questions q set ordre = x.n from jsonb_array_elements_text(p -> 'ids') with ordinality x(id, n) where q.id = x.id;
  elsif p_action = 'gq.sauver' then
    k := p ->> 'type';
    if k is null or k not in ('choix','vraifaux','curseur') then return jeux.erreur('Format inconnu.'); end if;
    if length(trim(coalesce(p ->> 'texte', ''))) not between 4 and 140 then return jeux.erreur('Une question de 4 à 140 caractères.'); end if;
    if k = 'curseur' then
      if (p ->> 'mini')::int is null or (p ->> 'maxi')::int is null or (p ->> 'bonne')::int is null
        or (p ->> 'maxi')::int - (p ->> 'mini')::int < 4 or (p ->> 'maxi')::int > 100000 or (p ->> 'mini')::int < -100000
        or (p ->> 'bonne')::int not between (p ->> 'mini')::int and (p ->> 'maxi')::int
      then return jeux.erreur('La réponse doit être entre le minimum et le maximum.'); end if;
    else
      o := case when k = 'vraifaux' then array['Vrai','Faux'] else array(select trim(x) from jsonb_array_elements_text(p -> 'options') x) end;
      if exists (select 1 from unnest(o) x where length(x) not between 1 and 40) then return jeux.erreur('Chaque réponse : de 1 à 40 caractères.'); end if;
      if cardinality(o) not between 2 and 4 or (p ->> 'bonne')::int is null or (p ->> 'bonne')::int not between 0 and cardinality(o) - 1 then return jeux.erreur('Choisis la bonne réponse.'); end if;
    end if;
    insert into jeux.quiz_questions (id, type, texte, options, bonne, mini, maxi, unite, double, ordre)
      values (coalesce(p ->> 'id', 'P' || substr(gen_random_uuid()::text, 1, 8)), k, trim(p ->> 'texte'), o, (p ->> 'bonne')::int,
        case when k = 'curseur' then (p ->> 'mini')::int end, case when k = 'curseur' then (p ->> 'maxi')::int end,
        case when k = 'curseur' then nullif(left(trim(p ->> 'unite'), 12), '') end, coalesce((p ->> 'double')::boolean, false),
        (select coalesce(min(ordre), 1) - 1 from jeux.quiz_questions))
      on conflict (id) do update set type = excluded.type, texte = excluded.texte, options = excluded.options, bonne = excluded.bonne,
        mini = excluded.mini, maxi = excluded.maxi, unite = excluded.unite, double = excluded.double;

  elsif p_action = 'ordre_jeux' then
    if (select array_agg(x order by x) from jsonb_array_elements_text(p -> 'ordre') x) is distinct from array['croustille','killer','mimes','quiz','secrets'] then
      return jeux.erreur('Ordre invalide.'); end if;
    update jeux.partie set ordre_jeux = array(select jsonb_array_elements_text(p -> 'ordre')) where id = 1;

  else
    if p_action = 'reset' and p ->> 'confirmation' = 'EFFACER' then
      delete from jeux.quiz_scores where true;
      update jeux.quiz_questions set jouee = false where true;
      update jeux.partie set gq_session = 1, gq_finie = false where id = 1;
    end if;
    return jeux.admin_base(p_action, p);
  end if;

  perform jeux.signaler();
  return jsonb_build_object('ok', true);
end $$;

---------------------------------------------------------------- questions

insert into jeux.quiz_questions (id, type, texte, options, bonne, mini, maxi, unite, double, ordre) values
  ('K01', 'choix', 'De quelle couleur est le nez de Rodolphe, le renne ?', array['Rouge','Bleu','Vert','Jaune'], 0, null, null, null, false, 1),
  ('K02', 'choix', 'Qui chante « Petit Papa Noël » en 1946 ?', array['Tino Rossi','Charles Trenet','Édith Piaf','Luis Mariano'], 0, null, null, null, false, 2),
  ('K03', 'vraifaux', 'En Australie, Noël tombe en plein été.', array['Vrai','Faux'], 0, null, null, null, false, 3),
  ('K04', 'choix', 'Dans « Maman, j''ai raté l''avion », où part la famille ?', array['Paris','Londres','Rome','Madrid'], 0, null, null, null, false, 4),
  ('K05', 'curseur', 'Combien de jours séparent Noël de la Saint-Valentin ?', null, 51, 20, 100, 'jours', false, 5),
  ('K06', 'choix', 'Quel fruit trouvait-on autrefois au pied du sapin ?', array['Une orange','Une banane','Un ananas','Une pastèque'], 0, null, null, null, false, 6),
  ('K07', 'choix', 'Qui chante « All I Want for Christmas Is You » ?', array['Mariah Carey','Céline Dion','Madonna','Whitney Houston'], 0, null, null, null, false, 7),
  ('K08', 'vraifaux', 'Le Père Noël a été inventé par Coca-Cola.', array['Vrai','Faux'], 1, null, null, null, false, 8),
  ('K09', 'choix', 'Combien de desserts compte le Noël provençal ?', array['13','7','10','24'], 0, null, null, null, false, 9),
  ('K10', 'curseur', 'En quelle année sort « Last Christmas », de Wham! ?', null, 1984, 1960, 2010, null, true, 10),
  ('K11', 'choix', 'Quelle ville se surnomme « Capitale de Noël » ?', array['Strasbourg','Lille','Lyon','Colmar'], 0, null, null, null, false, 11),
  ('K12', 'choix', '« Boule de neige et jour de l''an et bonne année... »', array['grand-mère','grand-père','les enfants','tout le monde'], 0, null, null, null, false, 12),
  ('K13', 'vraifaux', 'Les rennes femelles portent aussi des bois.', array['Vrai','Faux'], 0, null, null, null, false, 13),
  ('K14', 'choix', 'Qui joue Sissi au cinéma ?', array['Romy Schneider','Brigitte Bardot','Grace Kelly','Sophia Loren'], 0, null, null, null, false, 14),
  ('K15', 'curseur', 'Combien mesure la tour Eiffel ?', null, 330, 100, 600, 'mètres', false, 15),
  ('K16', 'choix', 'Quel personnage vert veut voler Noël ?', array['Le Grinch','Shrek','Hulk','Yoda'], 0, null, null, null, false, 16),
  ('K17', 'choix', 'Quel saint fête-t-on le 6 décembre ?', array['Saint Nicolas','Saint Sylvestre','Saint Étienne','Saint Martin'], 0, null, null, null, false, 17),
  ('K18', 'vraifaux', 'Au Japon, on mange souvent du poulet frit à Noël.', array['Vrai','Faux'], 0, null, null, null, false, 18),
  ('K19', 'choix', 'Quelle ville abrite le secrétariat du Père Noël ?', array['Libourne','Limoges','Annecy','Dunkerque'], 0, null, null, null, false, 19),
  ('K20', 'choix', 'Où se passe « Le père Noël est une ordure » ?', array['À SOS Détresse Amitié','Dans un hôtel','Dans un grand magasin','Au commissariat'], 0, null, null, null, true, 20),
  ('K21', 'choix', 'Qui a composé « Casse-Noisette » ?', array['Tchaïkovski','Mozart','Chopin','Vivaldi'], 0, null, null, null, false, 21),
  ('K22', 'vraifaux', 'La bûche de Noël était d''abord un vrai morceau de bois.', array['Vrai','Faux'], 0, null, null, null, false, 22),
  ('K23', 'curseur', 'En quelle année sort « Maman, j''ai raté l''avion » ?', null, 1990, 1970, 2010, null, false, 23),
  ('K24', 'choix', 'Sous quelle plante s''embrasse-t-on au Nouvel An ?', array['Le gui','Le houx','Le lierre','Le sapin'], 0, null, null, null, false, 24),
  ('K25', 'choix', 'Comment s''appelle le bonhomme de neige de « La Reine des neiges » ?', array['Olaf','Sven','Kristoff','Hans'], 0, null, null, null, false, 25),
  ('K26', 'choix', 'Combien de raisins les Espagnols mangent-ils à minuit le 31 ?', array['12','7','24','31'], 0, null, null, null, false, 26),
  ('K27', 'vraifaux', 'Au Japon, le 25 décembre est un jour férié.', array['Vrai','Faux'], 1, null, null, null, false, 27),
  ('K28', 'choix', 'Qui a écrit l''histoire de Scrooge, « Un chant de Noël » ?', array['Charles Dickens','Victor Hugo','Jules Verne','Molière'], 0, null, null, null, false, 28),
  ('K29', 'choix', '« Mon beau sapin, roi des forêts, que j''aime ta... »', array['verdure','parure','ramure','nature'], 0, null, null, null, false, 29),
  ('K30', 'choix', 'Quel pays offre chaque année un sapin géant à Londres ?', array['La Norvège','Le Canada','La Russie','La Suisse'], 0, null, null, null, true, 30);

---------------------------------------------------------------- droits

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
