-- Le trophée de la soirée : les points de tous les quiz réunis. Et deux secondes de plus pour lire un secret, le temps que l'enveloppe s'ouvre.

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
  perform jeux.aller('secret', 7);
end $$;

alter function public.jn_etat(text) rename to etat_missions;
alter function public.etat_missions(text) set schema jeux;
create function public.jn_etat(p_vue text default 'play') returns jsonb
language plpgsql security definer set search_path = '' as $$
declare r jsonb;
begin
  r := jeux.etat_missions(p_vue);
  if not (r ->> 'ok')::boolean then return r; end if;
  if p_vue = 'tv' and r ->> 'jeu' = 'lobby' then
    r := r || jsonb_build_object('soiree', (
      select coalesce(jsonb_agg(jsonb_build_object('id', x.id, 'total', x.total) order by x.total desc, x.cle), '[]') from (
        select j.id, j.cle, sum(s.total)::int total from jeux.joueurs j join (
          select joueur_id, total from jeux.scores union all select joueur_id, total from jeux.quiz_scores) s on s.joueur_id = j.id
        where not j.retire group by j.id, j.cle having sum(s.total) > 0) x));
  end if;
  return r;
end $$;

alter function public.jn_admin(text, jsonb) rename to admin_missions;
alter function public.admin_missions(text, jsonb) set schema jeux;
create function public.jn_admin(p_action text, p jsonb default '{}') returns jsonb
language plpgsql security definer set search_path = '' as $$
declare pa jeux.partie;
begin
  if not jeux.est_admin() then return jeux.erreur('Accès refusé.'); end if;
  if p_action <> 'sacre' then return jeux.admin_missions(p_action, p); end if;
  pa := jeux.verrouiller();
  if p ? 'etape' and p ->> 'etape' is distinct from jeux.etape() then return jsonb_build_object('ok', true, 'ignore', true); end if;
  if pa.jeu <> 'lobby' then return jeux.erreur('Termine d''abord le jeu en cours.'); end if;
  if not exists (select 1 from jeux.scores where total > 0) and not exists (select 1 from jeux.quiz_scores where total > 0) then return jeux.erreur('Personne n''a encore de points.'); end if;
  perform jeux.aller('sacre');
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

notify pgrst, 'reload schema';
