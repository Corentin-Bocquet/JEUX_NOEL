-- Les gages choisis par l'hôte remplacent les premiers. Trois se dansent, avec leur musique.
-- L'hôte peut en tirer un autre : dix pompes ne conviennent pas à tous les âges.

alter table jeux.peines add column musique text;
delete from jeux.peines;
insert into jeux.peines (id, texte, musique) values
  (1, 'Faire 10 pompes', null),
  (2, 'Faire un compliment à ses deux voisins de table', null),
  (3, 'Chanter le refrain de « Vive le vent »', null),
  (4, 'Imiter l''âne de la crèche : « hi-han, hi-han »', null),
  (5, 'Dire « ho ho ho » à chaque prise de parole pendant 5 minutes', null),
  (6, 'Faire la bise à tout le monde en souhaitant un joyeux Noël, le meilleur et plein d''amour', null),
  (7, 'Danser la Macarena', 'macarena'),
  (8, 'Danser « YMCA » en faisant les lettres avec les bras', 'ymca'),
  (9, 'Danser la danse des canards', 'canards');

-- Un gage pas encore vu dans ce procès, en commençant par les moins sortis de la soirée.
create function jeux.peine_tirer(m jeux.manches) returns jsonb language sql volatile set search_path = '' as $$
  with vues as (select coalesce(m.resultat -> 'vues', '[]'::jsonb) v),
  choix as (
    select pe.*, vues.v from jeux.peines pe, vues
    order by vues.v @> to_jsonb(pe.id), pe.texte is not distinct from m.resultat ->> 'peine',
      (select count(*) from jeux.manches x where x.resultat ->> 'peine' = pe.texte), random() limit 1)
  select jsonb_build_object('peine', texte, 'musique', musique, 'vues', case when v @> to_jsonb(id) then jsonb_build_array(id) else v || to_jsonb(id) end) from choix
$$;

create or replace function jeux.jury_clore() returns void language plpgsql set search_path = '' as $$
declare m jeux.manches; c int; g int;
begin
  select ma.* into m from jeux.manches ma join jeux.partie p on p.manche_id = ma.id;
  select count(*) filter (where choix = 'coupable'), count(*) filter (where choix = 'gracie') into c, g from jeux.jugements where manche_id = m.id;
  -- Égalité : le doute profite à l'accusé.
  update jeux.manches set resultat = jsonb_build_object('coupable', c > g, 'contre', c, 'pour', g, 'peine', null)
    || case when c > g then jeux.peine_tirer(m) else '{}'::jsonb end where id = m.id;
  perform jeux.aller('verdict');
end $$;

alter function public.jn_admin(text, jsonb) rename to admin_tribunal;
alter function public.admin_tribunal(text, jsonb) set schema jeux;
create function public.jn_admin(p_action text, p jsonb default '{}') returns jsonb
language plpgsql security definer set search_path = '' as $$
declare pa jeux.partie; m jeux.manches;
begin
  if p_action <> 'peine.autre' then return jeux.admin_tribunal(p_action, p); end if;
  if not jeux.est_admin() then return jeux.erreur('Accès refusé.'); end if;
  pa := jeux.verrouiller();
  if p ? 'etape' and p ->> 'etape' is distinct from jeux.etape() then
    return jsonb_build_object('ok', true, 'ignore', true);
  end if;
  select * into m from jeux.manches where id = pa.manche_id;
  if pa.jeu <> 'secrets' or pa.phase <> 'verdict' or not coalesce((m.resultat ->> 'coupable')::boolean, false) then return jeux.erreur('Pas maintenant.'); end if;
  update jeux.manches set resultat = m.resultat || jeux.peine_tirer(m) where id = m.id;
  perform jeux.signaler();
  return jsonb_build_object('ok', true);
end $$;

-- L'ordre de la soirée : quiz, secrets, mimes, puis Ça croustille (les « Tu préfères » d'abord). Le Killer court en parallèle.
alter table jeux.partie alter column ordre_jeux set default array['quiz','secrets','mimes','croustille','killer'];
update jeux.partie set ordre_jeux = array['quiz','secrets','mimes','croustille','killer'];
update jeux.questions q set ordre = x.n from (select id, row_number() over (order by type = 'capable', ordre, id) n from jeux.questions) x where x.id = q.id;

revoke all on function public.jn_admin(text, jsonb) from public, anon;
grant execute on function public.jn_admin(text, jsonb) to authenticated;
do $$
declare f regprocedure;
begin
  for f in select p.oid::regprocedure from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'jeux' loop
    execute format('revoke all on function %s from public, anon, authenticated', f);
  end loop;
end $$;

notify pgrst, 'reload schema';
