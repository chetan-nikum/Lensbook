-- ============================================================================
-- Lensbook functions: helpers, triggers and the RPCs the app calls.
-- Every state change on bookings/payments goes through a SECURITY DEFINER
-- function that re-checks who the caller is. Tables themselves stay read-only
-- for normal users (see 0300_rls.sql).
-- ============================================================================

-- ------------------------------------------------------------- helpers ----
create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from profiles where id = auth.uid() and role = 'admin' and status = 'active');
$$;

create or replace function public.is_active_user()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from profiles where id = auth.uid() and status = 'active');
$$;

create or replace function public.my_photographer_id()
returns uuid language sql stable security definer set search_path = public as $$
  select ph.id from photographers ph
  join profiles p on p.id = ph.user_id
  where ph.user_id = auth.uid() and p.status = 'active';
$$;

-- Visible = listed by the photographer AND (demo profile OR owner account active).
create or replace function public.photographer_is_visible(p_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from photographers ph
    left join profiles p on p.id = ph.user_id
    where ph.id = p_id and ph.is_public and (ph.user_id is null or p.status = 'active')
  );
$$;

create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin new.updated_at := now(); return new; end $$;

create or replace function public.slugify(p text)
returns text language sql immutable as $$
  select trim(both '-' from regexp_replace(lower(coalesce(p, '')), '[^a-z0-9]+', '-', 'g'));
$$;

-- Internal: write an audit row. Not callable by clients.
create or replace function public.audit(p_action text, p_entity text, p_entity_id text, p_details jsonb default '{}'::jsonb)
returns void language sql security definer set search_path = public as $$
  insert into audit_log (actor_id, action, entity, entity_id, details)
  values (auth.uid(), p_action, p_entity, p_entity_id, coalesce(p_details, '{}'::jsonb));
$$;

-- Internal: create an in-app notification.
create or replace function public.notify(p_user uuid, p_type text, p_title text, p_body text, p_link text)
returns void language sql security definer set search_path = public as $$
  insert into notifications (user_id, type, title, body, link)
  select p_user, p_type, left(p_title, 160), left(p_body, 500), p_link
  where p_user is not null;
$$;

create or replace function public.notify_admins(p_type text, p_title text, p_body text, p_link text)
returns void language sql security definer set search_path = public as $$
  insert into notifications (user_id, type, title, body, link)
  select id, p_type, left(p_title, 160), left(p_body, 500), p_link
  from profiles where role = 'admin' and status = 'active';
$$;

create or replace function public.clean_text(p text, p_max int)
returns text language sql immutable as $$
  -- trim, drop control characters, cap length; empty -> null
  select nullif(left(btrim(regexp_replace(coalesce(p, ''), '[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]', '', 'g')), p_max), '');
$$;

-- ------------------------------------------------- auth user lifecycle ----
-- New sign-ups become customers or photographers. The role comes from the
-- sign-up metadata but ONLY those two values are accepted: nobody can
-- register as admin. Admins are provisioned with scripts/create-admin.mjs.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_role public.user_role := 'customer';
  v_name text := coalesce(public.clean_text(new.raw_user_meta_data ->> 'full_name', 120), split_part(new.email, '@', 1));
begin
  if (new.raw_user_meta_data ->> 'role') = 'photographer' then
    v_role := 'photographer';
  end if;

  insert into profiles (id, email, full_name, role)
  values (new.id, new.email, v_name, v_role)
  on conflict (id) do nothing;

  if v_role = 'photographer' then
    insert into photographers (user_id, slug, display_name, is_public)
    values (new.id, left(coalesce(nullif(slugify(v_name), ''), 'photographer'), 60) || '-' || substr(replace(new.id::text, '-', ''), 1, 6),
            case when char_length(v_name) >= 2 then left(v_name, 80) else 'Photographer' end, false)
    on conflict (user_id) do nothing;
  end if;

  insert into audit_log (actor_id, action, entity, entity_id, details)
  values (new.id, 'account.registered', 'profile', new.id::text, jsonb_build_object('role', v_role));
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

create or replace function public.handle_user_email_change()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.email is distinct from old.email then
    update profiles set email = new.email where id = new.id;
  end if;
  return new;
end $$;

