-- ============================================================================
-- Lensbook schema: tables, constraints, indexes.
-- Run order: 0100_schema -> 0200_functions -> 0300_rls -> 0400_storage.
-- ============================================================================

create extension if not exists pgcrypto;
create extension if not exists btree_gist;   -- lets us mix uuid "=" with daterange "&&" in one exclusion constraint

-- ---------------------------------------------------------------- enums ----
do $$ begin
  create type public.user_role      as enum ('customer', 'photographer', 'admin');
  create type public.account_status as enum ('active', 'suspended', 'deactivated');
  create type public.booking_status as enum ('pending', 'confirmed', 'rejected', 'completed', 'cancelled');
  create type public.payment_kind   as enum ('advance', 'partial', 'balance', 'refund');
  create type public.payment_source as enum ('manual', 'simulated');
  create type public.refund_status  as enum ('none', 'pending', 'partial', 'refunded');
  create type public.report_status  as enum ('open', 'resolved', 'dismissed');
exception when duplicate_object then null; end $$;

-- ------------------------------------------------------------- profiles ----
-- One row per auth user. Created by trigger on auth.users (see functions).
create table if not exists public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  email       text,
  full_name   text not null default '' check (char_length(full_name) <= 120),
  phone       text check (phone is null or phone ~ '^[0-9+ -]{7,20}$'),
  city        text check (city is null or char_length(city) <= 80),
  avatar_url  text check (avatar_url is null or char_length(avatar_url) <= 500),
  role        public.user_role      not null default 'customer',
  status      public.account_status not null default 'active',
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create index if not exists profiles_role_idx   on public.profiles (role);
create index if not exists profiles_status_idx on public.profiles (status);

-- ----------------------------------------------------------- categories ----
create table if not exists public.categories (
  id         serial primary key,
  slug       text not null unique check (slug ~ '^[a-z0-9-]{2,40}$'),
  name       text not null check (char_length(name) between 2 and 40),
  is_active  boolean not null default true,
  sort       int not null default 0,
  created_at timestamptz not null default now()
);

-- -------------------------------------------------------- photographers ----
-- user_id is NULL for demonstration profiles that are not linked to a login.
create table if not exists public.photographers (
  id                  uuid primary key default gen_random_uuid(),
  user_id             uuid unique references public.profiles (id) on delete cascade,
  slug                text not null unique check (slug ~ '^[a-z0-9-]{3,80}$'),
  display_name        text not null check (char_length(display_name) between 2 and 80),
  headline            text check (char_length(headline) <= 140),
  bio                 text check (char_length(bio) <= 2000),
  city                text check (char_length(city) <= 80),
  experience_years    int  not null default 0 check (experience_years between 0 and 60),
  primary_category_id int  references public.categories (id) on delete set null,
  avatar_url          text check (char_length(avatar_url) <= 500),
  avatar_credit       text check (char_length(avatar_credit) <= 200),
  avatar_source_url   text check (char_length(avatar_source_url) <= 500),
  is_public           boolean not null default false,
  is_demo             boolean not null default false,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);
create index if not exists photographers_city_idx   on public.photographers (lower(city));
create index if not exists photographers_public_idx on public.photographers (is_public);

create table if not exists public.photographer_categories (
  photographer_id uuid not null references public.photographers (id) on delete cascade,
  category_id     int  not null references public.categories (id) on delete cascade,
  primary key (photographer_id, category_id)
);
create index if not exists photographer_categories_cat_idx on public.photographer_categories (category_id);

