-- Photos d'inspiration envoyées par la cliente (3 au maximum par rendez-vous).
--
-- Les photos vont dans un espace privé « inspirations », dans un dossier au nom
-- du lien de gestion du rendez-vous (manage_token). La cliente peut en déposer
-- tant que son rendez-vous est à venir et qu'il y en a moins de 3 ; seule l'admin
-- peut les voir ou les supprimer.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('inspirations', 'inspirations', false, 8388608,
        array['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif'])
on conflict (id) do update
  set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

-- Le dossier peut-il encore recevoir une photo ?
create or replace function public.inspiration_folder_open(p_folder text)
returns boolean language sql stable security definer set search_path = public, storage as $$
  select exists (
           select 1 from public.appointments a
            where a.manage_token::text = p_folder
              and a.status in ('awaiting_payment', 'pending', 'confirmed')
              and a.starts_at > now()
         )
     and (select count(*) from storage.objects o
           where o.bucket_id = 'inspirations' and (storage.foldername(o.name))[1] = p_folder) < 3;
$$;

-- Nombre de photos déjà envoyées (affiché à la cliente, sans montrer les fichiers).
create or replace function public.inspiration_count(p_token uuid)
returns int language sql stable security definer set search_path = public, storage as $$
  select count(*)::int from storage.objects
   where bucket_id = 'inspirations' and (storage.foldername(name))[1] = p_token::text;
$$;

revoke all on function public.inspiration_folder_open(text) from public;
revoke all on function public.inspiration_count(uuid) from public;
grant execute on function public.inspiration_folder_open(text) to anon, authenticated;
grant execute on function public.inspiration_count(uuid) to anon, authenticated;

create policy "inspirations: envoi par la cliente" on storage.objects
  for insert to anon, authenticated
  with check (bucket_id = 'inspirations' and public.inspiration_folder_open((storage.foldername(name))[1]));

create policy "inspirations: lecture par l'admin" on storage.objects
  for select to authenticated
  using (bucket_id = 'inspirations' and public.is_admin());

create policy "inspirations: suppression par l'admin" on storage.objects
  for delete to authenticated
  using (bucket_id = 'inspirations' and public.is_admin());
