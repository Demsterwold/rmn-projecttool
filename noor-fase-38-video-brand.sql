-- Noor fase 38 (al uitgevoerd in Supabase op 2 jan 2027)
-- live_shows.video_brand: onder welke videotitel (sleutel zoals in video_stats) een show of format valt
alter table public.live_shows add column if not exists video_brand text;
-- de waarden staan in de migratie noor_fase_38_video_brand_en_leesrechten (12 videotitels plus 8 bestaande formats)
-- alleen-lezen toegang tot video_stats voor cijfers.html (schrijven blijft alleen de eigenaar)
drop policy if exists video_stats_read on public.video_stats;
create policy video_stats_read on public.video_stats for select to public using (true);