drop trigger if exists on_auth_user_updated on auth.users;
create trigger on_auth_user_updated after update of email on auth.users
  for each row execute function public.handle_user_email_change();

-- Belt and braces on top of column grants: a signed-in non-admin can never
-- change role, status or email on any profile.
create or replace function public.guard_profile_update()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is not null and not public.is_admin() then
    if new.role is distinct from old.role or new.status is distinct from old.status or new.email is distinct from old.email then
      raise exception 'You are not allowed to change this field.' using errcode = '42501';
    end if;
  end if;
  return new;
end $$;

drop trigger if exists profiles_guard on public.profiles;
create trigger profiles_guard before update on public.profiles
  for each row execute function public.guard_profile_update();

-- updated_at triggers
drop trigger if exists profiles_updated on public.profiles;
create trigger profiles_updated before update on public.profiles for each row execute function public.set_updated_at();
drop trigger if exists photographers_updated on public.photographers;
create trigger photographers_updated before update on public.photographers for each row execute function public.set_updated_at();
drop trigger if exists packages_updated on public.packages;
create trigger packages_updated before update on public.packages for each row execute function public.set_updated_at();
drop trigger if exists bookings_updated on public.bookings;
create trigger bookings_updated before update on public.bookings for each row execute function public.set_updated_at();

-- When a photographer uploads their own picture, drop the stock-photo credit.
create or replace function public.photographer_avatar_reset()
returns trigger language plpgsql as $$
begin
  if new.avatar_url is distinct from old.avatar_url then
    new.avatar_credit := null;
    new.avatar_source_url := null;
  end if;
  return new;
end $$;

drop trigger if exists photographers_avatar_reset on public.photographers;
create trigger photographers_avatar_reset before update on public.photographers
  for each row execute function public.photographer_avatar_reset();

-- Audit price changes and package deletions made directly by photographers.
create or replace function public.audit_package_change()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'UPDATE' and new.price is distinct from old.price then
    perform public.audit('package.price_changed', 'package', new.id::text,
      jsonb_build_object('from', old.price, 'to', new.price, 'name', new.name));
  elsif tg_op = 'INSERT' then
    perform public.audit('package.created', 'package', new.id::text, jsonb_build_object('name', new.name, 'price', new.price));
  elsif tg_op = 'DELETE' then
    perform public.audit('package.deleted', 'package', old.id::text, jsonb_build_object('name', old.name));
    return old;
  end if;
  return new;
end $$;

drop trigger if exists packages_audit on public.packages;
create trigger packages_audit after insert or update or delete on public.packages
  for each row execute function public.audit_package_change();

create or replace function public.audit_category_change()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  perform public.audit('category.' || lower(tg_op), 'category',
    coalesce(new.id, old.id)::text, jsonb_build_object('slug', coalesce(new.slug, old.slug)));
  return coalesce(new, old);
end $$;

drop trigger if exists categories_audit on public.categories;
create trigger categories_audit after insert or update or delete on public.categories
  for each row execute function public.audit_category_change();

-- ------------------------------------------------ payment bookkeeping ----
create or replace function public.recompute_booking_money(p_booking uuid)
returns void language plpgsql security definer set search_path = public as $$
declare v_paid int; v_refunded int; v_status booking_status;
begin
  select coalesce(sum(amount) filter (where kind <> 'refund'), 0),
         coalesce(sum(amount) filter (where kind =  'refund'), 0)
    into v_paid, v_refunded
  from payments where booking_id = p_booking;

  select status into v_status from bookings where id = p_booking;

  update bookings set
    amount_paid = v_paid,
    amount_refunded = v_refunded,
    refund_status = case
      when v_refunded = 0 and v_status in ('cancelled', 'rejected') and v_paid > 0 then 'pending'
      when v_refunded = 0 then 'none'
      when v_refunded >= v_paid then 'refunded'
      else 'partial' end::refund_status
  where id = p_booking;
end $$;

create or replace function public.payments_after_insert()
returns trigger language plpgsql security definer set search_path = public as $$
begin perform public.recompute_booking_money(new.booking_id); return new; end $$;

drop trigger if exists payments_recompute on public.payments;
create trigger payments_recompute after insert on public.payments
  for each row execute function public.payments_after_insert();