-- ------------------------------------------------------------- packages ----
create table if not exists public.packages (
  id                   uuid primary key default gen_random_uuid(),
  photographer_id      uuid not null references public.photographers (id) on delete cascade,
  name                 text not null check (char_length(name) between 2 and 60),
  tagline              text check (char_length(tagline) <= 140),
  price                int  not null check (price between 500 and 10000000),   -- INR, whole rupees
  hours                numeric(4,1) not null default 2 check (hours > 0 and hours <= 240),
  photographers_on_site int not null default 1 check (photographers_on_site between 1 and 10),
  edited_photos        int  not null default 50 check (edited_photos between 0 and 10000),
  delivery_days        int  not null default 10 check (delivery_days between 1 and 365),
  online_gallery       boolean not null default true,
  album                text check (char_length(album) <= 80),
  video                text check (char_length(video) <= 80),
  includes_raw         boolean not null default false,
  is_popular           boolean not null default false,
  is_active            boolean not null default true,
  sort                 int not null default 0,
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now()
);
create index if not exists packages_photographer_idx on public.packages (photographer_id, is_active);
create index if not exists packages_price_idx        on public.packages (price);

-- ----------------------------------------------------- portfolio images ----
-- storage_path: object in the "portfolio" bucket ("<photographer_id>/<file>").
-- external_url: used only for demonstration images hosted by Pexels/Unsplash.
create table if not exists public.portfolio_images (
  id              uuid primary key default gen_random_uuid(),
  photographer_id uuid not null references public.photographers (id) on delete cascade,
  category_id     int references public.categories (id) on delete set null,
  storage_path    text unique check (char_length(storage_path) <= 300),
  external_url    text check (external_url ~ '^https://(images\.pexels\.com|images\.unsplash\.com)/'),
  caption         text not null default '' check (char_length(caption) <= 200),
  width           int check (width  between 1 and 20000),
  height          int check (height between 1 and 20000),
  credit_name     text check (char_length(credit_name) <= 120),
  credit_url      text check (char_length(credit_url) <= 500),
  is_demo         boolean not null default false,
  is_public       boolean not null default true,     -- admins can hide an image (moderation)
  sort            int not null default 0,
  created_at      timestamptz not null default now(),
  constraint portfolio_has_source check (storage_path is not null or external_url is not null)
);
create index if not exists portfolio_photographer_idx on public.portfolio_images (photographer_id, sort);
create index if not exists portfolio_category_idx     on public.portfolio_images (category_id);

-- --------------------------------------------------------- availability ----
-- Dates a photographer has blocked off (holidays, outside work, etc.).
create table if not exists public.unavailable_dates (
  photographer_id uuid not null references public.photographers (id) on delete cascade,
  day             date not null,
  note            text check (char_length(note) <= 140),
  created_at      timestamptz not null default now(),
  primary key (photographer_id, day)
);

-- -------------------------------------------------------------- bookings ----
create sequence if not exists public.booking_ref_seq start 2001;

create table if not exists public.bookings (
  id               uuid primary key default gen_random_uuid(),
  ref              text not null unique default ('BK-' || nextval('public.booking_ref_seq')),
  customer_id      uuid not null references public.profiles (id) on delete restrict,
  photographer_id  uuid not null references public.photographers (id) on delete restrict,
  package_id       uuid references public.packages (id) on delete set null,
  package_name     text not null,                       -- snapshot at booking time
  event_type       text not null check (char_length(event_type) between 2 and 40),
  event_date       date not null,
  end_date         date not null,
  venue            text not null check (char_length(venue) between 2 and 200),
  city             text check (char_length(city) <= 80),
  guests           int check (guests is null or guests between 1 and 100000),
  contact_name     text not null check (char_length(contact_name) between 2 and 120),
  contact_phone    text not null check (contact_phone ~ '^[0-9+ -]{7,20}$'),
  notes            text check (char_length(notes) <= 2000),
  status           public.booking_status not null default 'pending',
  total_amount     int not null check (total_amount > 0),
  advance_amount   int not null check (advance_amount >= 0),
  amount_paid      int not null default 0 check (amount_paid >= 0),
  amount_refunded  int not null default 0 check (amount_refunded >= 0),
  refund_status    public.refund_status not null default 'none',
  status_reason    text check (char_length(status_reason) <= 500),
  cancelled_by     uuid references public.profiles (id) on delete set null,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  constraint booking_dates_ok   check (end_date >= event_date and end_date - event_date <= 6),
  constraint booking_advance_ok check (advance_amount <= total_amount),
  constraint booking_refund_ok  check (amount_refunded <= amount_paid),
  -- Database-level double-booking protection: a photographer can never hold two
  -- active (pending/confirmed) bookings whose date ranges overlap.
  constraint booking_no_overlap exclude using gist (
    photographer_id with =,
    daterange(event_date, end_date, '[]') with &&
  ) where (status in ('pending', 'confirmed'))
);
create index if not exists bookings_customer_idx     on public.bookings (customer_id, event_date desc);
create index if not exists bookings_photographer_idx on public.bookings (photographer_id, event_date desc);
create index if not exists bookings_status_idx       on public.bookings (status);

