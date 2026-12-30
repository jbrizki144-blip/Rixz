create table products (
  id uuid primary key default gen_random_uuid(),
  type text not null check (type in ('script','akun')),
  name text not null,
  description text default '',
  price int not null check (price >= 0),
  file_path text, file_name text,
  created_at timestamptz default now()
);
create table orders (
  code text primary key,
  type text not null, ref text not null, name text not null, price int not null,
  buyer text not null, wa text not null, proof text not null,
  status text not null default 'menunggu',
  delivery text, wants_code boolean default false, verif_code text,
  created_at timestamptz default now()
);
create table accounts (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references products(id) on delete cascade,
  email text not null, password text not null,
  order_code text references orders(code)
);
alter table products enable row level security;
alter table orders enable row level security;
alter table accounts enable row level security;
insert into storage.buckets (id, name, public) values ('files','files',false), ('proofs','proofs',false)
on conflict do nothing;
create table users (
  email text primary key, password text not null,
  verified boolean default false, code text, expires bigint, tries int default 0
);
alter table users enable row level security;
alter table orders add column email text;
