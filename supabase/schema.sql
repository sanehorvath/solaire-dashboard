-- ============================================================
-- SOLAIRE — Supabase schema (start simple, add RLS later)
-- USAGE :
--   1. Va sur https://supabase.com/dashboard/project/ympdqinyeeaxibkeplbm/sql/new
--   2. Copie-colle TOUT ce fichier
--   3. Click RUN
-- ============================================================

-- Drop si existant (idempotent)
drop table if exists public.mails cascade;
drop table if exists public.mail_accounts cascade;
drop table if exists public.wa_automations cascade;
drop table if exists public.wa_messages cascade;
drop table if exists public.wa_conversations cascade;
drop table if exists public.wa_settings cascade;
drop table if exists public.candidates cascade;
drop table if exists public.objectives cascade;
drop table if exists public.appointments cascade;
drop table if exists public.tasks cascade;
drop table if exists public.invoices cascade;
drop table if exists public.budget_postes cascade;
drop table if exists public.contacts cascade;
drop table if exists public.profiles cascade;

-- =========================================================
-- 1. CONTACTS (clients + fournisseurs unifiés)
-- =========================================================
create table public.contacts (
  id            uuid primary key default gen_random_uuid(),
  kind          text not null check (kind in ('client', 'supplier')),
  societe       text not null,
  prenom        text default '',
  nom           text default '',
  poste         text default '',
  email         text default '',
  tel           text default '',
  pays          text default '',
  langue        text default '',
  statut        text default 'À qualifier',
  priorite      text default 'Normale',
  categorie     text,
  notes         text default '',
  created_at    timestamptz default now(),
  updated_at    timestamptz default now()
);
create index idx_contacts_kind     on public.contacts(kind);
create index idx_contacts_categ    on public.contacts(categorie);
create index idx_contacts_tel      on public.contacts(tel);

-- =========================================================
-- 2. PROFILES (founders & commerciaux)
-- =========================================================
create table public.profiles (
  id            uuid primary key default gen_random_uuid(),
  email         text unique not null,
  name          text not null,
  initials      text not null,
  role          text not null check (role in ('founder', 'commercial')),
  color         text default '#C9A977',
  created_at    timestamptz default now()
);

-- =========================================================
-- 3. BUDGET POSTES
-- =========================================================
create table public.budget_postes (
  id            uuid primary key default gen_random_uuid(),
  tranche       text not null,
  categorie     text not null,
  label         text not null,
  budget        numeric not null default 0,
  created_at    timestamptz default now()
);

-- =========================================================
-- 4. INVOICES
-- =========================================================
create table public.invoices (
  id            uuid primary key default gen_random_uuid(),
  ref           text not null unique,
  supplier_id   uuid references public.contacts(id) on delete set null,
  poste_id      uuid references public.budget_postes(id) on delete set null,
  fournisseur   text not null,
  poste         text not null,
  montant       numeric not null,
  date          date not null,
  echeance      date not null,
  statut        text default 'en cours' check (statut in ('payée', 'en cours', 'en retard')),
  description   text default '',
  archived      boolean default false,
  file_path     text,
  file_name     text,
  file_size     bigint,
  created_at    timestamptz default now(),
  updated_at    timestamptz default now()
);
create index idx_invoices_statut on public.invoices(statut);

-- =========================================================
-- 5. TASKS
-- =========================================================
create table public.tasks (
  id            uuid primary key default gen_random_uuid(),
  titre         text not null,
  assignee      text,
  statut        text default 'à faire' check (statut in ('à faire', 'en cours', 'complété')),
  priorite      text default 'normale',
  due           date,
  created_at    timestamptz default now()
);

-- =========================================================
-- 6. APPOINTMENTS
-- =========================================================
create table public.appointments (
  id            uuid primary key default gen_random_uuid(),
  titre         text not null,
  date          date not null,
  heure         text not null,
  lieu          text default '',
  assignee      text,
  google_event_id text,
  created_at    timestamptz default now()
);

-- =========================================================
-- 7. OBJECTIVES
-- =========================================================
create table public.objectives (
  id            uuid primary key default gen_random_uuid(),
  label         text not null,
  progress      int default 0 check (progress >= 0 and progress <= 100),
  tranche       text,
  owner         text,
  created_at    timestamptz default now()
);