-- -------------------------------------------------------------- payments ----
-- No gateway is connected. Every row is either "manual" (recorded by the
-- photographer/admin after money changed hands offline) or "simulated"
-- (a customer clicked a demo pay button; no money moved).
create table if not exists public.payments (
  id          uuid primary key default gen_random_uuid(),
  booking_id  uuid not null references public.bookings (id) on delete cascade,
  kind        public.payment_kind   not null,
  source      public.payment_source not null,
  amount      int  not null check (amount > 0),
  method      text not null check (method in ('UPI', 'Card', 'Net banking', 'Cash', 'Bank transfer', 'Other')),
  note        text check (char_length(note) <= 300),
  recorded_by uuid references public.profiles (id) on delete set null,
  created_at  timestamptz not null default now()
);
create index if not exists payments_booking_idx on public.payments (booking_id, created_at);

-- --------------------------------------------------------------- reviews ----
create table if not exists public.reviews (
  id              uuid primary key default gen_random_uuid(),
  booking_id      uuid not null unique references public.bookings (id) on delete cascade, -- one review per booking
  photographer_id uuid not null references public.photographers (id) on delete cascade,
  customer_id     uuid not null references public.profiles (id) on delete cascade,
  reviewer_name   text check (char_length(reviewer_name) <= 60),   -- first name snapshot shown publicly
  rating          int  not null check (rating between 1 and 5),
  comment         text check (char_length(comment) <= 1500),
  is_hidden       boolean not null default false,
  created_at      timestamptz not null default now()
);
create index if not exists reviews_photographer_idx on public.reviews (photographer_id, created_at desc);

-- --------------------------------------------------------- notifications ----
create table if not exists public.notifications (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references public.profiles (id) on delete cascade,
  type       text not null,
  title      text not null check (char_length(title) <= 160),
  body       text check (char_length(body) <= 500),
  link       text check (link ~ '^/'),
  read_at    timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists notifications_user_idx   on public.notifications (user_id, created_at desc);
create index if not exists notifications_unread_idx on public.notifications (user_id) where read_at is null;

-- ------------------------------------------------------------- audit log ----
create table if not exists public.audit_log (
  id         bigserial primary key,
  actor_id   uuid references public.profiles (id) on delete set null,
  action     text not null,
  entity     text not null,
  entity_id  text,
  details    jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists audit_created_idx on public.audit_log (created_at desc);
create index if not exists audit_entity_idx  on public.audit_log (entity, entity_id);

-- --------------------------------------------------------------- reports ----
create table if not exists public.reports (
  id          uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references public.profiles (id) on delete cascade,
  booking_id  uuid references public.bookings (id) on delete set null,
  photographer_id uuid references public.photographers (id) on delete set null,
  reason      text not null check (char_length(reason) between 10 and 1500),
  status      public.report_status not null default 'open',
  admin_note  text check (char_length(admin_note) <= 500),
  created_at  timestamptz not null default now(),
  resolved_at timestamptz
);
create index if not exists reports_status_idx on public.reports (status, created_at desc);
