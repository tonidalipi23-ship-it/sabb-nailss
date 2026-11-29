-- =====================================================================
--  Stockage des photos (bucket public « media ») et temps réel admin
-- =====================================================================

insert into storage.buckets (id, name, public)
values ('media', 'media', true)
on conflict (id) do nothing;

create policy "media: lecture publique" on storage.objects
  for select using (bucket_id = 'media');

create policy "media: ajout admin" on storage.objects
  for insert to authenticated with check (bucket_id = 'media' and public.is_admin());

create policy "media: modification admin" on storage.objects
  for update to authenticated using (bucket_id = 'media' and public.is_admin());

create policy "media: suppression admin" on storage.objects
  for delete to authenticated using (bucket_id = 'media' and public.is_admin());

-- Le tableau de bord se met à jour en direct à chaque nouvelle réservation.
-- (Les règles RLS s'appliquent : seule l'administratrice reçoit les événements.)
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    alter publication supabase_realtime add table public.appointments;
  end if;
end $$;