-- ------------------------------------------------------- availability ----
-- Returns busy dates (booked or blocked) without exposing booking details.
create or replace function public.photographer_busy_dates(p_photographer uuid, p_from date, p_to date)
returns table (day date, reason text)
language sql stable security definer set search_path = public as $$
  select d::date, 'booked'
  from bookings b, generate_series(b.event_date, b.end_date, interval '1 day') d
  where b.photographer_id = p_photographer and b.status in ('pending', 'confirmed')
    and b.end_date >= p_from and b.event_date <= least(p_to, p_from + 400)
  union
  select u.day, 'blocked'
  from unavailable_dates u
  where u.photographer_id = p_photographer and u.day between p_from and least(p_to, p_from + 400);
$$;

-- ------------------------------------------------------- create_booking ----
create or replace function public.create_booking(
  p_photographer_id uuid,
  p_package_id      uuid,
  p_event_date      date,
  p_days            int,
  p_event_type      text,
  p_venue           text,
  p_city            text,
  p_guests          int,
  p_contact_name    text,
  p_contact_phone   text,
  p_notes           text,
  p_simulate_advance boolean default false,
  p_method          text default 'UPI'
) returns public.bookings
language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid();
  v_pkg packages;
  v_ph  photographers;
  v_end date;
  v_booking bookings;
  v_advance int;
begin
  if v_uid is null then raise exception 'Please sign in to book.' using errcode = '28000'; end if;
  if not exists (select 1 from profiles where id = v_uid and role = 'customer' and status = 'active') then
    raise exception 'Only active customer accounts can make bookings.' using errcode = '42501';
  end if;

  select * into v_ph from photographers where id = p_photographer_id;
  if not found or not photographer_is_visible(p_photographer_id) then
    raise exception 'This photographer is not taking bookings right now.' using errcode = 'P0001';
  end if;

  select * into v_pkg from packages where id = p_package_id and photographer_id = p_photographer_id and is_active;
  if not found then raise exception 'Please choose one of this photographer''s current packages.' using errcode = 'P0001'; end if;

  if p_event_date is null or p_event_date < current_date + 1 then
    raise exception 'Pick an event date from tomorrow onwards.' using errcode = 'P0001';
  end if;
  if p_event_date > current_date + 730 then
    raise exception 'Bookings open up to two years ahead.' using errcode = 'P0001';
  end if;
  if coalesce(p_days, 1) not between 1 and 7 then
    raise exception 'An event can span 1 to 7 days.' using errcode = 'P0001';
  end if;
  v_end := p_event_date + (coalesce(p_days, 1) - 1);

  if exists (select 1 from unavailable_dates where photographer_id = p_photographer_id and day between p_event_date and v_end) then
    raise exception 'The photographer is unavailable on one or more of those dates.' using errcode = 'P0001';
  end if;
  if clean_text(p_venue, 200) is null or char_length(clean_text(p_venue, 200)) < 2 then
    raise exception 'Enter the event venue.' using errcode = 'P0001';
  end if;
  if clean_text(p_contact_name, 120) is null then raise exception 'Enter a contact name.' using errcode = 'P0001'; end if;
  if coalesce(p_contact_phone, '') !~ '^[0-9+ -]{7,20}$' then raise exception 'Enter a valid phone number.' using errcode = 'P0001'; end if;

  v_advance := round(v_pkg.price * 0.30);

  begin
    insert into bookings (customer_id, photographer_id, package_id, package_name, event_type, event_date, end_date,
                          venue, city, guests, contact_name, contact_phone, notes, total_amount, advance_amount)
    values (v_uid, p_photographer_id, v_pkg.id, v_pkg.name, coalesce(clean_text(p_event_type, 40), 'Event'),
            p_event_date, v_end, clean_text(p_venue, 200), clean_text(p_city, 80),
            case when p_guests between 1 and 100000 then p_guests end,
            clean_text(p_contact_name, 120), btrim(p_contact_phone), clean_text(p_notes, 2000),
            v_pkg.price, v_advance)
    returning * into v_booking;
  exception when exclusion_violation then
    raise exception 'Sorry, % is already booked on one or more of those dates. Please choose another date.', v_ph.display_name
      using errcode = 'P0001';
  end;

  perform audit('booking.created', 'booking', v_booking.id::text,
    jsonb_build_object('ref', v_booking.ref, 'event_date', p_event_date, 'photographer_id', p_photographer_id));

  perform notify(v_ph.user_id, 'booking.requested', 'New booking request ' || v_booking.ref,
    v_booking.contact_name || ' wants ' || v_pkg.name || ' on ' || to_char(p_event_date, 'DD Mon YYYY') || '.',
    '/dashboard/photographer/bookings/' || v_booking.id);

  if p_simulate_advance then
    insert into payments (booking_id, kind, source, amount, method, note, recorded_by)
    values (v_booking.id, 'advance', 'simulated', v_advance,
            case when p_method in ('UPI', 'Card', 'Net banking') then p_method else 'UPI' end,
            'Simulated at checkout. No money moved.', v_uid);
    perform audit('payment.recorded', 'booking', v_booking.id::text,
      jsonb_build_object('kind', 'advance', 'amount', v_advance, 'source', 'simulated'));
    select * into v_booking from bookings where id = v_booking.id;
  end if;

  return v_booking;
