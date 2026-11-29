-- =====================================================================
--  sabb_nailss — Schéma de la base de données (Supabase / PostgreSQL 15+)
--  Tables, règles de sécurité (RLS), disponibilités et réservation atomique.
-- =====================================================================

-- Les contraintes et index sur des plages horaires (tstzrange) utilisent GiST natif.

-- ---------------------------------------------------------------------
--  Administratrices
-- ---------------------------------------------------------------------
create table public.admins (
  user_id    uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create or replace function public.is_admin()
returns boolean
language sql stable security definer set search_path = public
as $$
  select exists (select 1 from public.admins where user_id = auth.uid());
$$;

create or replace function public.touch_updated_at()
returns trigger language plpgsql set search_path = public as $$
begin
  new.updated_at := now();
  return new;
end $$;

-- ---------------------------------------------------------------------
--  Paramètres (une seule ligne, id = 1)
-- ---------------------------------------------------------------------
create table public.settings (
  id                          int primary key default 1 check (id = 1),
  -- Marque & coordonnées
  brand_name                  text not null default 'sabb_nailss',
  brand_tagline               text not null default 'Atelier d''ongles',
  owner_name                  text not null default 'Léa',
  email                       text,
  phone                       text,
  instagram_handle            text,
  address                     text,
  city                        text,
  maps_url                    text,
  payment_methods             text,
  -- Bandeau « site de démonstration » (projet non commercial)
  demo_notice                 boolean not null default true,
  -- Localisation
  timezone                    text not null default 'Europe/Zurich',
  currency                    text not null default 'CHF',
  locale                      text not null default 'fr-CH',
  -- Règles de réservation
  slot_interval_minutes       int  not null default 30 check (slot_interval_minutes between 5 and 240),
  buffer_minutes              int  not null default 15 check (buffer_minutes between 0 and 240),
  min_notice_hours            int  not null default 12 check (min_notice_hours >= 0),
  max_advance_days            int  not null default 60 check (max_advance_days between 1 and 365),
  auto_confirm                boolean not null default true,
  -- Annulation & conditions
  cancellation_deadline_hours int  not null default 48 check (cancellation_deadline_hours >= 0),
  cancellation_policy         text,
  late_policy                 text,
  booking_terms               text,
  -- Acompte
  deposit_enabled             boolean not null default false,
  deposit_type                text not null default 'percent' check (deposit_type in ('percent','fixed')),
  deposit_value               int  not null default 30 check (deposit_value >= 0),
  deposit_refundable          boolean not null default true,
  -- Notifications
  notify_admin_email          text,
  reminders_enabled           boolean not null default true,
  reminder_hours_before       int  not null default 30 check (reminder_hours_before between 1 and 168),
  -- Contenus du site
  hero_title                  text,
  hero_subtitle               text,
  hero_images                 text[] not null default '{}',
  about_title                 text,
  about_text                  text,
  about_image_url             text,
  seo_description             text,
  updated_at                  timestamptz not null default now()
);
create trigger settings_touch before update on public.settings
  for each row execute function public.touch_updated_at();

-- ---------------------------------------------------------------------
--  Prestations
-- ---------------------------------------------------------------------
create table public.categories (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  slug        text not null unique,
  description text,
  position    int  not null default 0,
  active      boolean not null default true,
  created_at  timestamptz not null default now()
);

create table public.services (
  id               uuid primary key default gen_random_uuid(),
  category_id      uuid references public.categories(id) on delete set null,
  name             text not null,
  slug             text not null unique,
  description      text,
  price_cents      int  not null check (price_cents >= 0),
  duration_minutes int  not null check (duration_minutes between 5 and 600),
  image_url        text,
  finish           text not null default 'cerise',
  popular          boolean not null default false,
  active           boolean not null default true,
  position         int  not null default 0,
  created_at       timestamptz not null default now()
);
create index services_category_idx on public.services(category_id);

create table public.service_options (
  id               uuid primary key default gen_random_uuid(),
  service_id       uuid not null references public.services(id) on delete cascade,
  name             text not null,
  price_cents      int  not null default 0 check (price_cents >= 0),
  duration_minutes int  not null default 0 check (duration_minutes between 0 and 300),
  position         int  not null default 0,
  active           boolean not null default true
);
create index service_options_service_idx on public.service_options(service_id);

-- ---------------------------------------------------------------------
--  Horaires & indisponibilités
-- ---------------------------------------------------------------------
-- weekday : 0 = dimanche … 6 = samedi (comme extract(dow))
create table public.working_hours (
  id         uuid primary key default gen_random_uuid(),
  weekday    smallint not null check (weekday between 0 and 6),
  start_time time not null,
  end_time   time not null,
  check (end_time > start_time)
);
create index working_hours_weekday_idx on public.working_hours(weekday);

create table public.time_off (
  id         uuid primary key default gen_random_uuid(),
  starts_at  timestamptz not null,
  ends_at    timestamptz not null,
  kind       text not null default 'block' check (kind in ('vacation','closure','block')),
  reason     text,
  created_at timestamptz not null default now(),
  check (ends_at > starts_at)
);
create index time_off_range_idx on public.time_off using gist (tstzrange(starts_at, ends_at));

-- ---------------------------------------------------------------------
--  Clientes, codes promo, rendez-vous
-- ---------------------------------------------------------------------
create table public.clients (
  id         uuid primary key default gen_random_uuid(),
  first_name text not null,
  last_name  text not null,
  email      text unique check (email is null or email = lower(email)),
  phone      text,
  notes      text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger clients_touch before update on public.clients
  for each row execute function public.touch_updated_at();

create table public.promo_codes (
  id               uuid primary key default gen_random_uuid(),
  code             text not null unique check (code = upper(code) and length(code) between 3 and 40),
  description      text,
  discount_type    text not null default 'percent' check (discount_type in ('percent','fixed')),
  discount_value   int  not null check (discount_value > 0),
  min_amount_cents int  not null default 0,
  max_uses         int  check (max_uses is null or max_uses > 0),
  used_count       int  not null default 0,
  starts_at        timestamptz,
  ends_at          timestamptz,
  active           boolean not null default true,
  created_at       timestamptz not null default now(),
  check (discount_type <> 'percent' or discount_value <= 100)
);

create table public.appointments (
  id                    uuid primary key default gen_random_uuid(),
  client_id             uuid not null references public.clients(id) on delete restrict,
  service_id            uuid references public.services(id) on delete set null,
  service_name          text not null,
  options               jsonb not null default '[]'::jsonb,
  starts_at             timestamptz not null,
  ends_at               timestamptz not null,
  status                text not null default 'confirmed'
                        check (status in ('awaiting_payment','pending','confirmed','completed','cancelled','no_show','expired')),
  source                text not null default 'online' check (source in ('online','admin')),
  client_notes          text,
  admin_notes           text,
  price_cents           int  not null default 0,
  discount_cents        int  not null default 0,
  total_cents           int  not null default 0,
  promo_code            text,
  deposit_cents         int  not null default 0,
  deposit_status        text not null default 'none' check (deposit_status in ('none','pending','paid','refunded')),
  stripe_session_id     text,
  stripe_payment_intent text,
  payment_url           text,
  hold_expires_at       timestamptz,
  manage_token          uuid not null unique default gen_random_uuid(),
  reminder_sent_at      timestamptz,
  cancelled_at          timestamptz,
  cancelled_by          text check (cancelled_by in ('client','admin')),
  cancel_reason         text,
  created_at            timestamptz not null default now(),
  updated_at            timestamptz not null default now(),
  check (ends_at > starts_at),
  -- Garantie absolue contre les doubles réservations :
  -- deux rendez-vous actifs ne peuvent jamais se chevaucher.
  constraint appointments_no_overlap exclude using gist (
    tstzrange(starts_at, ends_at, '[)') with &&
  ) where (status in ('awaiting_payment','pending','confirmed'))
);
create index appointments_starts_idx on public.appointments(starts_at);
create index appointments_client_idx on public.appointments(client_id);
create index appointments_status_idx on public.appointments(status);
create trigger appointments_touch before update on public.appointments
  for each row execute function public.touch_updated_at();

-- ---------------------------------------------------------------------
--  Contenus : galerie, avis, FAQ, messages
-- ---------------------------------------------------------------------
create table public.gallery_items (
  id         uuid primary key default gen_random_uuid(),
  image_url  text,
  finish     text not null default 'cerise',
  caption    text,
  featured   boolean not null default true,
  position   int not null default 0,
  created_at timestamptz not null default now()
);

create table public.testimonials (
  id         uuid primary key default gen_random_uuid(),
  author     text not null,
  text       text not null,
  rating     smallint not null default 5 check (rating between 1 and 5),
  service    text,
  position   int not null default 0,
  active     boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.faqs (
  id       uuid primary key default gen_random_uuid(),
  question text not null,
  answer   text not null,
  position int not null default 0,
  active   boolean not null default true
);

create table public.contact_messages (
  id         uuid primary key default gen_random_uuid(),
  name       text not null,
  email      text not null,
  phone      text,
  message    text not null,
  read       boolean not null default false,
  created_at timestamptz not null default now()
);

-- =====================================================================
--  Logique métier
-- =====================================================================

-- Libère les créneaux bloqués par un paiement d'acompte jamais finalisé.
create or replace function public.expire_holds()
returns int
language plpgsql security definer set search_path = public
as $$
declare n int;
begin
  with expired as (
    update public.appointments
       set status = 'expired', deposit_status = 'none'
     where status = 'awaiting_payment' and hold_expires_at < now()
    returning promo_code
  ), released as (
    update public.promo_codes p
       set used_count = greatest(0, p.used_count - c.n)
      from (select promo_code, count(*)::int as n from expired
             where promo_code is not null group by promo_code) c
     where p.code = c.promo_code
  )
  select count(*) into n from expired;
  return n;
end $$;

-- Créneaux réellement disponibles pour une date (heure locale de l'atelier)
-- et une durée donnée. p_ignore permet d'exclure un rendez-vous (déplacement).
create or replace function public.get_available_slots(
  p_date date,
  p_duration int,
  p_ignore uuid default null
)
returns setof timestamptz
language plpgsql stable security definer set search_path = public
as $$
declare
  s          public.settings;
  wh         record;
  v_today    date;
  v_earliest timestamptz;
  v_step     interval;
  v_buffer   interval;
  v_dur      interval;
  v_start    timestamptz;
  v_end      timestamptz;
  v_win_end  timestamptz;
begin
  select * into s from public.settings where id = 1;
  if not found or p_duration is null or p_duration <= 0 then return; end if;

  v_today    := (now() at time zone s.timezone)::date;
  if p_date < v_today or p_date > v_today + s.max_advance_days then return; end if;

  v_earliest := now() + make_interval(hours => s.min_notice_hours);
  v_step     := make_interval(mins => s.slot_interval_minutes);
  v_buffer   := make_interval(mins => s.buffer_minutes);
  v_dur      := make_interval(mins => p_duration);

  for wh in
    select start_time, end_time from public.working_hours
     where weekday = extract(dow from p_date)::int
     order by start_time
  loop
    v_start   := (p_date + wh.start_time) at time zone s.timezone;
    v_win_end := (p_date + wh.end_time)   at time zone s.timezone;

    while v_start + v_dur <= v_win_end loop
      v_end := v_start + v_dur;
      if v_start >= v_earliest
         and not exists (
           select 1 from public.appointments a
            where a.id is distinct from p_ignore
              and (a.status in ('pending','confirmed')
                   or (a.status = 'awaiting_payment' and a.hold_expires_at > now()))
              and a.starts_at < v_end + v_buffer
              and a.ends_at   > v_start - v_buffer
         )
         and not exists (
           select 1 from public.time_off t
            where t.starts_at < v_end and t.ends_at > v_start
         )
      then
        return next v_start;
      end if;
      v_start := v_start + v_step;
    end loop;
  end loop;
end $$;

-- Jours ayant au moins un créneau libre (pour colorer le calendrier).
create or replace function public.get_available_days(
  p_from date,
  p_to date,
  p_duration int
)
returns setof date
language plpgsql stable security definer set search_path = public
as $$
declare d date;
begin
  if p_to - p_from > 62 then p_to := p_from + 62; end if;
  for d in select generate_series(p_from, p_to, interval '1 day')::date loop
    if exists (select 1 from public.get_available_slots(d, p_duration)) then
      return next d;
    end if;
  end loop;
end $$;

-- Prochain créneau libre (affiché sur la page d'accueil).
create or replace function public.next_available_slot(p_duration int default null)
returns timestamptz
language plpgsql stable security definer set search_path = public
as $$
declare
  s public.settings;
  v_dur int := p_duration;
  d date;
  v_slot timestamptz;
begin
  select * into s from public.settings where id = 1;
  if not found then return null; end if;
  if v_dur is null then
    select min(duration_minutes) into v_dur from public.services where active;
  end if;
  if v_dur is null then return null; end if;
  for d in select generate_series((now() at time zone s.timezone)::date,
                                  (now() at time zone s.timezone)::date + s.max_advance_days,
                                  interval '1 day')::date
  loop
    select slot into v_slot from public.get_available_slots(d, v_dur) as slot limit 1;
    if v_slot is not null then return v_slot; end if;
  end loop;
  return null;
end $$;

-- Devis : durée, prix, remise, total et acompte (source de vérité unique).
create or replace function public.compute_quote(
  p_service_id uuid,
  p_option_ids uuid[] default '{}',
  p_promo_code text default null,
  p_with_deposit boolean default false
)
returns table (
  service_name     text,
  options          jsonb,
  duration_minutes int,
  price_cents      int,
  discount_cents   int,
  total_cents      int,
  deposit_cents    int,
  promo_code       text,
  promo_error      text
)
language plpgsql stable security definer set search_path = public
as $$
#variable_conflict use_column
declare
  v_settings  public.settings;
  v_service   public.services;
  v_promo     public.promo_codes;
  v_opts      jsonb := '[]'::jsonb;
  v_opt_dur   int := 0;
  v_opt_price int := 0;
  v_price     int;
  v_discount  int := 0;
  v_total     int;
  v_deposit   int := 0;
  v_code      text;
  v_err       text;
begin
  select * into v_settings from public.settings where id = 1;
  select * into v_service from public.services s where s.id = p_service_id and s.active;
  if not found then
    raise exception 'SERVICE_NOT_FOUND';
  end if;

  if coalesce(array_length(p_option_ids, 1), 0) > 0 then
    select coalesce(jsonb_agg(jsonb_build_object(
             'id', o.id, 'name', o.name,
             'price_cents', o.price_cents, 'duration_minutes', o.duration_minutes)
             order by o.position), '[]'::jsonb),
           coalesce(sum(o.duration_minutes), 0)::int,
           coalesce(sum(o.price_cents), 0)::int
      into v_opts, v_opt_dur, v_opt_price
      from public.service_options o
     where o.id = any(p_option_ids) and o.service_id = p_service_id and o.active;
  end if;

  v_price := v_service.price_cents + v_opt_price;
  v_code  := nullif(upper(btrim(coalesce(p_promo_code, ''))), '');

  if v_code is not null then
    select * into v_promo from public.promo_codes pc where pc.code = v_code;
    if not found or not v_promo.active then
      v_err := 'PROMO_INVALID';
    elsif v_promo.starts_at is not null and now() < v_promo.starts_at then
      v_err := 'PROMO_NOT_STARTED';
    elsif v_promo.ends_at is not null and now() > v_promo.ends_at then
      v_err := 'PROMO_EXPIRED';
    elsif v_promo.max_uses is not null and v_promo.used_count >= v_promo.max_uses then
      v_err := 'PROMO_EXHAUSTED';
    elsif v_price < v_promo.min_amount_cents then
      v_err := 'PROMO_MIN_AMOUNT';
    elsif v_promo.discount_type = 'percent' then
      v_discount := round(v_price * v_promo.discount_value / 100.0);
    else
      v_discount := least(v_promo.discount_value, v_price);
    end if;
    if v_err is not null then v_code := null; end if;
  end if;

  v_total := v_price - v_discount;

  if p_with_deposit and v_settings.deposit_enabled and v_total > 0 then
    if v_settings.deposit_type = 'percent' then
      v_deposit := round(v_total * v_settings.deposit_value / 100.0);
    else
      v_deposit := least(v_settings.deposit_value, v_total);
    end if;
    -- Stripe refuse les paiements inférieurs à 0.50
    if v_deposit < 50 then v_deposit := 0; end if;
  end if;

  return query select v_service.name, v_opts, v_service.duration_minutes + v_opt_dur,
                      v_price, v_discount, v_total, v_deposit, v_code, v_err;
end $$;

-- Réservation en ligne : tout est vérifié et écrit dans une seule transaction.
create or replace function public.create_booking(
  p_service_id   uuid,
  p_option_ids   uuid[],
  p_starts_at    timestamptz,
  p_first_name   text,
  p_last_name    text,
  p_email        text,
  p_phone        text,
  p_client_notes text default null,
  p_promo_code   text default null,
  p_with_deposit boolean default false
)
returns public.appointments
language plpgsql volatile security definer set search_path = public
as $$
declare
  v_settings public.settings;
  q          record;
  v_client   uuid;
  v_status   text;
  v_appt     public.appointments;
  v_email    text := lower(btrim(coalesce(p_email, '')));
begin
  -- Sérialise les réservations : deux clientes ne peuvent pas valider en même temps.
  perform pg_advisory_xact_lock(727274);
  perform public.expire_holds();

  select * into v_settings from public.settings where id = 1;

  if btrim(coalesce(p_first_name, '')) = '' or btrim(coalesce(p_last_name, '')) = ''
     or v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'
     or length(regexp_replace(coalesce(p_phone, ''), '\D', '', 'g')) < 8 then
    raise exception 'INVALID_CLIENT';
  end if;

  select * into q from public.compute_quote(p_service_id, p_option_ids, p_promo_code, p_with_deposit);
  if q.promo_error is not null then
    raise exception '%', q.promo_error;
  end if;

  if not exists (
    select 1 from public.get_available_slots(
      (p_starts_at at time zone v_settings.timezone)::date, q.duration_minutes) as slot
     where slot = p_starts_at
  ) then
    raise exception 'SLOT_UNAVAILABLE';
  end if;

  insert into public.clients (first_name, last_name, email, phone)
  values (btrim(p_first_name), btrim(p_last_name), v_email, btrim(p_phone))
  on conflict (email) do update
    set first_name = excluded.first_name,
        last_name  = excluded.last_name,
        phone      = excluded.phone
  returning id into v_client;

  v_status := case
    when q.deposit_cents > 0 then 'awaiting_payment'
    when v_settings.auto_confirm then 'confirmed'
    else 'pending'
  end;

  insert into public.appointments (
    client_id, service_id, service_name, options, starts_at, ends_at, status, source,
    client_notes, price_cents, discount_cents, total_cents, promo_code,
    deposit_cents, deposit_status, hold_expires_at
  ) values (
    v_client, p_service_id, q.service_name, q.options, p_starts_at,
    p_starts_at + make_interval(mins => q.duration_minutes), v_status, 'online',
    nullif(btrim(coalesce(p_client_notes, '')), ''), q.price_cents, q.discount_cents,
    q.total_cents, q.promo_code, q.deposit_cents,
    case when q.deposit_cents > 0 then 'pending' else 'none' end,
    case when q.deposit_cents > 0 then now() + interval '35 minutes' end
  )
  returning * into v_appt;

  if q.promo_code is not null then
    update public.promo_codes set used_count = used_count + 1 where code = q.promo_code;
  end if;

  return v_appt;
exception
  when exclusion_violation then
    raise exception 'SLOT_UNAVAILABLE';
end $$;

-- =====================================================================
--  Sécurité : Row Level Security
-- =====================================================================
alter table public.admins           enable row level security;
alter table public.settings         enable row level security;
alter table public.categories       enable row level security;
alter table public.services         enable row level security;
alter table public.service_options  enable row level security;
alter table public.working_hours    enable row level security;
alter table public.time_off         enable row level security;
alter table public.clients          enable row level security;
alter table public.promo_codes      enable row level security;
alter table public.appointments     enable row level security;
alter table public.gallery_items    enable row level security;
alter table public.testimonials     enable row level security;
alter table public.faqs             enable row level security;
alter table public.contact_messages enable row level security;

create policy "admins: lecture de soi" on public.admins
  for select using (user_id = auth.uid());

-- Données publiques (lecture) + écriture réservée à l'administratrice
create policy "settings: lecture publique" on public.settings for select using (true);
create policy "settings: admin" on public.settings for all using (public.is_admin()) with check (public.is_admin());

create policy "categories: lecture publique" on public.categories for select using (active or public.is_admin());
create policy "categories: admin" on public.categories for all using (public.is_admin()) with check (public.is_admin());

create policy "services: lecture publique" on public.services for select using (active or public.is_admin());
create policy "services: admin" on public.services for all using (public.is_admin()) with check (public.is_admin());

create policy "options: lecture publique" on public.service_options for select using (active or public.is_admin());
create policy "options: admin" on public.service_options for all using (public.is_admin()) with check (public.is_admin());

create policy "horaires: lecture publique" on public.working_hours for select using (true);
create policy "horaires: admin" on public.working_hours for all using (public.is_admin()) with check (public.is_admin());

create policy "galerie: lecture publique" on public.gallery_items for select using (true);
create policy "galerie: admin" on public.gallery_items for all using (public.is_admin()) with check (public.is_admin());

create policy "avis: lecture publique" on public.testimonials for select using (active or public.is_admin());
create policy "avis: admin" on public.testimonials for all using (public.is_admin()) with check (public.is_admin());

create policy "faq: lecture publique" on public.faqs for select using (active or public.is_admin());
create policy "faq: admin" on public.faqs for all using (public.is_admin()) with check (public.is_admin());

-- Données privées : administratrice uniquement
create policy "indispo: admin"      on public.time_off         for all using (public.is_admin()) with check (public.is_admin());
create policy "clientes: admin"     on public.clients          for all using (public.is_admin()) with check (public.is_admin());
create policy "promos: admin"       on public.promo_codes      for all using (public.is_admin()) with check (public.is_admin());
create policy "rdv: admin"          on public.appointments     for all using (public.is_admin()) with check (public.is_admin());
create policy "messages: admin"     on public.contact_messages for all using (public.is_admin()) with check (public.is_admin());

-- Fonctions : lecture des disponibilités ouverte, réservation côté serveur uniquement
revoke execute on function public.create_booking(uuid, uuid[], timestamptz, text, text, text, text, text, text, boolean) from public, anon, authenticated;
revoke execute on function public.compute_quote(uuid, uuid[], text, boolean) from public, anon, authenticated;
revoke execute on function public.expire_holds() from public, anon, authenticated;
grant execute on function public.create_booking(uuid, uuid[], timestamptz, text, text, text, text, text, text, boolean) to service_role;
grant execute on function public.compute_quote(uuid, uuid[], text, boolean) to service_role;
grant execute on function public.expire_holds() to service_role, authenticated;
grant execute on function public.get_available_slots(date, int, uuid) to anon, authenticated, service_role;
grant execute on function public.get_available_days(date, date, int) to anon, authenticated, service_role;
grant execute on function public.next_available_slot(int) to anon, authenticated, service_role;
grant execute on function public.is_admin() to anon, authenticated, service_role;
