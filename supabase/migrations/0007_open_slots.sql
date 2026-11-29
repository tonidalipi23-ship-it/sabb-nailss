-- Horaires ajoutés un par un par l'admin (« ajouter une date »).
--
-- Les clientes ne voient que ces horaires. Un horaire n'est plus sélectionnable
-- dès qu'un rendez-vous l'occupe (ou chevaucherait le rendez-vous suivant).
-- La semaine type et les jours particuliers ne sont plus utilisés pour les créneaux.

create table public.open_slots (
  id         uuid primary key default gen_random_uuid(),
  starts_at  timestamptz not null unique,
  created_at timestamptz not null default now()
);
create index open_slots_starts_idx on public.open_slots(starts_at);
alter table public.open_slots enable row level security;
create policy "horaires: admin" on public.open_slots
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- Un horaire est-il libre pour une prestation de cette durée ?
create or replace function public.slot_is_free(p_start timestamptz, p_duration int, p_ignore uuid default null)
returns boolean language sql stable security definer set search_path = public as $$
  select not exists (
           select 1 from public.appointments a, public.settings s
            where s.id = 1
              and a.id is distinct from p_ignore
              and (a.status in ('pending', 'confirmed')
                   or (a.status = 'awaiting_payment' and a.hold_expires_at > now()))
              and a.starts_at < p_start + make_interval(mins => p_duration + s.buffer_minutes)
              and a.ends_at   > p_start - make_interval(mins => s.buffer_minutes)
         )
     and not exists (
           select 1 from public.time_off t
            where t.starts_at < p_start + make_interval(mins => p_duration) and t.ends_at > p_start
         )
$$;
revoke all on function public.slot_is_free(timestamptz, int, uuid) from public;

-- Créneaux réservables d'une date (utilisé aussi pour valider chaque réservation).
create or replace function public.get_available_slots(
  p_date date,
  p_duration int,
  p_ignore uuid default null
)
returns setof timestamptz
language plpgsql stable security definer set search_path = public
as $$
declare
  s public.settings;
begin
  select * into s from public.settings where id = 1;
  if not found or p_duration is null or p_duration <= 0 then return; end if;
  return query
    select o.starts_at
      from public.open_slots o
     where (o.starts_at at time zone s.timezone)::date = p_date
       and o.starts_at >= now() + make_interval(hours => s.min_notice_hours)
       and public.slot_is_free(o.starts_at, p_duration, p_ignore)
     order by o.starts_at;
end $$;

-- Tous les horaires à venir, libres ou pris (affichés aux clientes).
create or replace function public.get_slot_board(p_duration int)
returns table (starts_at timestamptz, available boolean)
language sql stable security definer set search_path = public as $$
  select o.starts_at, public.slot_is_free(o.starts_at, greatest(coalesce(p_duration, 30), 5))
    from public.open_slots o, public.settings s
   where s.id = 1
     and o.starts_at >= now() + make_interval(hours => s.min_notice_hours)
   order by o.starts_at
   limit 200
$$;
revoke all on function public.get_slot_board(int) from public;
grant execute on function public.get_slot_board(int) to anon, authenticated;

-- Prochain horaire libre (page d'accueil) : sans limite de jours.
create or replace function public.next_available_slot(p_duration int default null)
returns timestamptz
language plpgsql stable security definer set search_path = public
as $$
declare
  v_dur int := p_duration;
begin
  if v_dur is null then
    select min(duration_minutes) into v_dur from public.services where active;
  end if;
  if v_dur is null then return null; end if;
  return (select b.starts_at from public.get_slot_board(v_dur) b where b.available order by b.starts_at limit 1);
end $$;

-- Les horaires sont posés à la main : pas de battement automatique, préavis court.
update public.settings set buffer_minutes = 0, min_notice_hours = 2 where id = 1;
