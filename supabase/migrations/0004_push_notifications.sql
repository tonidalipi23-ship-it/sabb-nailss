-- Notifications sur le téléphone de l'administratrice (Web Push).
--
-- Fonctionnement :
--   1. Une réservation en ligne (ou une annulation par la cliente) ajoute une ligne dans push_outbox.
--   2. Un déclencheur appelle la fonction Edge « notify-admin » via pg_net.
--   3. La fonction chiffre le message et l'envoie à chaque appareil enregistré dans push_subscriptions.
--
-- Les clés VAPID sont créées par la fonction elle-même au premier appel et rangées dans push_keys :
-- personne n'a besoin de les copier ou de les coller.

create extension if not exists pg_net with schema extensions;

-- Appareils qui reçoivent les notifications ------------------------------------------------------
create table public.push_subscriptions (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null default auth.uid() references auth.users(id) on delete cascade,
  endpoint        text not null unique,
  p256dh          text not null,
  auth            text not null,
  device          text,
  created_at      timestamptz not null default now(),
  last_success_at timestamptz
);
alter table public.push_subscriptions enable row level security;
create policy "push: les admins gèrent les appareils" on public.push_subscriptions
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- Clés VAPID (une seule ligne, accessible uniquement côté serveur) --------------------------------
create table public.push_keys (
  id                     boolean primary key default true check (id),
  public_jwk             jsonb not null,
  private_jwk            jsonb not null,
  application_server_key text not null,
  created_at             timestamptz not null default now()
);
alter table public.push_keys enable row level security;
revoke all on public.push_keys from anon, authenticated;

-- File d'envoi -------------------------------------------------------------------------------------
create table public.push_outbox (
  id             uuid primary key default gen_random_uuid(),
  kind           text not null check (kind in ('new_booking', 'cancelled_by_client', 'test')),
  appointment_id uuid references public.appointments(id) on delete cascade,
  created_by     uuid default auth.uid(),
  created_at     timestamptz not null default now(),
  sent_at        timestamptz,
  result         jsonb
);
create index push_outbox_created_idx on public.push_outbox(created_at desc);
alter table public.push_outbox enable row level security;
create policy "push: les admins voient les envois" on public.push_outbox
  for select to authenticated using (public.is_admin());
create policy "push: les admins envoient un test" on public.push_outbox
  for insert to authenticated with check (public.is_admin() and kind = 'test' and appointment_id is null);

-- Nouvelle réservation en ligne ou annulation par la cliente → file d'envoi -----------------------
create or replace function public.queue_admin_push()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    if new.source = 'online' and new.status in ('pending', 'confirmed') then
      insert into public.push_outbox (kind, appointment_id, created_by) values ('new_booking', new.id, null);
    end if;
  elsif new.status is distinct from old.status then
    if new.source = 'online' and old.status = 'awaiting_payment' and new.status in ('pending', 'confirmed') then
      -- acompte payé : la réservation devient réelle
      insert into public.push_outbox (kind, appointment_id, created_by) values ('new_booking', new.id, null);
    elsif new.status = 'cancelled' and new.cancelled_by = 'client' then
      insert into public.push_outbox (kind, appointment_id, created_by) values ('cancelled_by_client', new.id, null);
    end if;
  end if;
  return null;
end;
$$;

create trigger appointments_admin_push
  after insert or update of status on public.appointments
  for each row execute function public.queue_admin_push();

-- File d'envoi → fonction Edge ---------------------------------------------------------------------
-- À adapter si le projet Supabase change : adresse de la fonction notify-admin.
create or replace function public.dispatch_admin_push()
returns trigger language plpgsql security definer set search_path = public, extensions as $$
begin
  if exists (select 1 from public.push_subscriptions) then
    perform net.http_post(
      url := 'https://wihjklzpzckbumtuarrx.supabase.co/functions/v1/notify-admin',
      body := jsonb_build_object('outbox_id', new.id),
      headers := jsonb_build_object('Content-Type', 'application/json'),
      timeout_milliseconds := 15000
    );
  else
    update public.push_outbox set sent_at = now(), result = jsonb_build_object('sent', 0, 'reason', 'no_device')
     where id = new.id;
  end if;
  return null;
end;
$$;

create trigger push_outbox_dispatch
  after insert on public.push_outbox
  for each row execute function public.dispatch_admin_push();

revoke execute on function public.queue_admin_push() from public, anon, authenticated;
revoke execute on function public.dispatch_admin_push() from public, anon, authenticated;
