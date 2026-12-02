-- ============================================================================
-- Lensbook Row Level Security + privileges.
-- Principle: deny by default. Supabase grants ALL on public tables to anon and
-- authenticated, so we revoke that first and grant back only what each role
-- needs. Booking and payment writes happen only through the RPCs in 0200.
-- ============================================================================

-- More definer helpers used inside policies (avoid policy recursion).
create or replace function public.can_see_booking(p_booking uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from bookings b join photographers ph on ph.id = b.photographer_id
    where b.id = p_booking and (b.customer_id = auth.uid() or ph.user_id = auth.uid())
  ) or public.is_admin();
$$;

create or replace function public.photographer_has_customer(p_customer uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from bookings b join photographers ph on ph.id = b.photographer_id
    where b.customer_id = p_customer and ph.user_id = auth.uid()
  );
$$;

create or replace function public.customer_has_booking_with(p_photographer uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from bookings where photographer_id = p_photographer and customer_id = auth.uid());
$$;

-- --------------------------------------------------------- privileges ----
revoke all on all tables    in schema public from anon, authenticated;
revoke all on all sequences in schema public from anon, authenticated;
revoke execute on all functions in schema public from public, anon, authenticated;

grant usage on schema public to anon, authenticated;

-- read access (rows still filtered by RLS)
grant select on public.categories, public.photographers, public.photographer_categories,
                public.packages, public.portfolio_images, public.reviews,
                public.photographer_directory
  to anon, authenticated;
grant select on public.profiles, public.unavailable_dates, public.bookings, public.payments,
                public.notifications, public.audit_log, public.reports
  to authenticated;

-- narrow write access (rows still filtered by RLS)
grant update (full_name, phone, city, avatar_url) on public.profiles to authenticated;
grant update (display_name, headline, bio, city, experience_years, primary_category_id, avatar_url, is_public)
  on public.photographers to authenticated;
grant insert, delete on public.photographer_categories to authenticated;
grant insert, update, delete on public.packages to authenticated;
grant insert, delete on public.portfolio_images to authenticated;
grant update (caption, category_id, sort) on public.portfolio_images to authenticated;
grant insert, delete on public.unavailable_dates to authenticated;
grant insert, update, delete on public.categories to authenticated;   -- admin-only via RLS
grant usage on sequence public.categories_id_seq to authenticated;

-- functions used inside policies must be executable by the caller
grant execute on function public.is_admin(), public.is_active_user(), public.my_photographer_id(),
  public.photographer_is_visible(uuid), public.can_see_booking(uuid),
  public.photographer_has_customer(uuid), public.customer_has_booking_with(uuid)
  to anon, authenticated;

grant execute on function public.photographer_busy_dates(uuid, date, date) to anon, authenticated;

grant execute on function
  public.create_booking(uuid, uuid, date, int, text, text, text, int, text, text, text, boolean, text),
  public.set_booking_status(uuid, public.booking_status, text),
  public.modify_booking(uuid, date, int, text, text, int, text, uuid),
  public.record_payment(uuid, public.payment_kind, int, text, text),
  public.submit_review(uuid, int, text),
  public.file_report(uuid, text),
  public.mark_notifications_read(uuid[]),
  public.admin_set_account_status(uuid, public.account_status, text),
  public.admin_set_photographer_public(uuid, boolean),
  public.admin_set_image_public(uuid, boolean),
  public.admin_set_review_hidden(uuid, boolean),
  public.admin_resolve_report(uuid, public.report_status, text),
  public.admin_stats()
  to authenticated;

-- --------------------------------------------------------- enable RLS ----
alter table public.profiles                enable row level security;
alter table public.categories              enable row level security;
alter table public.photographers           enable row level security;
alter table public.photographer_categories enable row level security;
alter table public.packages                enable row level security;
alter table public.portfolio_images        enable row level security;
alter table public.unavailable_dates       enable row level security;
alter table public.bookings                enable row level security;
alter table public.payments                enable row level security;
alter table public.reviews                 enable row level security;
alter table public.notifications           enable row level security;
alter table public.audit_log               enable row level security;
alter table public.reports                 enable row level security;

-- ------------------------------------------------------------ profiles ----
drop policy if exists profiles_select on public.profiles;
create policy profiles_select on public.profiles for select to authenticated
  using (id = auth.uid() or public.is_admin() or public.photographer_has_customer(id));

drop policy if exists profiles_update_own on public.profiles;
create policy profiles_update_own on public.profiles for update to authenticated
  using (id = auth.uid() and status = 'active') with check (id = auth.uid());

-- ---------------------------------------------------------- categories ----
drop policy if exists categories_select on public.categories;
create policy categories_select on public.categories for select to anon, authenticated
  using (is_active or public.is_admin());

drop policy if exists categories_admin_write on public.categories;
create policy categories_admin_write on public.categories for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- ------------------------------------------------------- photographers ----
drop policy if exists photographers_select on public.photographers;
create policy photographers_select on public.photographers for select to anon, authenticated
  using (public.photographer_is_visible(id) or user_id = auth.uid() or public.is_admin()
         or public.customer_has_booking_with(id));

