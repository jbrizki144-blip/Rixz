create table users (
  email text primary key, password text not null,
  verified boolean default false, code text, expires bigint, tries int default 0
);
alter table users enable row level security;
alter table orders add column email text;
