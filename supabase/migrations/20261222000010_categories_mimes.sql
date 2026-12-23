-- Mimes : chaque mot a une catégorie, annoncée à tout le monde. Le mot, lui, reste secret.
alter table jeux.mimes add column genre text not null default 'action'
  check (genre in ('action', 'objet', 'animal', 'personnage', 'scene', 'film'));

update jeux.mimes set genre = 'personnage' where id in (2, 8, 19, 31, 33, 35, 37, 40, 42, 47, 57, 58);
update jeux.mimes set genre = 'animal' where id in (7, 21, 27, 45, 49, 50, 52);
update jeux.mimes set genre = 'scene' where id in (12, 18, 23, 26, 28, 29, 36, 38, 44);

create or replace function jeux.vue_mimes(p jeux.partie) returns jsonb language sql stable set search_path = '' as $$
  select jsonb_build_object(
    'tour', t.id, 'mimeur', t.mimeur, 'equipe', t.equipe, 'trouve', t.trouve,
    'genre', case when p.phase in ('pret', 'mime', 'resultat') then (select genre from jeux.mimes where id = t.mime_id) end,
    'mot', case when p.phase = 'resultat' and t.trouve is not null then (select texte from jeux.mimes where id = t.mime_id) end,
    'equipes', (select coalesce(jsonb_agg(jsonb_build_object('id', e.joueur_id, 'equipe', e.equipe) order by j.prenom), '[]')
      from jeux.mimes_equipes e join jeux.joueurs j on j.id = e.joueur_id where not j.retire),
    'scores', jsonb_build_array(
      (select count(*) from jeux.mimes_tours where equipe = 1 and trouve),
      (select count(*) from jeux.mimes_tours where equipe = 2 and trouve)))
  from (select 1) x left join jeux.mimes_tours t on t.id = p.manche_id
$$;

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
    -- D'abord les mimes jamais sortis, puis la catégorie la moins vue : la soirée alterne les genres.
    order by (select count(*) from jeux.mimes_tours t where t.mime_id = m.id),
      (select count(*) from jeux.mimes_tours t join jeux.mimes x on x.id = t.mime_id where x.genre = m.genre), random() limit 1;
  insert into jeux.mimes_tours (mimeur, equipe, mime_id) values (j, e, mi) returning id into t;
  update jeux.partie set manche_id = t where id = 1;
  -- La roue tourne sur la télé, puis la partie avance seule. Une équipe d'une personne n'a rien à tirer au sort.
  if (select count(*) from jeux.mimes_equipes q join jeux.presents() p on p.id = q.joueur_id where q.equipe = e) > 1 then perform jeux.aller('roue', 7);
  else perform jeux.aller('pret'); end if;
  return jsonb_build_object('ok', true);
end $$;