-- =========================================================
-- 8. CANDIDATES
-- =========================================================
create table public.candidates (
  id            uuid primary key default gen_random_uuid(),
  name          text not null,
  email         text not null,
  whatsapp      text,
  source        text,
  zones         text[],
  reseau        text,
  dispo         text,
  commission    text,
  message       text,
  cv_path       text,
  cv_name       text,
  stage         text default 'nouveau',
  created_at    timestamptz default now()
);

-- =========================================================
-- 9. WHATSAPP
-- =========================================================
create table public.wa_settings (
  id            int primary key default 1,
  connected_number text,
  connected_at  timestamptz,
  meta_phone_id text,
  meta_token    text,
  check (id = 1)
);

create table public.wa_conversations (
  id            uuid primary key default gen_random_uuid(),
  name          text not null,
  number        text not null unique,
  initials      text,
  last_message_at timestamptz default now(),
  unread        int default 0,
  last_preview  text,
  linked_contact_id uuid references public.contacts(id) on delete set null,
  linked_contact_kind text,
  created_at    timestamptz default now()
);

create table public.wa_messages (
  id            uuid primary key default gen_random_uuid(),
  conv_id       uuid not null references public.wa_conversations(id) on delete cascade,
  direction     text not null check (direction in ('in', 'out')),
  text          text not null,
  sent_at       timestamptz default now(),
  author_email  text,
  meta_message_id text
);
create index idx_wa_msg_conv on public.wa_messages(conv_id, sent_at desc);

create table public.wa_automations (
  id            uuid primary key default gen_random_uuid(),
  name          text not null,
  enabled       boolean default true,
  trigger_type  text not null,
  pattern       text default '',
  case_sensitive boolean default false,
  response      text not null,
  delay_sec     int default 0,
  triggered_count int default 0,
  created_at    timestamptz default now()
);

-- =========================================================
-- 10. MAIL
-- =========================================================
create table public.mail_accounts (
  id            uuid primary key default gen_random_uuid(),
  owner_email   text,
  owner_name    text,
  owner_initials text,
  owner_color   text,
  address       text not null unique,
  imap_host     text not null,
  imap_port     int default 993,
  imap_ssl      boolean default true,
  smtp_host     text not null,
  smtp_port     int default 465,
  smtp_ssl      boolean default true,
  username      text not null,
  password_secret text,
  connected     boolean default false,
  connected_at  timestamptz,
  created_at    timestamptz default now()
);

create table public.mails (
  id            uuid primary key default gen_random_uuid(),
  account_id    uuid not null references public.mail_accounts(id) on delete cascade,
  imap_uid      text,
  thread_id     text,
  folder        text default 'inbox',
  from_name     text,
  from_email    text,
  to_emails     text[],
  subject       text,
  preview       text,
  body          text,
  received_at   timestamptz,
  read          boolean default false,
  starred       boolean default false,
  author_email  text,
  has_attachments boolean default false,
  created_at    timestamptz default now()
);
create index idx_mails_acc on public.mails(account_id, received_at desc);

