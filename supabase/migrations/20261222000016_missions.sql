-- L'hôte voit, modifie, ajoute, coupe et supprime les missions du Killer, partie lancée ou non.
-- Le Killer se lance dès 2 joueurs : assez pour l'essayer.

alter table jeux.missions add column actif boolean not null default true;

create or replace function jeux.killer_lancer() returns jsonb language plpgsql set search_path = '' as $$
declare k bigint; ids uuid[]; mi text[]; n int; i int;
begin
  if exists (select 1 from jeux.killer where id = jeux.killer_courant() and statut = 'en_cours') then
    return jeux.erreur('Le Killer tourne déjà.');
  end if;
  select array_agg(id order by random()) into ids from jeux.presents();
  n := coalesce(array_length(ids, 1), 0);
  if n < 2 then return jeux.erreur('Il faut au moins 2 joueurs.'); end if;
  select array_agg(texte order by random()) into mi from jeux.missions where actif;
  if mi is null then return jeux.erreur('Aucune mission active.'); end if;
  insert into jeux.killer default values returning id into k;
  for i in 1..n loop
    insert into jeux.killer_cartes (killer_id, joueur_id, cible, mission, cible_initiale, mission_initiale, position)
      values (k, ids[i], ids[i % n + 1], mi[(i - 1) % array_length(mi, 1) + 1],
              ids[i % n + 1], mi[(i - 1) % array_length(mi, 1) + 1], i);
  end loop;
  return jsonb_build_object('ok', true);
end $$;

alter function public.jn_etat(text) rename to etat_images;
alter function public.etat_images(text) set schema jeux;
create function public.jn_etat(p_vue text default 'play') returns jsonb
language plpgsql security definer set search_path = '' as $$
declare r jsonb;
begin
  r := jeux.etat_images(p_vue);
  if p_vue = 'admin' and jsonb_typeof(r -> 'admin') = 'object' then
    r := jsonb_set(r, '{admin,missions}', (select coalesce(jsonb_agg(jsonb_build_object('id', id, 'texte', texte, 'actif', actif) order by id), '[]') from jeux.missions));
  end if;
  return r;
end $$;

alter function public.jn_admin(text, jsonb) rename to admin_images;
alter function public.admin_images(text, jsonb) set schema jeux;
create function public.jn_admin(p_action text, p jsonb default '{}') returns jsonb
language plpgsql security definer set search_path = '' as $$
declare t text;
begin
  if p_action not like 'mission.%' then return jeux.admin_images(p_action, p); end if;
  if not jeux.est_admin() then return jeux.erreur('Accès refusé.'); end if;
  perform jeux.verrouiller();
  if p_action = 'mission.sauver' then
    t := trim(coalesce(p ->> 'texte', ''));
    if length(t) < 3 or length(t) > 160 then return jeux.erreur('Entre 3 et 160 caractères.'); end if;
    if p ->> 'id' is null then insert into jeux.missions (id, texte) select coalesce(max(id), 0) + 1, t from jeux.missions;
    else update jeux.missions set texte = t where id = (p ->> 'id')::int; end if;
  elsif p_action = 'mission.actif' then update jeux.missions set actif = (p ->> 'actif')::boolean where id = (p ->> 'id')::int;
  elsif p_action = 'mission.supprimer' then delete from jeux.missions where id = (p ->> 'id')::int;
  else return jeux.erreur('Action inconnue.');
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

notify pgrst, 'reload schema';
