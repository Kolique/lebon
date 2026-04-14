-- AutoDeals initial schema
create extension if not exists "pgcrypto";

-- USERS
create table if not exists users (
  id uuid primary key default gen_random_uuid(),
  email text unique not null,
  password_hash text not null,
  created_at timestamptz default now()
);

-- SEARCHES
create table if not exists searches (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  name text not null,
  brand text, model text, version text,
  year_min int, year_max int,
  km_max int,
  price_min int, price_max int,
  fuel_types text[],
  transmission text[],
  hp_min int, hp_max int,
  vehicle_types text[],
  city text, postal_code text, max_distance_km int,
  doors int, seats int, color text,
  first_owner_only boolean default false,
  service_history boolean default false,
  non_smoker boolean default false,
  professional_seller_only boolean default false,
  private_seller_only boolean default false,
  warranty_required boolean default false,
  critair_class text,
  accident_free boolean default false,
  equipment text[],
  alert_active boolean default true,
  alert_channels text[] default '{email,inapp}',
  alert_min_score text default 'good',
  alert_max_price int,
  alert_max_age_minutes int,
  created_at timestamptz default now()
);

create index if not exists searches_user_idx on searches(user_id);
create index if not exists searches_alert_active_idx on searches(alert_active) where alert_active;

-- LISTINGS
create table if not exists listings (
  id uuid primary key default gen_random_uuid(),
  source_site text not null,
  external_id text not null,
  listing_url text not null,
  title text not null,
  description text,
  brand text, model text, version text,
  year int, km int, price int,
  fuel text, transmission text, hp int,
  vehicle_type text, doors int, seats int, color text,
  city text, postal_code text, latitude float, longitude float,
  seller_type text,
  first_owner boolean, service_history boolean,
  critair_class text,
  equipment text[],
  images text[],
  posted_at timestamptz,
  scraped_at timestamptz default now(),
  updated_at timestamptz default now(),
  is_active boolean default true,
  deal_score int,
  deal_category text,
  market_price_estimate int,
  pros text[],
  cons text[],
  fingerprint text,
  constraint listings_source_external_unique unique (source_site, external_id)
);

create index if not exists listings_brand_model_year_idx on listings (brand, model, year);
create index if not exists listings_deal_category_idx on listings (deal_category);
create index if not exists listings_posted_at_idx on listings (posted_at desc);
create index if not exists listings_fingerprint_idx on listings (fingerprint);
create index if not exists listings_price_idx on listings (price);

-- FAVORITES
create table if not exists favorites (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  listing_id uuid not null references listings(id) on delete cascade,
  created_at timestamptz default now(),
  unique (user_id, listing_id)
);

-- HIDDEN LISTINGS
create table if not exists hidden_listings (
  user_id uuid references users(id) on delete cascade,
  listing_id uuid references listings(id) on delete cascade,
  primary key (user_id, listing_id)
);

-- SEEN LISTINGS
create table if not exists seen_listings (
  user_id uuid references users(id) on delete cascade,
  listing_id uuid references listings(id) on delete cascade,
  seen_at timestamptz default now(),
  primary key (user_id, listing_id)
);

-- NOTIFICATIONS
create table if not exists notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  search_id uuid references searches(id) on delete cascade,
  listing_id uuid references listings(id) on delete cascade,
  channel text not null,
  sent_at timestamptz default now(),
  read_at timestamptz,
  unique (user_id, search_id, listing_id, channel)
);

create index if not exists notifications_user_sent_idx on notifications(user_id, sent_at desc);

-- PUSH SUBSCRIPTIONS
create table if not exists push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references users(id) on delete cascade,
  endpoint text not null,
  p256dh text not null,
  auth text not null,
  created_at timestamptz default now(),
  unique (user_id, endpoint)
);
