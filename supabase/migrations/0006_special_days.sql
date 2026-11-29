-- Disponibilités jour par jour (pour un emploi du temps qui change chaque semaine).
--
-- La « semaine type » (working_hours) reste la base. Un jour présent dans special_days
-- la remplace : avec des heures, il est ouvert sur cette plage ; sans heures, il est fermé.

create table public.special_days (
  day        date primary key,
  start_time time,
  end_time   time,
  updated_at timestamptz not null default now(),
  check ((start_time is null and end_time is null)
      or (start_time is not null and end_time is not null and end_time > start_time))
);
alter table public.special_days enable row level security;
create policy "jours: admin" on public.special_days
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- Plages d'ouverture d'une date : le jour particulier s'il existe, sinon la semaine type.
create or replace function public.opening_ranges(p_date date)
returns table (start_time time, end_time time)
language sql stable security definer set search_path = public as $$
  select sd.start_time, sd.end_time
    from public.special_days sd
   where sd.day = p_date and sd.start_time is not null
  union all
  select wh.start_time, wh.end_time
    from public.working_hours wh
   where wh.weekday = extract(dow from p_date)::int
     and not exists (select 1 from public.special_days x where x.day = p_date)
$$;
revoke all on function public.opening_ranges(date) from public;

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
    select r.start_time, r.end_time from public.opening_ranges(p_date) r
     order by r.start_time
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

