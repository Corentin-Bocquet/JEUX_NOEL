-- La télé pilote la soirée : nouvelle soirée sans perdre les secrets, verdict des mimes, règles des mimes,
-- un secret préparé à l'avance ne sort que si son auteur est vraiment là, et on vote parmi tous les joueurs.

-- Les exemples servent à essayer : dès qu'un vrai secret existe, ils ne sortent plus.
create function jeux.secrets_jouables() returns setof jeux.secrets language sql stable set search_path = '' as $$
  select s.* from jeux.secrets s where s.actif and not s.joue
    and (s.auteur is null or exists (select 1 from jeux.presents() j where j.id = s.auteur))
    and not (s.exemple and exists (select 1 from jeux.secrets v where v.actif and not v.exemple))
$$;

create or replace function jeux.quiz_question() returns void language plpgsql set search_path = '' as $$
declare s jeux.secrets; a uuid; o uuid[]; m bigint; se int;
begin
  select * into s from jeux.secrets_jouables() x order by x.exemple, x.ordre, x.id limit 1;
  if s.id is null or (select count(*) from jeux.presents()) < 2 then
    update jeux.partie set quiz_finie = true, manche_id = null where id = 1;
    perform jeux.aller('podium');
    return;
  end if;
  -- Un exemple n'a pas d'auteur : on en tire un au hasard pour pouvoir tester.
  a := coalesce(s.auteur, (select id from jeux.presents() order by random() limit 1));
  select array_agg(id order by cle) into o from jeux.presents();
  select quiz_session into se from jeux.partie;
  update jeux.secrets set joue = true where id = s.id;
  insert into jeux.manches (jeu, session, secret_id, question, auteur, options)
    values ('secrets', se, s.id, jsonb_build_object('texte', s.texte), a, o) returning id into m;
  update jeux.partie set jeu = 'secrets', manche_id = m where id = 1;
  perform jeux.aller('secret', 5);
end $$;

-- L'état, plus deux choses : le bon compte de secrets, et les missions contestées pour la télé de l'hôte.
alter function public.jn_etat(text) rename to etat_quiz;
alter function public.etat_quiz(text) set schema jeux;
create function public.jn_etat(p_vue text default 'play') returns jsonb
language plpgsql security definer set search_path = '' as $$
declare r jsonb;
begin
  r := jeux.etat_quiz(p_vue);
  if not (r ->> 'ok')::boolean then return r; end if;
  if jsonb_typeof(r -> 'secrets') = 'object' then
    r := jsonb_set(r, '{secrets,restants}', to_jsonb((select count(*) from jeux.secrets_jouables())));
  end if;
  -- Rien d'autre que les litiges : l'écran est vu de tous, et une mission contestée se discute déjà à voix haute.
  if p_vue = 'tv' and (r ->> 'est_admin')::boolean then
    r := jsonb_set(r, '{admin}', jsonb_build_object('demandes', (
      select coalesce(jsonb_agg(jsonb_build_object('id', id, 'chasseur', chasseur, 'cible', cible, 'mission', mission, 'statut', statut) order by id), '[]')
      from jeux.killer_demandes where killer_id = jeux.killer_courant() and statut = 'contestee')));
  end if;
  return r;
end $$;

alter function public.jn_admin(text, jsonb) rename to admin_quiz;
alter function public.admin_quiz(text, jsonb) set schema jeux;
create function public.jn_admin(p_action text, p jsonb default '{}') returns jsonb
language plpgsql security definer set search_path = '' as $$
declare pa jeux.partie; r jsonb; t text; i uuid;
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
