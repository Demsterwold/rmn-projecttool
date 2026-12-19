-- Noor fase 2: tijdlijn-updates per project (uit mail of meeting).
-- Bevat alleen samenvatting, besluiten en actiepunten. Geen ruwe mail, geen transcript, geen audio.
create table if not exists project_updates (
  id text primary key,
  project_id text not null,
  kind text not null default 'mail',
  update_date timestamptz not null default now(),
  title text,
  summary text,
  decisions jsonb default '[]'::jsonb,
  actions jsonb default '[]'::jsonb,
  update_line text,
  created_at timestamptz not null default now()
);
create index if not exists project_updates_project_idx on project_updates (project_id, update_date desc);
alter table project_updates enable row level security;
-- Alleen de eigenaar (Dorus) leest en schrijft. Bewust niet leesbaar voor gedeelde links.
drop policy if exists project_updates_owner on project_updates;
create policy project_updates_owner on project_updates for all to public
  using (auth.uid() = '3ad6397b-85ef-4ee1-8cbc-1112cdab3bed'::uuid)
  with check (auth.uid() = '3ad6397b-85ef-4ee1-8cbc-1112cdab3bed'::uuid);
-- Status: al uitgevoerd op 2026-12-19.
