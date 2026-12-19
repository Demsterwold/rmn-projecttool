-- Noor fase 1: afvinken en "morgen weer" voor persoonlijke herinneringen.
-- Eenmalig uitvoeren in de Supabase SQL-editor. Verandert geen bestaande gegevens.
alter table personal_todos add column if not exists done_at timestamptz;
alter table personal_todos add column if not exists snooze_until timestamptz;
