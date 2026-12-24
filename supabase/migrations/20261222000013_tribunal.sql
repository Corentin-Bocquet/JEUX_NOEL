-- Le tribunal des secrets : après la révélation, l'auteur passe à la barre (durée au choix de l'hôte),
-- chacun a droit à une objection, puis le jury vote. Aucun point en jeu. L'hôte peut toujours passer.

alter table jeux.partie add column duree_barre int not null default 60;

create table jeux.jugements (
  manche_id bigint not null references jeux.manches on delete cascade,
  joueur_id uuid not null references jeux.joueurs on delete cascade,
  choix text not null check (choix in ('objection','coupable','gracie')),
  le timestamptz not null default clock_timestamp()
);
create unique index jugements_objection on jeux.jugements (manche_id, joueur_id) where choix = 'objection';
create unique index jugements_vote on jeux.jugements (manche_id, joueur_id) where choix <> 'objection';

create table jeux.peines (id int primary key, texte text not null);
insert into jeux.peines values
  (1, 'Servir à boire à toute la table'),
  (2, 'Porter un toast en l''honneur du jury'),
  (3, 'Faire un compliment à ses deux voisins de table'),
  (4, 'Chanter le refrain de « Vive le vent »'),
  (5, 'Avouer un deuxième secret, plus petit'),
  (6, 'Parler avec un accent pendant 5 minutes'),
  (7, 'Imiter le Père Noël coincé dans la cheminée'),
  (8, 'Dire « ho ho ho » avant chaque phrase pendant 5 minutes'),
  (9, 'Débarrasser la table après le prochain plat'),
  (10, 'Offrir un chocolat à la personne de son choix');
alter table jeux.jugements enable row level security;
alter table jeux.peines enable row level security;
revoke all on jeux.jugements, jeux.peines from public, anon, authenticated;

-- L'auteur reste connu tant que dure son procès.
create or replace function jeux.vue_quiz(p jeux.partie) returns jsonb language sql stable set search_path = '' as $$
  select jsonb_build_object(
    'manche', m.id,
    'texte', m.question ->> 'texte',
    'numero', (select count(*) from jeux.manches where jeu = 'secrets' and session = p.quiz_session),
    'restants', (select count(*) from jeux.secrets s left join jeux.joueurs j on j.id = s.auteur where s.actif and not s.joue and (s.auteur is null or not j.retire)),
    'options', case when p.phase <> 'secret' then to_jsonb(m.options) end,
    'repondu', (select coalesce(jsonb_agg(joueur_id), '[]') from jeux.reponses where manche_id = m.id),
    'auteur', case when p.phase in ('resultat','barre','jury','verdict','classement') then m.auteur end,
    'repartition', case when p.phase in ('resultat','classement') then
      (select coalesce(jsonb_object_agg(choix, n), '{}') from (select choix, count(*) n from jeux.reponses where manche_id = m.id group by choix) r) end,
    'classement', case when p.phase in ('resultat','classement','podium') then
      (select coalesce(jsonb_agg(jsonb_build_object('id', s.joueur_id, 'total', s.total, 'gain', s.gain, 'serie', s.serie) order by s.total desc, j.prenom), '[]')
       from jeux.scores s join jeux.joueurs j on j.id = s.joueur_id where s.session = p.quiz_session and not j.retire) end,
    -- Les voix restent anonymes : on sait qui a voté, et le total seulement au verdict.
    'proces', case when p.phase in ('barre','jury','verdict') then jsonb_build_object(
      'objections', (select coalesce(jsonb_agg(g.joueur_id order by g.le), '[]') from jeux.jugements g where g.manche_id = m.id and g.choix = 'objection'),
      'votants', (select coalesce(jsonb_agg(g.joueur_id), '[]') from jeux.jugements g where g.manche_id = m.id and g.choix <> 'objection')) ||
      case when p.phase = 'verdict' then m.resultat else '{}' end end)
  from (select 1) x left join jeux.manches m on m.id = p.manche_id
$$;

create function jeux.jury_clore() returns void language plpgsql set search_path = '' as $$
declare m jeux.manches; c int; g int; t text;
begin
  select ma.* into m from jeux.manches ma join jeux.partie p on p.manche_id = ma.id;
  select count(*) filter (where choix = 'coupable'), count(*) filter (where choix = 'gracie') into c, g from jeux.jugements where manche_id = m.id;
  -- Égalité : le doute profite à l'accusé.
  if c > g then
    select pe.texte into t from jeux.peines pe
      order by (select count(*) from jeux.manches x where x.resultat ->> 'peine' = pe.texte), random() limit 1;
  end if;
  update jeux.manches set resultat = jsonb_build_object('coupable', c > g, 'contre', c, 'pour', g, 'peine', t) where id = m.id;
  perform jeux.aller('verdict');
end $$;

-- Le chrono de la barre est indicatif : à zéro, c'est l'hôte qui appelle le jury.
create or replace function jeux.tic() returns void language plpgsql set search_path = '' as $$
declare p jeux.partie;
begin
  p := jeux.verrouiller();
  if p.fin is null or p.fin + interval '400 milliseconds' > clock_timestamp() then return; end if;
  if p.jeu = 'croustille' and p.phase = 'vote' then perform jeux.croustille_clore();
  elsif p.jeu = 'croustille' and p.phase = 'liste' then perform jeux.croustille_defense_suivante();
  elsif p.jeu = 'secrets' and p.phase = 'secret' then perform jeux.quiz_ouvrir();
  elsif p.jeu = 'secrets' and p.phase = 'reponse' then perform jeux.quiz_clore();
  elsif p.jeu = 'secrets' and p.phase = 'jury' then perform jeux.jury_clore();
  elsif p.jeu = 'quiz' and p.phase = 'depart' then perform jeux.gq_question();
  elsif p.jeu = 'quiz' and p.phase = 'question' then perform jeux.gq_ouvrir();
  elsif p.jeu = 'quiz' and p.phase = 'reponse' then perform jeux.gq_clore();
  elsif p.jeu = 'mimes' and p.phase = 'roue' then perform jeux.aller('pret');
  elsif p.jeu = 'mimes' and p.phase = 'mime' then perform jeux.aller('resultat');
  else return;
  end if;
  perform jeux.signaler();
