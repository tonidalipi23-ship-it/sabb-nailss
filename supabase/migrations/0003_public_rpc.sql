-- =====================================================================
--  Fonctionnement sans clé secrète côté site : la réservation, la page
--  « mon rendez-vous » et l'annulation passent par des fonctions
--  sécurisées appelables avec la clé publique.
--  Chaque fonction vérifie elle-même ce qu'elle a le droit de faire.
-- =====================================================================

-- Devis et réservation : toutes les vérifications sont dans les fonctions.
grant execute on function public.compute_quote(uuid, uuid[], text, boolean) to anon, authenticated;
grant execute on function public.create_booking(uuid, uuid[], timestamptz, text, text, text, text, text, text, boolean) to anon, authenticated;

-- Lecture d'un rendez-vous par son lien privé (jeton impossible à deviner).
create or replace function public.get_booking(p_token uuid)
returns jsonb
language sql stable security definer set search_path = public
as $$
  select (to_jsonb(a) - 'admin_notes' - 'stripe_session_id' - 'stripe_payment_intent')
         || jsonb_build_object('clients', jsonb_build_object(
              'id', c.id, 'first_name', c.first_name, 'last_name', c.last_name,
              'email', c.email, 'phone', c.phone, 'notes', null, 'created_at', c.created_at))
    from public.appointments a
    join public.clients c on c.id = a.client_id
   where a.manage_token = p_token;
$$;

-- Annulation par la cliente, dans le délai autorisé.
create or replace function public.cancel_booking(p_token uuid)
returns jsonb
language plpgsql volatile security definer set search_path = public
as $$
declare
  a public.appointments;
  s public.settings;
begin
  select * into s from public.settings where id = 1;
  select * into a from public.appointments where manage_token = p_token for update;
  if not found then raise exception 'NOT_FOUND'; end if;
  if a.status not in ('pending', 'confirmed') then raise exception 'NOT_ACTIVE'; end if;
  if now() > a.starts_at - make_interval(hours => s.cancellation_deadline_hours) then
    raise exception 'TOO_LATE';
  end if;
  update public.appointments
     set status = 'cancelled', cancelled_at = now(), cancelled_by = 'client'
   where id = a.id;
  return jsonb_build_object('id', a.id, 'deposit_status', a.deposit_status);
end $$;

revoke execute on function public.get_booking(uuid) from public;
revoke execute on function public.cancel_booking(uuid) from public;
grant execute on function public.get_booking(uuid) to anon, authenticated, service_role;
grant execute on function public.cancel_booking(uuid) to anon, authenticated, service_role;

-- Formulaire de contact : envoi possible sans compte, lecture réservée à l'admin.
create policy "messages: envoi public" on public.contact_messages
  for insert to anon, authenticated with check (read = false);