end $$;

-- --------------------------------------------------- set_booking_status ----
create or replace function public.set_booking_status(p_booking_id uuid, p_status public.booking_status, p_reason text default null)
returns public.bookings
language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid();
  b bookings;
  v_ph photographers;
  is_cust boolean; is_phot boolean; is_adm boolean;
  v_ok boolean := false;
  v_label text;
begin
  if v_uid is null or not is_active_user() then raise exception 'Your account cannot do this.' using errcode = '42501'; end if;

  select * into b from bookings where id = p_booking_id for update;
  if not found then raise exception 'Booking not found.' using errcode = 'P0002'; end if;
  select * into v_ph from photographers where id = b.photographer_id;

  is_adm  := is_admin();
  is_cust := b.customer_id = v_uid;
  is_phot := v_ph.user_id = v_uid;
  if not (is_adm or is_cust or is_phot) then raise exception 'Booking not found.' using errcode = 'P0002'; end if;

  if b.status = p_status then return b; end if;

  v_ok := case
    when b.status = 'pending'   and p_status in ('confirmed', 'rejected') then is_phot or is_adm
    when b.status = 'pending'   and p_status = 'cancelled'               then is_cust or is_adm
    when b.status = 'confirmed' and p_status = 'cancelled'               then is_phot or is_adm or (is_cust and b.event_date > current_date)
    when b.status = 'confirmed' and p_status = 'completed'               then (is_phot or is_adm) and b.end_date <= current_date
    else false end;

  if not v_ok then
    if b.status = 'confirmed' and p_status = 'completed' and b.end_date > current_date then
      raise exception 'You can mark a booking completed once the event date has passed.' using errcode = 'P0001';
    end if;
    if is_cust and b.status = 'confirmed' and p_status = 'cancelled' then
      raise exception 'Bookings can only be cancelled online before the event day. Please contact the photographer.' using errcode = 'P0001';
    end if;
    raise exception 'A % booking cannot be changed to %.', b.status, p_status using errcode = 'P0001';
  end if;

  update bookings set
    status = p_status,
    status_reason = clean_text(p_reason, 500),
    cancelled_by = case when p_status = 'cancelled' then v_uid else cancelled_by end,
    refund_status = case
      when p_status in ('cancelled', 'rejected') and amount_paid > amount_refunded and refund_status = 'none' then 'pending'::refund_status
      else refund_status end
  where id = b.id
  returning * into b;

  perform audit('booking.status_changed', 'booking', b.id::text,
    jsonb_build_object('ref', b.ref, 'to', p_status, 'reason', clean_text(p_reason, 500),
                       'by', case when is_adm then 'admin' when is_phot then 'photographer' else 'customer' end));

  v_label := case p_status when 'confirmed' then 'accepted' when 'rejected' then 'declined' else p_status::text end;

  if is_phot or is_adm then
    perform notify(b.customer_id, 'booking.' || p_status, 'Booking ' || b.ref || ' ' || v_label,
      v_ph.display_name || ' ' || v_label || ' your booking for ' || to_char(b.event_date, 'DD Mon YYYY') || '.'
        || coalesce(' Reason: ' || clean_text(p_reason, 300), ''),
      '/dashboard/customer/bookings/' || b.id);
  end if;
  if is_cust or (is_adm and not is_phot) then
    perform notify(v_ph.user_id, 'booking.' || p_status, 'Booking ' || b.ref || ' ' || v_label,
      b.contact_name || '''s booking on ' || to_char(b.event_date, 'DD Mon YYYY') || ' was ' || v_label || '.'
        || coalesce(' Reason: ' || clean_text(p_reason, 300), ''),
      '/dashboard/photographer/bookings/' || b.id);
  end if;
  return b;
end $$;

-- ------------------------------------------------------- modify_booking ----
create or replace function public.modify_booking(
  p_booking_id uuid, p_event_date date, p_days int, p_venue text, p_city text,
  p_guests int, p_notes text, p_package_id uuid default null
) returns public.bookings
language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid();
  b bookings; old_b bookings;
  v_pkg packages;
  v_ph photographers;
  v_end date;
  v_dates_changed boolean;
begin
  if v_uid is null or not is_active_user() then raise exception 'Your account cannot do this.' using errcode = '42501'; end if;
  select * into b from bookings where id = p_booking_id for update;
  if not found or not (b.customer_id = v_uid or is_admin()) then raise exception 'Booking not found.' using errcode = 'P0002'; end if;
  old_b := b;
  if b.status not in ('pending', 'confirmed') then
    raise exception 'Only pending or confirmed bookings can be changed.' using errcode = 'P0001';
  end if;
  if b.event_date <= current_date + 1 then
    raise exception 'Changes must be made at least two days before the event. Please contact the photographer.' using errcode = 'P0001';
  end if;
  if p_event_date is null or p_event_date < current_date + 1 then
    raise exception 'Pick an event date from tomorrow onwards.' using errcode = 'P0001';
  end if;
  if coalesce(p_days, 1) not between 1 and 7 then raise exception 'An event can span 1 to 7 days.' using errcode = 'P0001'; end if;
  v_end := p_event_date + (coalesce(p_days, 1) - 1);
  v_dates_changed := (p_event_date <> b.event_date or v_end <> b.end_date);

  if v_dates_changed and exists (select 1 from unavailable_dates where photographer_id = b.photographer_id and day between p_event_date and v_end) then
    raise exception 'The photographer is unavailable on one or more of those dates.' using errcode = 'P0001';
  end if;

  if p_package_id is not null and p_package_id is distinct from b.package_id then
    select * into v_pkg from packages where id = p_package_id and photographer_id = b.photographer_id and is_active;
    if not found then raise exception 'That package is not available.' using errcode = 'P0001'; end if;
    if v_pkg.price < b.amount_paid - b.amount_refunded then
      raise exception 'You have already paid more than that package costs. Contact the photographer to switch.' using errcode = 'P0001';
    end if;
  end if;

  select * into v_ph from photographers where id = b.photographer_id;

  begin
    update bookings set
      event_date = p_event_date,
      end_date = v_end,
      venue = coalesce(clean_text(p_venue, 200), venue),
      city = clean_text(p_city, 80),
      guests = case when p_guests between 1 and 100000 then p_guests end,
      notes = clean_text(p_notes, 2000),
      package_id = coalesce(v_pkg.id, package_id),
      package_name = coalesce(v_pkg.name, package_name),
      total_amount = coalesce(v_pkg.price, total_amount),
      advance_amount = coalesce(round(v_pkg.price * 0.30)::int, advance_amount),
      status = case when v_dates_changed or v_pkg.id is not null then 'pending'::booking_status else status end
    where id = b.id
    returning * into b;
  exception when exclusion_violation then
    raise exception 'Sorry, % is already booked on one or more of those dates.', v_ph.display_name using errcode = 'P0001';
  end;

  perform audit('booking.modified', 'booking', b.id::text, jsonb_build_object(
    'ref', b.ref,
    'from', jsonb_build_object('event_date', old_b.event_date, 'end_date', old_b.end_date, 'package', old_b.package_name, 'status', old_b.status),
    'to',   jsonb_build_object('event_date', b.event_date, 'end_date', b.end_date, 'package', b.package_name, 'status', b.status)));

  perform notify(v_ph.user_id, 'booking.modified', 'Booking ' || b.ref || ' was changed',
    b.contact_name || ' updated the booking' ||
      case when v_dates_changed then ' (new date ' || to_char(b.event_date, 'DD Mon YYYY') || ')' else '' end ||
      case when b.status = 'pending' and old_b.status = 'confirmed' then '. It needs your approval again.' else '.' end,
    '/dashboard/photographer/bookings/' || b.id);
  return b;
end $$;

-- -------------------------------------------------------- record_payment ----
create or replace function public.record_payment(
  p_booking_id uuid, p_kind public.payment_kind, p_amount int, p_method text, p_note text default null
) returns public.payments
language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid();
  b bookings;
  v_ph photographers;
  is_cust boolean; is_phot boolean; is_adm boolean;
  v_source payment_source;
  v_remaining int;
  v_pay payments;
begin
  if v_uid is null or not is_active_user() then raise exception 'Your account cannot do this.' using errcode = '42501'; end if;
  select * into b from bookings where id = p_booking_id for update;
  if not found then raise exception 'Booking not found.' using errcode = 'P0002'; end if;
  select * into v_ph from photographers where id = b.photographer_id;
  is_adm := is_admin(); is_cust := b.customer_id = v_uid; is_phot := v_ph.user_id = v_uid;
  if not (is_adm or is_cust or is_phot) then raise exception 'Booking not found.' using errcode = 'P0002'; end if;

  if p_amount is null or p_amount <= 0 then raise exception 'Enter an amount greater than zero.' using errcode = 'P0001'; end if;
  if p_method not in ('UPI', 'Card', 'Net banking', 'Cash', 'Bank transfer', 'Other') then
    raise exception 'Choose a payment method.' using errcode = 'P0001';
  end if;

  -- Customers can only create simulated payments; photographers/admins record manual ones.
  v_source := case when is_phot or is_adm then 'manual' else 'simulated' end;

  if p_kind = 'refund' then
    if not (is_phot or is_adm) then raise exception 'Only the photographer or an admin can record a refund.' using errcode = '42501'; end if;
    if p_amount > b.amount_paid - b.amount_refunded then
      raise exception 'A refund cannot be more than the amount paid (₹%).', b.amount_paid - b.amount_refunded using errcode = 'P0001';
    end if;
  else
    if b.status not in ('pending', 'confirmed', 'completed') then
      raise exception 'Payments cannot be added to a % booking.', b.status using errcode = 'P0001';
    end if;
    v_remaining := b.total_amount - b.amount_paid;
    if v_remaining <= 0 then raise exception 'This booking is already fully paid.' using errcode = 'P0001'; end if;
    if p_amount > v_remaining then
      raise exception 'That is more than the remaining balance (₹%).', v_remaining using errcode = 'P0001';
    end if;
    if p_kind = 'advance' and b.amount_paid > 0 then
      raise exception 'The advance has already been paid. Record a partial or balance payment instead.' using errcode = 'P0001';
    end if;
    if p_kind = 'balance' and p_amount <> v_remaining then
      raise exception 'A balance payment must clear the full remaining ₹%.', v_remaining using errcode = 'P0001';
    end if;
    if is_cust and p_method not in ('UPI', 'Card', 'Net banking') then
      raise exception 'Choose UPI, Card or Net banking.' using errcode = 'P0001';
    end if;
  end if;

  insert into payments (booking_id, kind, source, amount, method, note, recorded_by)
  values (b.id, p_kind, v_source, p_amount, p_method,
          coalesce(clean_text(p_note, 300), case when v_source = 'simulated' then 'Simulated payment. No money moved.' end), v_uid)
  returning * into v_pay;

  perform audit(case when p_kind = 'refund' then 'payment.refund_recorded' else 'payment.recorded' end, 'booking', b.id::text,
    jsonb_build_object('ref', b.ref, 'kind', p_kind, 'amount', p_amount, 'source', v_source, 'payment_id', v_pay.id));

  if is_cust then
    perform notify(v_ph.user_id, 'payment.updated', 'Payment update on ' || b.ref,
      'A simulated ' || p_kind || ' of ₹' || p_amount || ' was recorded by the customer.', '/dashboard/photographer/bookings/' || b.id);
  else
    perform notify(b.customer_id, 'payment.updated', 'Payment update on ' || b.ref,
      case when p_kind = 'refund' then 'A refund of ₹' || p_amount || ' was recorded.'
           else 'A ' || p_kind || ' payment of ₹' || p_amount || ' was recorded by ' || v_ph.display_name || '.' end,
      '/dashboard/customer/bookings/' || b.id);
  end if;
  return v_pay;
end $$;

-- --------------------------------------------------------------- reviews ----
create or replace function public.submit_review(p_booking_id uuid, p_rating int, p_comment text)
returns public.reviews
language plpgsql security definer set search_path = public as $$
declare v_uid uuid := auth.uid(); b bookings; r reviews; v_ph photographers;
begin
  if v_uid is null or not is_active_user() then raise exception 'Your account cannot do this.' using errcode = '42501'; end if;
  select * into b from bookings where id = p_booking_id and customer_id = v_uid;
  if not found then raise exception 'Booking not found.' using errcode = 'P0002'; end if;
  if b.status <> 'completed' then raise exception 'You can review a photographer after the booking is completed.' using errcode = 'P0001'; end if;
  if p_rating not between 1 and 5 then raise exception 'Choose a rating from 1 to 5.' using errcode = 'P0001'; end if;
  begin
    insert into reviews (booking_id, photographer_id, customer_id, reviewer_name, rating, comment)
    values (b.id, b.photographer_id, v_uid,
            (select left(split_part(btrim(full_name), ' ', 1), 60) from profiles where id = v_uid),
            p_rating, clean_text(p_comment, 1500))
    returning * into r;
  exception when unique_violation then
    raise exception 'You have already reviewed this booking.' using errcode = 'P0001';
  end;
  select * into v_ph from photographers where id = b.photographer_id;
  perform notify(v_ph.user_id, 'review.created', 'New ' || p_rating || '-star review', 'For booking ' || b.ref || '.', '/photographers/' || v_ph.slug);
  perform audit('review.created', 'review', r.id::text, jsonb_build_object('booking', b.ref, 'rating', p_rating));
  return r;
end $$;

-- --------------------------------------------------------------- reports ----
create or replace function public.file_report(p_booking_id uuid, p_reason text)
returns public.reports
language plpgsql security definer set search_path = public as $$
declare v_uid uuid := auth.uid(); b bookings; r reports; v_reason text := clean_text(p_reason, 1500);
begin
  if v_uid is null or not is_active_user() then raise exception 'Your account cannot do this.' using errcode = '42501'; end if;
  select * into b from bookings where id = p_booking_id;
  if not found or not (b.customer_id = v_uid or exists (select 1 from photographers where id = b.photographer_id and user_id = v_uid)) then
    raise exception 'Booking not found.' using errcode = 'P0002';
  end if;
  if v_reason is null or char_length(v_reason) < 10 then raise exception 'Please describe the problem (at least 10 characters).' using errcode = 'P0001'; end if;
  insert into reports (reporter_id, booking_id, photographer_id, reason) values (v_uid, b.id, b.photographer_id, v_reason) returning * into r;
  perform notify_admins('report.created', 'New report on ' || b.ref, left(v_reason, 140), '/admin/reports');
  perform audit('report.created', 'report', r.id::text, jsonb_build_object('booking', b.ref));
  return r;
end $$;

-- --------------------------------------------------------- notifications ----
create or replace function public.mark_notifications_read(p_ids uuid[] default null)
returns int language plpgsql security definer set search_path = public as $$
declare n int;
begin
  update notifications set read_at = now()
  where user_id = auth.uid() and read_at is null and (p_ids is null or id = any (p_ids));
  get diagnostics n = row_count;
  return n;
end $$;

-- ------------------------------------------------------------ admin RPCs ----
create or replace function public.admin_set_account_status(p_user_id uuid, p_status public.account_status, p_reason text default null)
returns public.profiles
language plpgsql security definer set search_path = public as $$
declare p profiles;
begin
  if not is_admin() then raise exception 'Admins only.' using errcode = '42501'; end if;
  if p_user_id = auth.uid() then raise exception 'You cannot change the status of your own account.' using errcode = 'P0001'; end if;
  update profiles set status = p_status where id = p_user_id returning * into p;
  if not found then raise exception 'User not found.' using errcode = 'P0002'; end if;
  perform audit('account.status_changed', 'profile', p_user_id::text,
    jsonb_build_object('to', p_status, 'reason', clean_text(p_reason, 500), 'email', p.email));
  perform notify(p_user_id, 'account.status', 'Your account is now ' || p_status,
    coalesce(clean_text(p_reason, 300), 'Contact support if you have questions.'), '/account');
  return p;
end $$;

create or replace function public.admin_set_photographer_public(p_photographer_id uuid, p_public boolean)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not is_admin() then raise exception 'Admins only.' using errcode = '42501'; end if;
  update photographers set is_public = p_public where id = p_photographer_id;
  perform audit('photographer.listing_changed', 'photographer', p_photographer_id::text, jsonb_build_object('is_public', p_public));
end $$;

create or replace function public.admin_set_image_public(p_image_id uuid, p_public boolean)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not is_admin() then raise exception 'Admins only.' using errcode = '42501'; end if;
  update portfolio_images set is_public = p_public where id = p_image_id;
  perform audit('portfolio.visibility_changed', 'portfolio_image', p_image_id::text, jsonb_build_object('is_public', p_public));
end $$;

create or replace function public.admin_set_review_hidden(p_review_id uuid, p_hidden boolean)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not is_admin() then raise exception 'Admins only.' using errcode = '42501'; end if;
  update reviews set is_hidden = p_hidden where id = p_review_id;
  perform audit('review.visibility_changed', 'review', p_review_id::text, jsonb_build_object('hidden', p_hidden));
end $$;

create or replace function public.admin_resolve_report(p_report_id uuid, p_status public.report_status, p_note text default null)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not is_admin() then raise exception 'Admins only.' using errcode = '42501'; end if;
  update reports set status = p_status, admin_note = clean_text(p_note, 500),
         resolved_at = case when p_status = 'open' then null else now() end
  where id = p_report_id;
  perform audit('report.' || p_status, 'report', p_report_id::text, jsonb_build_object('note', clean_text(p_note, 500)));
end $$;

-- Admin dashboard numbers in one round trip.
create or replace function public.admin_stats()
returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
  if not is_admin() then raise exception 'Admins only.' using errcode = '42501'; end if;
  return jsonb_build_object(
    'customers',     (select count(*) from profiles where role = 'customer'),
    'photographers', (select count(*) from photographers),
    'bookings',      (select count(*) from bookings),
    'pending',       (select count(*) from bookings where status = 'pending'),
    'confirmed',     (select count(*) from bookings where status = 'confirmed'),
    'received',      (select coalesce(sum(amount), 0) from payments where kind <> 'refund'),
    'refunded',      (select coalesce(sum(amount), 0) from payments where kind = 'refund'),
    'refunds_pending', (select count(*) from bookings where refund_status = 'pending'),
    'open_reports',  (select count(*) from reports where status = 'open'),
    'suspended',     (select count(*) from profiles where status <> 'active')
  );
end $$;

-- Directory view used by search/listing pages. security_invoker means the
-- caller's RLS applies, so hidden photographers/packages never leak.
create or replace view public.photographer_directory with (security_invoker = true) as
select
  ph.id, ph.slug, ph.display_name, ph.headline, ph.bio, ph.city, ph.experience_years,
  ph.avatar_url, ph.avatar_credit, ph.avatar_source_url, ph.is_demo, ph.is_public, ph.created_at,
  c.slug as primary_category_slug, c.name as primary_category_name,
  coalesce((select array_agg(c2.slug order by c2.sort) from photographer_categories pc join categories c2 on c2.id = pc.category_id
            where pc.photographer_id = ph.id), '{}') as category_slugs,
  (select min(pk.price) from packages pk where pk.photographer_id = ph.id and pk.is_active) as min_price,
  (select round(avg(r.rating)::numeric, 1) from reviews r where r.photographer_id = ph.id and not r.is_hidden) as avg_rating,
  (select count(*) from reviews r where r.photographer_id = ph.id and not r.is_hidden)::int as review_count
from photographers ph
left join categories c on c.id = ph.primary_category_id;