end $$;

create function public.jn_juger(p_manche bigint, p_choix text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare p jeux.partie; j uuid := jeux.moi(); a uuid;
begin
  if j is null then return jeux.erreur('Profil absent.'); end if;
  p := jeux.verrouiller();
  if p.jeu <> 'secrets' or p.manche_id is distinct from p_manche then return jeux.erreur('Trop tard.'); end if;
  select auteur into a from jeux.manches where id = p_manche;
  if a = j then return jeux.erreur('On ne se juge pas soi-même.'); end if;
  if p_choix = 'objection' and p.phase = 'barre' then
    insert into jeux.jugements (manche_id, joueur_id, choix) values (p_manche, j, p_choix) on conflict do nothing;
  elsif p_choix in ('coupable','gracie') and p.phase = 'jury' and p.fin + interval '400 milliseconds' >= clock_timestamp() then
    insert into jeux.jugements (manche_id, joueur_id, choix) values (p_manche, j, p_choix)
      on conflict (manche_id, joueur_id) where choix <> 'objection' do update set choix = excluded.choix, le = clock_timestamp();
  else return jeux.erreur('Trop tard.'); end if;
  update jeux.joueurs set vu_le = now(), absent = false where id = j;
  if p.phase = 'jury' and not exists (select 1 from jeux.presents() x where x.id is distinct from a and x.vu_le > now() - interval '2 minutes'
      and not exists (select 1 from jeux.jugements g where g.manche_id = p_manche and g.joueur_id = x.id and g.choix <> 'objection')) then
    perform jeux.jury_clore();
  end if;
  perform jeux.signaler();
  return jsonb_build_object('ok', true);
end $$;

alter function public.jn_etat(text) rename to etat_soiree;
alter function public.etat_soiree(text) set schema jeux;
create function public.jn_etat(p_vue text default 'play') returns jsonb
language plpgsql security definer set search_path = '' as $$
declare r jsonb; p jeux.partie;
begin
  r := jeux.etat_soiree(p_vue);
  if not (r ->> 'ok')::boolean then return r; end if;
  select * into p from jeux.partie where id = 1;
  r := jsonb_set(r, '{durees,barre}', to_jsonb(p.duree_barre));
  if r ->> 'jeu' = 'secrets' and jsonb_typeof(r -> 'moi') = 'object' then
    r := jsonb_set(r, '{moi,jugement}', coalesce(to_jsonb((select g.choix from jeux.jugements g
      where g.manche_id = (r -> 'secrets' ->> 'manche')::bigint and g.joueur_id = (r -> 'moi' ->> 'id')::uuid and g.choix <> 'objection')), 'null'));
  end if;
  return r;
end $$;

alter function public.jn_admin(text, jsonb) rename to admin_soiree;
alter function public.admin_soiree(text, jsonb) set schema jeux;
create function public.jn_admin(p_action text, p jsonb default '{}') returns jsonb
language plpgsql security definer set search_path = '' as $$
declare pa jeux.partie; s int;
begin
  if not jeux.est_admin() then return jeux.erreur('Accès refusé.'); end if;
  pa := jeux.verrouiller();
  if p ? 'etape' and p ->> 'etape' is distinct from jeux.etape() then
    return jsonb_build_object('ok', true, 'ignore', true);
  end if;

  if p_action = 'barre.duree' then
    s := (p ->> 'secondes')::int;
    if s is null or s not between 10 and 600 then return jeux.erreur('Entre 10 secondes et 10 minutes.'); end if;
    update jeux.partie set duree_barre = s where id = 1;
  elsif p_action = 'barre.ouvrir' then
    if pa.jeu <> 'secrets' or pa.phase <> 'resultat' then return jeux.erreur('Pas maintenant.'); end if;
    if not exists (select 1 from jeux.presents() x join jeux.manches m on m.auteur = x.id where m.id = pa.manche_id) then return jeux.erreur('L''accusé n''est pas là.'); end if;
    perform jeux.aller('barre', pa.duree_barre);
  elsif p_action = 'barre.passer' then
    if pa.jeu <> 'secrets' or pa.phase not in ('barre','jury','verdict') then return jeux.erreur('Pas maintenant.'); end if;
    perform jeux.aller('classement');
  elsif p_action = 'suite' and pa.jeu = 'secrets' and pa.phase = 'barre' then perform jeux.aller('jury', 20);
  elsif p_action = 'suite' and pa.jeu = 'secrets' and pa.phase = 'jury' then perform jeux.jury_clore();
  elsif p_action = 'suite' and pa.jeu = 'secrets' and pa.phase = 'verdict' then perform jeux.aller('classement');
  else return jeux.admin_soiree(p_action, p);
  end if;

  perform jeux.signaler();
  return jsonb_build_object('ok', true);
end $$;

do $$
declare f regprocedure;
begin
  for f in select p.oid::regprocedure from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.proname in ('jn_etat','jn_admin','jn_juger') loop
    execute format('revoke all on function %s from public, anon', f);
    execute format('grant execute on function %s to authenticated', f);
  end loop;
  for f in select p.oid::regprocedure from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'jeux' loop
    execute format('revoke all on function %s from public, anon, authenticated', f);
  end loop;
end $$;

notify pgrst, 'reload schema';
