-- Stap 1: opslag voor meeting-opnames privé maken (nu is de bucket publiek leesbaar via een link).
-- Plak dit in Supabase > SQL Editor en voer het uit.
update storage.buckets set public = false where id = 'meeting-audio';

-- Stap 2 (controle): staan er nog oude opnames in de bucket?
select count(*) as aantal_oude_opnames from storage.objects where bucket_id = 'meeting-audio';

-- Stap 3 (optioneel, pas uitvoeren als je zeker weet dat je ze niet meer nodig hebt):
-- oude transcripten van reeds verwerkte meetings wissen. De samenvatting en actiepunten blijven staan.
-- update meeting_notes set transcript = null where status in ('ready', 'applied');
