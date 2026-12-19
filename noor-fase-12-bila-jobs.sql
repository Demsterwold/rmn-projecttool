-- Noor fase 12: tijdelijke tabel voor het verwerken van opgenomen bila's (geen transcript, audio wordt na verwerking verwijderd)
create table if not exists public.bila_jobs (
  id text primary key, person_id text not null, status text not null default 'processing',
  progress int not null default 0, audio_paths jsonb not null default '[]'::jsonb,
  result jsonb, error text, created_at timestamptz not null default now());
alter table public.bila_jobs enable row level security;
drop policy if exists bila_jobs_owner on public.bila_jobs;
create policy bila_jobs_owner on public.bila_jobs for all to public
 using (auth.uid() = '3ad6397b-85ef-4ee1-8cbc-1112cdab3bed'::uuid)
 with check (auth.uid() = '3ad6397b-85ef-4ee1-8cbc-1112cdab3bed'::uuid);