-- =========================================================
-- 11. SECURITY — RLS open for now (we'll lock later via auth)
-- =========================================================
-- All tables : RLS désactivée. Anon peut tout lire/écrire.
-- Plus tard on activera RLS + policies basées sur auth.uid().

-- =========================================================
-- 12. SEED DATA — clients, fournisseurs, factures démo
-- =========================================================
insert into public.contacts (kind, societe, prenom, nom, poste, email, tel, pays, langue, statut, priorite, categorie, notes) values
('client',   'Un Hour',              'Lewis',    '',           'CEO',                 '',                          '+44 7402 262171', 'Bangkok, TH', 'EN',    'À qualifier', 'Normale', 'Restaurant & Café', 'Propriétaire café branché Bangkok. Idéal pour workshop.'),
('client',   'Hôtel Pouquet Paris',  '',         '',           'Directeur Spa',       'spa@hotel-pouquet.com',     '',                'Paris, FR',   'FR',    'Actif',       'Haute',   'Hôtel & Resort',    'Destination pilote Helios. Déploiement confirmé Q2 2025.'),
('client',   'Four Seasons Bangkok', '',         '',           'Wellness Manager',    '',                          '',                'Bangkok, TH', 'EN',    'En approche', 'Haute',   'Hôtel & Resort',    'Prospect haut de gamme Helios.'),
('client',   'Rosewood Phuket',      '',         '',           'Spa Director',        '',                          '',                'Phuket, TH',  'EN',    'En approche', 'Normale', 'Hôtel & Resort',    'Piste Helios resort luxe.'),
('client',   'Potato Head Bali',     '',         '',           'F&B Director',        '',                          '',                'Bali, ID',    'EN',    'À qualifier', 'Haute',   'Beach Club',        'Beach club emblématique Seminyak.'),
('client',   'Siam Paragon',         '',         '',           'Retail Manager',      '',                          '',                'Bangkok, TH', 'EN',    'En approche', 'Normale', 'Mall & Retail',     'Mall premium Bangkok. Piste corner pop-up.'),
('supplier', 'B.T. Spaceship',       'Sittidej', 'Somprakit',  'Sales & Marketing Director', '',                   '+66 82 229 4646', 'Bangkok, TH', 'TH/EN', 'Actif',       'Haute',   'ODM & Manufacturing', 'ODM Bangkok principal.'),
('supplier', 'Aquatonale FZC',       'Renna',    'A.',         'Sales Manager',       'sales@aquatonale.ae',       '',                'Sharjah, UAE','EN/AR', 'Actif',       'Haute',   'ODM & Manufacturing', 'Devis SCL091025 — Sun Water SPF50 120ml / 9.38 AED.'),
('supplier', 'Guangzhou Youthtour',  'Kalea',    '',           'Account Manager',     '',                          '+86 186 6398 2276','Guangzhou, CN','EN/ZH', 'Actif',     'Haute',   'Packaging & Équipement', 'Flacons packaging principal.'),
('supplier', 'TCN / Changsha Zhonggu','Meng',    'Wang',       'Account Manager',     '',                          '',                'Changsha, CN','EN/ZH', 'Actif',       'Haute',   'Packaging & Équipement', 'Contrat CZG-WXS-2603-0095-WM.'),
('supplier', 'HLB Thailand',         'Paul',     'Ashburn',    'Partner',             'paul.a@hlbthailand.com',    '+66 81 499 5707', 'Bangkok, TH', 'EN',    'Actif',       'Haute',   'Legal & Corporate', 'Conseil corporate BOI Thailand.'),
('supplier', 'FRANK Legal & Tax Ltd.','Wimontri','Kaewprachum','Secretary',           'porramutt@franklegaltax.com','+66 2 026 3284', 'Bangkok, TH', 'TH/EN', 'Actif',       'Haute',   'Legal & Corporate', 'Entité BOI Bangkok.');

insert into public.profiles (email, name, initials, role, color) values
('sane@solaireprotection.com',    'Sane',    'SA', 'founder', '#C9A977'),
('matheo@solaireprotection.com',  'Mathéo',  'MA', 'founder', '#60a5fa'),
('clement@solaireprotection.com', 'Clément', 'CL', 'founder', '#34d399'),
('hugo@solaireprotection.com',    'Hugo',    'HU', 'founder', '#f87171'),
('lucas@solaire.com',             'Lucas',   'LU', 'commercial', '#a78bfa'),
('sarah@solaire.com',             'Sarah',   'SA', 'commercial', '#fbbf24');

insert into public.mail_accounts (owner_email, owner_name, owner_initials, owner_color, address, imap_host, imap_port, smtp_host, smtp_port, username) values
('sane@solaireprotection.com',    'Sane',    'SA', '#C9A977', 'sane@solaireprotection.com',    'imap.one.com', 993, 'send.one.com', 465, 'sane@solaireprotection.com'),
('matheo@solaireprotection.com',  'Mathéo',  'MA', '#60a5fa', 'matheo@solaireprotection.com',  'imap.one.com', 993, 'send.one.com', 465, 'matheo@solaireprotection.com'),
('clement@solaireprotection.com', 'Clément', 'CL', '#34d399', 'clement@solaireprotection.com', 'imap.one.com', 993, 'send.one.com', 465, 'clement@solaireprotection.com'),
('hugo@solaireprotection.com',    'Hugo',    'HU', '#f87171', 'hugo@solaireprotection.com',    'imap.one.com', 993, 'send.one.com', 465, 'hugo@solaireprotection.com'),
('contact@solaireprotection.com', 'Contact', 'CO', '#fbbf24', 'contact@solaireprotection.com', 'imap.one.com', 993, 'send.one.com', 465, 'contact@solaireprotection.com'),
('careers@solaireprotection.com', 'Carrières','CA','#a78bfa', 'careers@solaireprotection.com', 'imap.one.com', 993, 'send.one.com', 465, 'careers@solaireprotection.com');

-- ============================================================
-- DONE. Vérifie dans Table Editor que tu as :
-- contacts (12 lignes), profiles (6), mail_accounts (6)
-- ============================================================
