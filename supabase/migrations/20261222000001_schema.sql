-- Les jeux de Noël : schéma.
-- Principe de sécurité : toutes les tables vivent dans le schéma privé "jeux",
-- jamais exposé par l'API, avec RLS activé et AUCUNE policy. Le navigateur ne
-- peut donc rien lire ni écrire directement. Tout passe par les fonctions
-- public.jn_* qui filtrent la réponse selon la personne qui appelle.

create extension if not exists pgcrypto with schema extensions;

create schema if not exists jeux;
revoke all on schema jeux from public, anon, authenticated;

create table jeux.partie (
  id int primary key default 1 check (id = 1),
  jeu text not null default 'lobby',
  phase text not null default 'accueil',
  manche_id bigint,
  debut timestamptz,
  fin timestamptz,
  ordre_jeux text[] not null default array['croustille','secrets','killer','mimes'],
  quiz_session int not null default 1,
  quiz_finie boolean not null default false,
  duree_vote int not null default 30,
  duree_defense int not null default 30,
  duree_reponse int not null default 20,
  duree_mime int not null default 45,
  code_admin text
);
insert into jeux.partie (id) values (1);

create table jeux.joueurs (
  id uuid primary key default gen_random_uuid(),
  prenom text not null,
  cle text not null,
  avatar jsonb not null default '{}',
  code_hash text,
  rejoint boolean not null default false,
  absent boolean not null default false,
  retire boolean not null default false,
  vu_le timestamptz,
  cree_le timestamptz not null default now()
);
create unique index joueurs_cle on jeux.joueurs (cle) where not retire;

-- Un profil peut être ouvert sur plusieurs appareils.
create table jeux.sessions (
  uid uuid primary key,
  joueur_id uuid not null references jeux.joueurs on delete cascade
);
create index sessions_joueur on jeux.sessions (joueur_id);

create table jeux.admins (uid uuid primary key);

create table jeux.essais (cle text not null, le timestamptz not null default now());
create index essais_cle on jeux.essais (cle, le);

create table jeux.questions (
  id text primary key,
  type text not null check (type in ('prefere','capable')),
  texte text not null,
  option_a text,
  option_b text,
  actif boolean not null default true,
  jouee boolean not null default false,
  ordre int not null default 0
);

create table jeux.secrets (
  id uuid primary key default gen_random_uuid(),
  texte text not null,
  auteur uuid references jeux.joueurs on delete cascade,
  exemple boolean not null default false,
  envoye boolean not null default false,
  actif boolean not null default true,
  joue boolean not null default false,
  ordre int not null default 0
);

create table jeux.manches (
  id bigint generated always as identity primary key,
  jeu text not null,
  session int,
  question_id text references jeux.questions on delete set null,
  question jsonb,
  secret_id uuid references jeux.secrets on delete set null,
  auteur uuid references jeux.joueurs on delete set null,
  options uuid[],
  ouvert timestamptz,
  resultat jsonb,
  cree_le timestamptz not null default now()
);

create table jeux.votes (
  manche_id bigint not null references jeux.manches on delete cascade,
  votant uuid not null references jeux.joueurs on delete cascade,
  choix text not null,
  le timestamptz not null default now(),
  primary key (manche_id, votant)
);

create table jeux.defenses (
  manche_id bigint not null references jeux.manches on delete cascade,
  joueur_id uuid not null references jeux.joueurs on delete cascade,
  position int not null,
  statut text not null default 'attente' check (statut in ('attente','en_cours','fait')),
  primary key (manche_id, joueur_id)
);

create table jeux.mots (
  id bigint generated always as identity primary key,
  manche_id bigint not null references jeux.manches on delete cascade,
  mot text not null
);

create table jeux.reponses (
  manche_id bigint not null references jeux.manches on delete cascade,
  joueur_id uuid not null references jeux.joueurs on delete cascade,
  choix uuid not null,
  ms int not null,
  juste boolean not null,
  points int not null,
  primary key (manche_id, joueur_id)
);

create table jeux.scores (
  session int not null,
  joueur_id uuid not null references jeux.joueurs on delete cascade,
  total int not null default 0,
  gain int not null default 0,
  serie int not null default 0,
  primary key (session, joueur_id)
);

create table jeux.missions (id int primary key, texte text not null);

create table jeux.killer (
  id bigint generated always as identity primary key,
  statut text not null default 'en_cours' check (statut in ('en_cours','fini')),
  gagnant uuid references jeux.joueurs on delete set null,
  lance_le timestamptz not null default now(),
  fini_le timestamptz
);

create table jeux.killer_cartes (
  killer_id bigint not null references jeux.killer on delete cascade,
  joueur_id uuid not null references jeux.joueurs on delete cascade,
  cible uuid not null,
  mission text not null,
  cible_initiale uuid not null,
  mission_initiale text not null,
  position int not null,
  vivant boolean not null default true,
  primary key (killer_id, joueur_id)
);

create table jeux.killer_demandes (
  id bigint generated always as identity primary key,
  killer_id bigint not null references jeux.killer on delete cascade,
  chasseur uuid not null,
  cible uuid not null,
  mission text not null,
  statut text not null default 'attente' check (statut in ('attente','contestee','acceptee','refusee','annulee')),
  le timestamptz not null default now()
);

create table jeux.killer_evenements (
  id bigint generated always as identity primary key,
  killer_id bigint not null references jeux.killer on delete cascade,
  type text not null check (type in ('elimine','retire','victoire')),
  joueur_id uuid not null,
  chasseur uuid,
  mission text,
  restants int not null,
  le timestamptz not null default now()
);

create table jeux.mimes (id int primary key, texte text not null);

create table jeux.mimes_equipes (
  joueur_id uuid primary key references jeux.joueurs on delete cascade,
  equipe int not null check (equipe in (1, 2))
);

create table jeux.mimes_tours (
  id bigint generated always as identity primary key,
  mimeur uuid not null references jeux.joueurs on delete cascade,
  equipe int not null,
  mime_id int not null references jeux.mimes,
  trouve boolean
);

-- Le seul objet lisible depuis un navigateur : un compteur, sans aucun contenu.
-- Il prévient les écrans qu'il faut redemander l'état.
create table public.jn_pulse (
  id int primary key default 1 check (id = 1),
  v bigint not null default 0
);
insert into public.jn_pulse (id) values (1);
revoke all on public.jn_pulse from public, anon, authenticated;
grant select on public.jn_pulse to authenticated;
alter table public.jn_pulse enable row level security;
create policy "compteur lisible" on public.jn_pulse for select to authenticated using (true);
alter publication supabase_realtime add table public.jn_pulse;

do $$
declare t text;
begin
  for t in select tablename from pg_tables where schemaname = 'jeux' loop
    execute format('alter table jeux.%I enable row level security', t);
    execute format('revoke all on jeux.%I from public, anon, authenticated', t);
  end loop;
end $$;
