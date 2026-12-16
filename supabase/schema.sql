create table if not exists merchants(id text primary key, name text not null, category text not null, region text not null);
create table if not exists transactions(id text primary key, merchant_id text not null references merchants(id), ref text not null unique,
 amount_paise bigint not null check(amount_paise>0), fee_paise bigint not null default 0, refund_paise bigint not null default 0,
 method text not null, status text not null check(status in ('success','failed','pending')), created_at timestamptz not null);
create table if not exists settlements(id text primary key, merchant_id text not null references merchants(id),
 txn_id text not null references transactions(id), amount_paise bigint not null, reference text, settled_at timestamptz not null);
create table if not exists reviews(id text primary key, merchant_id text not null references merchants(id), status text not null, note text, updated_at timestamptz not null);
create index if not exists tx_m on transactions(merchant_id, created_at);
create index if not exists st_m on settlements(merchant_id, txn_id);
-- POSTGRES ONLY
-- RLS on with no policies: browser keys get nothing; only the server's secret key has access.
alter table merchants enable row level security;
alter table transactions enable row level security;
alter table settlements enable row level security;
alter table reviews enable row level security;
grant all on merchants, transactions, settlements, reviews to service_role;