drop policy if exists photographers_update_own on public.photographers;
create policy photographers_update_own on public.photographers for update to authenticated
  using (id = public.my_photographer_id()) with check (id = public.my_photographer_id());

drop policy if exists photographer_categories_select on public.photographer_categories;
create policy photographer_categories_select on public.photographer_categories for select to anon, authenticated using (true);

drop policy if exists photographer_categories_write on public.photographer_categories;
create policy photographer_categories_write on public.photographer_categories for insert to authenticated
  with check (photographer_id = public.my_photographer_id());
drop policy if exists photographer_categories_delete on public.photographer_categories;
create policy photographer_categories_delete on public.photographer_categories for delete to authenticated
  using (photographer_id = public.my_photographer_id());

-- ------------------------------------------------------------ packages ----
drop policy if exists packages_select on public.packages;
create policy packages_select on public.packages for select to anon, authenticated
  using ((is_active and public.photographer_is_visible(photographer_id))
         or photographer_id = public.my_photographer_id() or public.is_admin());

drop policy if exists packages_insert on public.packages;
create policy packages_insert on public.packages for insert to authenticated
  with check (photographer_id = public.my_photographer_id());
drop policy if exists packages_update on public.packages;
create policy packages_update on public.packages for update to authenticated
  using (photographer_id = public.my_photographer_id()) with check (photographer_id = public.my_photographer_id());
drop policy if exists packages_delete on public.packages;
create policy packages_delete on public.packages for delete to authenticated
  using (photographer_id = public.my_photographer_id());

-- ---------------------------------------------------- portfolio images ----
drop policy if exists portfolio_select on public.portfolio_images;
create policy portfolio_select on public.portfolio_images for select to anon, authenticated
  using ((is_public and public.photographer_is_visible(photographer_id))
         or photographer_id = public.my_photographer_id() or public.is_admin());

-- Uploads: own folder only, never external URLs, never flagged as demo.
drop policy if exists portfolio_insert on public.portfolio_images;
create policy portfolio_insert on public.portfolio_images for insert to authenticated
  with check (photographer_id = public.my_photographer_id()
              and external_url is null and not is_demo
              and storage_path like (public.my_photographer_id()::text || '/%'));
drop policy if exists portfolio_update on public.portfolio_images;
create policy portfolio_update on public.portfolio_images for update to authenticated
  using (photographer_id = public.my_photographer_id()) with check (photographer_id = public.my_photographer_id());
drop policy if exists portfolio_delete on public.portfolio_images;
create policy portfolio_delete on public.portfolio_images for delete to authenticated
  using (photographer_id = public.my_photographer_id() or public.is_admin());

-- -------------------------------------------------------- availability ----
drop policy if exists unavailable_select on public.unavailable_dates;
create policy unavailable_select on public.unavailable_dates for select to authenticated
  using (photographer_id = public.my_photographer_id() or public.is_admin());
drop policy if exists unavailable_insert on public.unavailable_dates;
create policy unavailable_insert on public.unavailable_dates for insert to authenticated
  with check (photographer_id = public.my_photographer_id() and day >= current_date);
drop policy if exists unavailable_delete on public.unavailable_dates;
create policy unavailable_delete on public.unavailable_dates for delete to authenticated
  using (photographer_id = public.my_photographer_id());

-- ------------------------------------------------------------ bookings ----
drop policy if exists bookings_select on public.bookings;
create policy bookings_select on public.bookings for select to authenticated
  using (customer_id = auth.uid()
         or photographer_id = public.my_photographer_id()
         or public.is_admin());

-- ------------------------------------------------------------ payments ----
drop policy if exists payments_select on public.payments;
create policy payments_select on public.payments for select to authenticated
  using (public.can_see_booking(booking_id));

-- ------------------------------------------------------------- reviews ----
drop policy if exists reviews_select on public.reviews;
create policy reviews_select on public.reviews for select to anon, authenticated
  using (not is_hidden or customer_id = auth.uid() or public.is_admin());

-- -------------------------------------------------------- notifications ----
drop policy if exists notifications_select on public.notifications;
create policy notifications_select on public.notifications for select to authenticated
  using (user_id = auth.uid());

-- ----------------------------------------------------------- audit log ----
drop policy if exists audit_select on public.audit_log;
create policy audit_select on public.audit_log for select to authenticated
  using (public.is_admin());

-- ------------------------------------------------------------- reports ----
drop policy if exists reports_select on public.reports;
create policy reports_select on public.reports for select to authenticated
  using (reporter_id = auth.uid() or public.is_admin());

-- ------------------------------------------------------------ realtime ----
-- Live unread-notification counts. RLS above limits each user to their rows.
do $$ begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    begin
      alter publication supabase_realtime add table public.notifications;
    exception when duplicate_object then null;
    end;
  end if;
end $$;
