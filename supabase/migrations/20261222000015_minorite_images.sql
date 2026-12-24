-- « Tu préfères » : une seule personne, tirée au sort parmi les minoritaires, passe à la barre.
-- Chaque secret peut avoir son image, gardée en base (jamais dans le dépôt) et montrée seulement pendant sa manche.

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
      -- Égalité : tout le monde est sur la roue. Quelqu'un qui n'est pas encore passé ce soir a la priorité.
      insert into jeux.defenses (manche_id, joueur_id, position)
        select m.id, v.votant, 1 from jeux.votes v join jeux.joueurs j on j.id = v.votant
        where v.manche_id = m.id and not j.retire and (na = nb or v.choix = case when na < nb then 'A' else 'B' end)
        order by j.absent, (select count(*) from jeux.defenses d where d.joueur_id = v.votant), random() limit 1;
    end if;
  else
    r := jsonb_build_object('camps', (select coalesce(jsonb_agg(jsonb_build_object('cle', choix, 'n', c,
        'pct', round(100.0 * c / n), 'votants', v) order by c desc, choix), '[]')
      from (select choix, count(*) c, jsonb_agg(votant order by le) v from jeux.votes where manche_id = m.id group by choix) x));
  end if;

  update jeux.manches set resultat = r || jsonb_build_object('total', n, 'unanime', n > 0 and camps = 1) where id = m.id;
  perform jeux.aller('revelation');
end $$;

create table jeux.secret_images (
  secret_id uuid primary key references jeux.secrets on delete cascade,
  image text not null check (length(image) <= 900000 and image ~ '^data:image/(png|jpeg|webp|svg\+xml);base64,')
);
alter table jeux.secret_images enable row level security;
revoke all on jeux.secret_images from public, anon, authenticated;

-- L'image du secret en cours, et de lui seul.
create function public.jn_image(p_manche bigint) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare i text;
begin
  select x.image into i from jeux.partie p join jeux.manches m on m.id = p.manche_id join jeux.secret_images x on x.secret_id = m.secret_id
    where p.jeu = 'secrets' and m.id = p_manche;
  return jsonb_build_object('ok', true, 'image', i);
end $$;

alter function public.jn_etat(text) rename to etat_tribunal;
alter function public.etat_tribunal(text) set schema jeux;
create function public.jn_etat(p_vue text default 'play') returns jsonb
language plpgsql security definer set search_path = '' as $$
declare r jsonb;
begin
  r := jeux.etat_tribunal(p_vue);
  if not (r ->> 'ok')::boolean then return r; end if;
  if p_vue = 'tv' and jsonb_typeof(r -> 'secrets') = 'object' then
    r := jsonb_set(r, '{secrets,image}', to_jsonb(exists (select 1 from jeux.manches m join jeux.secret_images x on x.secret_id = m.secret_id where m.id = (r -> 'secrets' ->> 'manche')::bigint)));
  end if;
  if p_vue = 'admin' and (r ->> 'est_admin')::boolean and jsonb_typeof(r -> 'admin') = 'object' then
    r := jsonb_set(r, '{admin,images}', (select coalesce(jsonb_agg(secret_id), '[]') from jeux.secret_images));
  end if;
  return r;
end $$;

alter function public.jn_admin(text, jsonb) rename to admin_gages;
alter function public.admin_gages(text, jsonb) set schema jeux;
create function public.jn_admin(p_action text, p jsonb default '{}') returns jsonb
language plpgsql security definer set search_path = '' as $$
declare pa jeux.partie; r jsonb; i uuid; img text;
begin
  if not jeux.est_admin() then return jeux.erreur('Accès refusé.'); end if;

  if p_action = 'secret.image' then
    return jsonb_build_object('ok', true, 'image', (select image from jeux.secret_images where secret_id = (p ->> 'id')::uuid));
  end if;

  if p_action = 'secret.sauver' and p ? 'image' then
    img := p ->> 'image';
    if img is not null and (length(img) > 900000 or img !~ '^data:image/(png|jpeg|webp|svg\+xml);base64,') then return jeux.erreur('Image illisible ou trop lourde.'); end if;
    r := jeux.admin_gages(p_action, p - 'image');
    if not (r ->> 'ok')::boolean then return r; end if;
    i := coalesce((p ->> 'id')::uuid, (select id from jeux.secrets where texte = trim(p ->> 'texte') order by ordre desc limit 1));
    if img is null then delete from jeux.secret_images where secret_id = i;
    elsif i is not null then insert into jeux.secret_images values (i, img) on conflict (secret_id) do update set image = excluded.image;
    end if;
    perform jeux.signaler();
    return r;
  end if;

  -- La roue des minoritaires : le temps qu'elle tourne, puis qu'on découvre le visage.
  if p_action = 'suite' then
    pa := jeux.verrouiller();
    if pa.jeu = 'croustille' and pa.phase = 'revelation' and exists (select 1 from jeux.defenses where manche_id = pa.manche_id) then
      if p ? 'etape' and p ->> 'etape' is distinct from jeux.etape() then return jsonb_build_object('ok', true, 'ignore', true); end if;
      perform jeux.aller('liste', 9);
      perform jeux.signaler();
      return jsonb_build_object('ok', true);
    end if;
  end if;
  return jeux.admin_gages(p_action, p);
end $$;

do $$
declare f regprocedure;
begin
  for f in select p.oid::regprocedure from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.proname in ('jn_etat','jn_admin','jn_image') loop
    execute format('revoke all on function %s from public, anon', f);
    execute format('grant execute on function %s to authenticated', f);
  end loop;
  for f in select p.oid::regprocedure from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'jeux' loop
    execute format('revoke all on function %s from public, anon, authenticated', f);
  end loop;
end $$;

notify pgrst, 'reload schema';
